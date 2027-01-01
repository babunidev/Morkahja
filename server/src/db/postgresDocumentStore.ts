import './loadDatabaseConfig.js';
import { forgetRoom, notifyRoomChanged } from './roomChanges.js';
import { notifyPlayerChanged } from './playerChanges.js';

import pg from 'pg';
import type { Pool as PgPool, PoolClient, QueryResult, QueryResultRow } from 'pg';

const { Pool } = pg;

type JsonObject = object;

const DEFAULT_DATABASE_URL = 'postgres://postgres:postgres@localhost:4242/morkahja';
const databaseUrlFromEnvironment = process.env.DATABASE_URL;

if (!databaseUrlFromEnvironment && process.env.NODE_ENV === 'production') {
  throw new Error('DATABASE_URL is required when NODE_ENV=production');
}

const connectionString = databaseUrlFromEnvironment ?? DEFAULT_DATABASE_URL;

export const pool = new Pool({ connectionString });

// PostgreSQL restarts with system updates. A lost connection must not end the
// process, idle or in the middle of a transaction (which then fails); the pool
// opens a new one for the next query.
pool.on('connect', (client) => {
  client.on('error', (error: Error & { code?: string }) => {
    console.error(`Database connection lost: ${error.message}${error.code ? ` (${error.code})` : ''}`);
  });
});
pool.on('error', () => undefined); // The same error again for an idle connection.

let schemaReady: Promise<void> | null = null;

async function ensureSchema(client: PgPool | PoolClient = pool): Promise<void> {
  schemaReady ??= client.query(`
    CREATE TABLE IF NOT EXISTS players (
      id text PRIMARY KEY,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS devices (
      id text PRIMARY KEY,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id text PRIMARY KEY,
      access_token text UNIQUE NOT NULL,
      player_id text NOT NULL,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS session_auth_challenges (
      challenge_hash text PRIMARY KEY,
      device_public_key text NOT NULL,
      identity_public_key text NOT NULL,
      purpose text NOT NULL CHECK (purpose IN ('register', 'restore')),
      expires_at bigint NOT NULL
    );

    CREATE INDEX IF NOT EXISTS session_auth_challenges_expires_at_idx
      ON session_auth_challenges (expires_at);

    CREATE TABLE IF NOT EXISTS avatars (
      player_id text NOT NULL,
      id text NOT NULL,
      data jsonb NOT NULL DEFAULT '{}'::jsonb,
      PRIMARY KEY (player_id, id)
    );

    CREATE TABLE IF NOT EXISTS active_encounters (
      player_id text NOT NULL,
      avatar_id text NOT NULL,
      id text NOT NULL DEFAULT 'current',
      data jsonb NOT NULL DEFAULT '{}'::jsonb,
      PRIMARY KEY (player_id, avatar_id, id)
    );

    CREATE TABLE IF NOT EXISTS inventories (
      player_id text NOT NULL,
      avatar_id text NOT NULL,
      id text NOT NULL DEFAULT 'current',
      data jsonb NOT NULL DEFAULT '{}'::jsonb,
      PRIMARY KEY (player_id, avatar_id, id)
    );

    CREATE TABLE IF NOT EXISTS progressions (
      player_id text NOT NULL,
      avatar_id text NOT NULL,
      id text NOT NULL DEFAULT 'current',
      data jsonb NOT NULL DEFAULT '{}'::jsonb,
      PRIMARY KEY (player_id, avatar_id, id)
    );

    CREATE TABLE IF NOT EXISTS encounter_rooms (
      id text PRIMARY KEY,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS room_invitations (
      id text PRIMARY KEY,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS player_presence (
      player_id text PRIMARY KEY,
      data jsonb NOT NULL DEFAULT '{}'::jsonb
    );

    CREATE TABLE IF NOT EXISTS solo_room_checkpoints (
      player_id text NOT NULL,
      avatar_id text NOT NULL,
      data jsonb NOT NULL DEFAULT '{}'::jsonb,
      PRIMARY KEY (player_id, avatar_id)
    );
  `).then(() => undefined);

  await schemaReady;
}

export interface PostgresConnectionInfo {
  databaseName: string;
  host: string;
  port: string;
  usingDefaultConnection: boolean;
}

export async function validatePostgresConnection(): Promise<PostgresConnectionInfo> {
  await ensureSchema();
  const { ensureGameEventsReady } = await import('./gameEventPersistence.js');
  const { ensurePlayerAchievementsReady } = await import('../domain/achievements/achievementPersistence.js');
  const { ensureAlphaPlayerGlobalStateReady } = await import('../domain/achievements/alphaPlayerGlobalLock.js');
  await ensureGameEventsReady();
  await ensurePlayerAchievementsReady();
  await ensureAlphaPlayerGlobalStateReady();

  const result = await pool.query<{
    database_name: string;
    server_port: number | null;
  }>('SELECT current_database() AS database_name, inet_server_port() AS server_port');
  const url = new URL(connectionString);
  const databaseName = result.rows[0]?.database_name ?? url.pathname.replace(/^\//, '');
  const port = String(result.rows[0]?.server_port ?? url.port);

  return {
    databaseName,
    host: url.hostname,
    port,
    usingDefaultConnection: !databaseUrlFromEnvironment,
  };
}

function mergeData<T extends JsonObject>(existing: T | null, next: T, merge = false): T {
  return merge ? { ...(existing ?? {}), ...next } as T : next;
}

async function one<T>(query: Promise<QueryResult<{ data: T }>>): Promise<T | null> {
  const result = await query;
  return result.rows[0]?.data ?? null;
}

export async function getPlayer<T>(playerId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM players WHERE id = $1', [playerId]));
}

export async function listAllPlayers<T>(): Promise<Array<{ id: string; data: T }>> {
  await ensureSchema();
  const result = await pool.query<{ id: string; data: T }>(
    'SELECT id, data FROM players ORDER BY (data->>\'lastPlayedAt\')::bigint DESC NULLS LAST',
  );
  return result.rows;
}

/**
 * `quiet`: bookkeeping only (heartbeat, last interaction); nothing the player's
 * dashboard shows changes, so waiting `/player/changes` requests stay asleep.
 */
export interface SetPlayerOptions {
  merge?: boolean;
  quiet?: boolean;
}

export async function setPlayer<T extends JsonObject>(
  playerId: string,
  data: T,
  options: SetPlayerOptions = {},
): Promise<void> {
  await ensureSchema();
  // PostgreSQL performs the merge against the current locked row; no stale read/merge/write.
  await pool.query(
    `INSERT INTO players (id, data)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE
     SET data = CASE WHEN $3::boolean
       THEN players.data || EXCLUDED.data
       ELSE EXCLUDED.data END`,
    [playerId, JSON.stringify(data), options.merge === true],
  );
  if (!options.quiet) {
    notifyPlayerChanged(playerId);
  }
}

export async function findPlayerByIdentityPublicKey<T>(
  identityPublicKey: string,
): Promise<{ id: string; data: T } | null> {
  await ensureSchema();
  const result = await pool.query<{ id: string; data: T }>(
    `SELECT id, data FROM players
     WHERE data->>'identityPublicKey' = $1
     LIMIT 1`,
    [identityPublicKey],
  );

  return result.rows[0] ?? null;
}

/**
 * The player a typed name or an id (also from an invite link) means. An exact
 * id wins over a name. Only a legacy id without any avatar comes after names:
 * it can be an empty stub whose real account carries the same name. Of several
 * players with one name, one with an avatar comes first, then the oldest.
 */
export async function findPlayerByNameOrId<T>(
  query: string,
): Promise<{ id: string; data: T } | null> {
  await ensureSchema();
  const trimmed = query.trim();

  if (!trimmed) {
    return null;
  }

  const result = await pool.query<{ id: string; data: T }>(
    `SELECT id, data FROM players
     WHERE lower(data->>'playerName') = lower($1) OR id = $1
     ORDER BY
       CASE
         WHEN id = $1 AND (starts_with(id, 'player_') OR EXISTS (SELECT 1 FROM avatars WHERE player_id = players.id)) THEN 0
         WHEN lower(data->>'playerName') = lower($1) THEN 1
         ELSE 2
       END,
       EXISTS (SELECT 1 FROM avatars WHERE player_id = players.id) DESC,
       CASE WHEN jsonb_typeof(data->'createdAt') = 'number' THEN (data->>'createdAt')::numeric END ASC NULLS LAST,
       id
     LIMIT 1`,
    [trimmed],
  );

  return result.rows[0] ?? null;
}

/** Players whose soul link to `targetId` has not paid its Gift of the Gods yet, oldest first. */
export async function listPendingSoulLinkerIds(targetId: string): Promise<string[]> {
  await ensureSchema();
  const result = await pool.query<{ id: string }>(
    `SELECT id FROM players
     WHERE data->'soulLink'->>'targetId' = $1
       AND NOT (data->'soulLink' ? 'giftDeliveredAt')
     ORDER BY (data->'soulLink'->>'linkedAt')::bigint ASC NULLS LAST`,
    [targetId],
  );
  return result.rows.map((row) => row.id);
}

/** Everyone whose soul is linked to this player, oldest link first (D-068). */
export async function listSoulLinkers<T>(targetId: string): Promise<Array<{ id: string; data: T }>> {
  await ensureSchema();
  const result = await pool.query<{ id: string; data: T }>(
    `SELECT id, data FROM players
     WHERE data->'soulLink'->>'targetId' = $1
     ORDER BY (data->'soulLink'->>'linkedAt')::bigint ASC NULLS LAST`,
    [targetId],
  );
  return result.rows.map((row) => ({ id: row.id, data: row.data }));
}

export async function getDevice<T>(deviceId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM devices WHERE id = $1', [deviceId]));
}

export async function setDevice<T extends JsonObject>(
  deviceId: string,
  data: T,
  options: { merge?: boolean } = {},
): Promise<void> {
  await ensureSchema();
  const existing = options.merge ? await getDevice<T>(deviceId) : null;
  await pool.query(
    `INSERT INTO devices (id, data)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
    [deviceId, JSON.stringify(mergeData(existing, data, options.merge))],
  );
}

export interface SessionAuthChallengeRecord {
  challengeHash: string;
  devicePublicKey: string;
  identityPublicKey: string;
  purpose: 'register' | 'restore';
  expiresAt: number;
}

/** Challenges live in PostgreSQL so replay protection works across server processes. */
export async function storeSessionAuthChallenge(record: SessionAuthChallengeRecord): Promise<void> {
  await ensureSchema();
  await pool.query('DELETE FROM session_auth_challenges WHERE expires_at <= $1', [Date.now()]);
  await pool.query(
    `INSERT INTO session_auth_challenges
      (challenge_hash, device_public_key, identity_public_key, purpose, expires_at)
      VALUES ($1, $2, $3, $4, $5)`,
    [record.challengeHash, record.devicePublicKey, record.identityPublicKey, record.purpose, record.expiresAt],
  );
}

/** Atomic delete: exactly one bootstrap can consume this challenge, even concurrently. */
export async function consumeSessionAuthChallenge(
  record: Omit<SessionAuthChallengeRecord, 'expiresAt'>,
  now = Date.now(),
): Promise<boolean> {
  await ensureSchema();
  const result = await pool.query(
    `DELETE FROM session_auth_challenges
      WHERE challenge_hash = $1
        AND device_public_key = $2
        AND identity_public_key = $3
        AND purpose = $4
        AND expires_at > $5
      RETURNING challenge_hash`,
    [record.challengeHash, record.devicePublicKey, record.identityPublicKey, record.purpose, now],
  );
  return result.rowCount === 1;
}

export async function getSession<T>(sessionId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM sessions WHERE id = $1', [sessionId]));
}

export async function findSessionByAccessToken<T>(
  accessToken: string,
): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM sessions WHERE access_token = $1', [accessToken]));
}

export async function setSession<T extends JsonObject & { accessToken: string; playerId: string }>(
  sessionId: string,
  data: T,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO sessions (id, access_token, player_id, data)
     VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (id) DO UPDATE SET
       access_token = EXCLUDED.access_token,
       player_id = EXCLUDED.player_id,
       data = EXCLUDED.data`,
    [sessionId, data.accessToken, data.playerId, JSON.stringify(data)],
  );
}

export async function deleteSession(sessionId: string): Promise<void> {
  await ensureSchema();
  await pool.query('DELETE FROM sessions WHERE id = $1', [sessionId]);
}

/** Drop every session row for a player (ban, timeout, forced logout). */
export async function deleteAllSessionsForPlayer(playerId: string): Promise<void> {
  await ensureSchema();
  await pool.query('DELETE FROM sessions WHERE player_id = $1', [playerId]);
}

/** Player IDs that currently have a non-expired session in the database. */
export async function listPlayerIdsWithLiveSessions(
  now = Date.now(),
): Promise<Set<string>> {
  await ensureSchema();
  const result = await pool.query<{ player_id: string }>(
    `SELECT DISTINCT player_id FROM sessions
     WHERE COALESCE((data->>'expiresAt')::bigint, 0) > $1`,
    [now],
  );
  return new Set(result.rows.map((row) => row.player_id));
}

export async function getAvatar<T>(playerId: string, avatarId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query(
    'SELECT data FROM avatars WHERE player_id = $1 AND id = $2',
    [playerId, avatarId],
  ));
}

export async function listAvatars<T>(playerId: string): Promise<Array<{ id: string; data: T }>> {
  await ensureSchema();
  const result = await pool.query<{ id: string; data: T }>(
    'SELECT id, data FROM avatars WHERE player_id = $1 ORDER BY id',
    [playerId],
  );
  return result.rows;
}

/** Active avatars for many players (one row per player when activeAvatarId is set). */
export async function listActiveAvatarsForPlayers<T>(
  playerIds: string[],
): Promise<Map<string, { id: string; data: T }>> {
  await ensureSchema();
  if (playerIds.length === 0) {
    return new Map();
  }

  const result = await pool.query<{ player_id: string; id: string; data: T }>(
    `SELECT a.player_id, a.id, a.data
     FROM avatars a
     INNER JOIN players p ON p.id = a.player_id
       AND COALESCE(p.data->>'activeAvatarId', '') = a.id
     WHERE a.player_id = ANY($1::text[])`,
    [playerIds],
  );

  return new Map(
    result.rows.map((row) => [row.player_id, { id: row.id, data: row.data }]),
  );
}

export async function countAvatarsByPlayerIds(
  playerIds: string[],
): Promise<Map<string, number>> {
  await ensureSchema();
  if (playerIds.length === 0) {
    return new Map();
  }

  const result = await pool.query<{ player_id: string; count: string }>(
    `SELECT player_id, COUNT(*)::int AS count
     FROM avatars
     WHERE player_id = ANY($1::text[])
     GROUP BY player_id`,
    [playerIds],
  );

  return new Map(result.rows.map((row) => [row.player_id, Number(row.count)]));
}

export async function setAvatar<T extends JsonObject>(
  playerId: string,
  avatarId: string,
  data: T,
  options: { merge?: boolean } = {},
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO avatars (player_id, id, data)
     VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (player_id, id) DO UPDATE
     SET data = CASE WHEN $4::boolean
       THEN avatars.data || EXCLUDED.data
       ELSE EXCLUDED.data END`,
    [playerId, avatarId, JSON.stringify(data), options.merge === true],
  );
  notifyPlayerChanged(playerId);
}

export async function deleteAvatar(playerId: string, avatarId: string): Promise<void> {
  await ensureSchema();
  await pool.query('DELETE FROM avatars WHERE player_id = $1 AND id = $2', [playerId, avatarId]);
  notifyPlayerChanged(playerId);
}

export async function getActiveEncounter<T>(playerId: string, avatarId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query(
    `SELECT data FROM active_encounters
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  ));
}

export async function setActiveEncounter<T extends JsonObject>(
  playerId: string,
  avatarId: string,
  data: T,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO active_encounters (player_id, avatar_id, id, data)
     VALUES ($1, $2, 'current', $3::jsonb)
     ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
    [playerId, avatarId, JSON.stringify(data)],
  );
}

export async function deleteActiveEncounter(playerId: string, avatarId: string): Promise<void> {
  await ensureSchema();
  await pool.query(
    `DELETE FROM active_encounters
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  );
}

export async function getInventory<T>(playerId: string, avatarId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query(
    `SELECT data FROM inventories
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  ));
}

export async function setInventory<T extends JsonObject>(
  playerId: string,
  avatarId: string,
  data: T,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO inventories (player_id, avatar_id, id, data)
     VALUES ($1, $2, 'current', $3::jsonb)
     ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
    [playerId, avatarId, JSON.stringify(data)],
  );
}

export async function deleteInventory(playerId: string, avatarId: string): Promise<void> {
  await ensureSchema();
  await pool.query(
    `DELETE FROM inventories
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  );
}

export async function getProgression<T>(playerId: string, avatarId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query(
    `SELECT data FROM progressions
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  ));
}

export async function setProgression<T extends JsonObject>(
  playerId: string,
  avatarId: string,
  data: T,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO progressions (player_id, avatar_id, id, data)
     VALUES ($1, $2, 'current', $3::jsonb)
     ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
    [playerId, avatarId, JSON.stringify(data)],
  );
  notifyPlayerChanged(playerId);
}

export async function deleteProgression(playerId: string, avatarId: string): Promise<void> {
  await ensureSchema();
  await pool.query(
    `DELETE FROM progressions
     WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'`,
    [playerId, avatarId],
  );
}

export async function getEncounterRoom<T>(roomId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM encounter_rooms WHERE id = $1', [roomId]));
}

/** A closed room is not kept (D-048): saving it as closed deletes it. */
function isClosedRoom(data: JsonObject): boolean {
  return (data as { roomState?: unknown }).roomState === 'closed';
}

export async function setEncounterRoom<T extends JsonObject>(roomId: string, data: T): Promise<void> {
  await ensureSchema();
  if (isClosedRoom(data)) {
    await pool.query('DELETE FROM encounter_rooms WHERE id = $1', [roomId]);
    forgetRoom(roomId);
    return;
  }
  await pool.query(
    `INSERT INTO encounter_rooms (id, data)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
    [roomId, JSON.stringify(data)],
  );
  notifyRoomChanged(roomId);
}

export const ABANDONED_ROOM_DAYS = 30;

export interface AbandonedRoomSweep {
  /** Rooms stored as closed by releases before D-048. */
  closed: number;
  /** Open rooms in which no participant has a living avatar (dead, missing or none). */
  withoutLivingAvatar: number;
  /**
   * Solo rooms whose avatar is in a newer open room. Only the newest can be
   * returned to; older ones pile up when a helper is left alone in a room.
   */
  superseded: number;
  /** Open rooms nobody has looked at for ABANDONED_ROOM_DAYS days. */
  untouched: number;
}

/**
 * Remove rooms nobody can return to (D-048). A paused solo room of a living
 * avatar is kept while it is the avatar's newest room and has been looked at
 * within ABANDONED_ROOM_DAYS days; an avatar
 * that failed and may still be sacrificed for counts as living.
 * With dryRun the rooms are only counted.
 */
export async function sweepAbandonedRooms(
  options: { dryRun?: boolean; now?: number } = {},
): Promise<AbandonedRoomSweep> {
  await ensureSchema();
  const cutoff = (options.now ?? Date.now()) - ABANDONED_ROOM_DAYS * 24 * 60 * 60 * 1000;
  // One pass: each avatar's newest open room (grouped once, then hash-joined),
  // so the sweep stays linear in the number of rooms.
  const classified = `
    WITH members AS (
      SELECT participant->>'playerId' AS player_id,
             participant->>'avatarId' AS avatar_id,
             COALESCE((r.data->>'updatedAt')::bigint, 0) AS updated_at
      FROM encounter_rooms r,
           jsonb_array_elements(COALESCE(r.data->'participants', '[]'::jsonb)) AS participant
      WHERE r.data->>'roomState' <> 'closed'
    ),
    newest AS (
      SELECT player_id, avatar_id, max(updated_at) AS updated_at
      FROM members
      GROUP BY player_id, avatar_id
    )
    SELECT r.id,
      CASE
        WHEN r.data->>'roomState' = 'closed' THEN 'closed'
        WHEN NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(COALESCE(r.data->'participants', '[]'::jsonb)) AS participant
          JOIN avatars a
            ON a.player_id = participant->>'playerId' AND a.id = participant->>'avatarId'
          WHERE COALESCE(a.data->>'status', 'active') <> 'deceased'
        ) THEN 'withoutLivingAvatar'
        WHEN jsonb_array_length(r.data->'participants') = 1
          AND COALESCE((r.data->>'updatedAt')::bigint, 0) < n.updated_at THEN 'superseded'
        WHEN COALESCE((r.data->>'updatedAt')::bigint, 0) < $1 THEN 'untouched'
      END AS reason
    FROM encounter_rooms r
    LEFT JOIN newest n
      ON n.player_id = r.data->'participants'->0->>'playerId'
     AND n.avatar_id = r.data->'participants'->0->>'avatarId'`;
  const result = options.dryRun
    ? await pool.query<{ reason: string; count: string }>(
      `SELECT reason, count(*) AS count FROM (${classified}) c WHERE reason IS NOT NULL GROUP BY reason`,
      [cutoff],
    )
    : await pool.query<{ reason: string; count: string }>(
      `WITH doomed AS (SELECT id, reason FROM (${classified}) c WHERE reason IS NOT NULL),
            removed AS (DELETE FROM encounter_rooms r USING doomed d WHERE r.id = d.id RETURNING d.reason)
       SELECT reason, count(*) AS count FROM removed GROUP BY reason`,
      [cutoff],
    );
  const counts: AbandonedRoomSweep = { closed: 0, withoutLivingAvatar: 0, superseded: 0, untouched: 0 };
  for (const row of result.rows) {
    if (row.reason in counts) counts[row.reason as keyof AbandonedRoomSweep] = Number(row.count);
  }
  return counts;
}

export async function deleteEncounterRoom(roomId: string): Promise<void> {
  await ensureSchema();
  await pool.query('DELETE FROM encounter_rooms WHERE id = $1', [roomId]);
  forgetRoom(roomId);
}

export async function listOpenRoomIdsByParticipant(playerId: string): Promise<string[]> {
  await ensureSchema();
  const result = await pool.query<{ id: string }>(
    `SELECT id FROM encounter_rooms
     WHERE data->>'roomState' <> 'closed'
       AND EXISTS (
         SELECT 1
         FROM jsonb_array_elements(data->'participants') AS participant
         WHERE participant->>'playerId' = $1
       )
     ORDER BY (data->>'updatedAt')::bigint DESC NULLS LAST`,
    [playerId],
  );
  return result.rows.map((row) => row.id);
}

export async function findRoomIdByParticipant(playerId: string): Promise<string | null> {
  const roomIds = await listOpenRoomIdsByParticipant(playerId);
  return roomIds[0] ?? null;
}

export async function findRoomIdByParticipantAvatar(
  playerId: string,
  avatarId: string,
): Promise<string | null> {
  await ensureSchema();
  const result = await pool.query<{ id: string }>(
    `SELECT id FROM encounter_rooms
     WHERE data->>'roomState' <> 'closed'
       AND EXISTS (
         SELECT 1
         FROM jsonb_array_elements(data->'participants') AS participant
         WHERE participant->>'playerId' = $1
           AND participant->>'avatarId' = $2
       )
     ORDER BY (data->>'updatedAt')::bigint DESC NULLS LAST
     LIMIT 1`,
    [playerId, avatarId],
  );
  return result.rows[0]?.id ?? null;
}

export async function getPlayerPresence<T>(playerId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM player_presence WHERE player_id = $1', [playerId]));
}

export async function setPlayerPresence<T extends JsonObject>(playerId: string, data: T): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO player_presence (player_id, data)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (player_id) DO UPDATE SET data = EXCLUDED.data`,
    [playerId, JSON.stringify(data)],
  );
}

export async function getRoomInvitation<T>(inviteId: string): Promise<T | null> {
  await ensureSchema();
  return one(pool.query('SELECT data FROM room_invitations WHERE id = $1', [inviteId]));
}

export async function setRoomInvitation<T extends JsonObject>(inviteId: string, data: T): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO room_invitations (id, data)
     VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
    [inviteId, JSON.stringify(data)],
  );
  const toPlayerId = (data as Record<string, unknown>).toPlayerId;
  notifyPlayerChanged(typeof toPlayerId === 'string' ? toPlayerId : null);
}

export async function listPendingInvitationsForPlayer<T>(playerId: string): Promise<T[]> {
  await ensureSchema();
  const now = Date.now();
  const result = await pool.query<{ data: T }>(
    `SELECT data FROM room_invitations
     WHERE data->>'toPlayerId' = $1
       AND data->>'status' = 'pending'
       AND COALESCE((data->>'expiresAt')::bigint, 0) > $2`,
    [playerId, now],
  );
  return result.rows.map((row) => row.data);
}

export interface DocumentTransaction {
  /** Optional side effects run after a successful COMMIT, never on rollback. */
  onCommit(callback: () => Promise<void>): void;
  /** SQL needed by other atomic workflows, executed on the same checked-out client. */
  query<R extends QueryResultRow = QueryResultRow>(sql: string, values?: unknown[]): Promise<QueryResult<R>>;
  getPlayer<T>(playerId: string): Promise<T | null>;
  getAvatar<T>(playerId: string, avatarId: string): Promise<T | null>;
  setSession<T extends JsonObject & { accessToken: string; playerId: string }>(sessionId: string, data: T): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  getActiveEncounter<T>(playerId: string, avatarId: string): Promise<T | null>;
  getEncounterRoom<T>(roomId: string): Promise<T | null>;
  getInventory<T>(playerId: string, avatarId: string): Promise<T | null>;
  getProgression<T>(playerId: string, avatarId: string): Promise<T | null>;
  setPlayer<T extends JsonObject>(playerId: string, data: T, options?: SetPlayerOptions): Promise<void>;
  setAvatar<T extends JsonObject>(playerId: string, avatarId: string, data: T, options?: { merge?: boolean }): Promise<void>;
  setActiveEncounter<T extends JsonObject>(playerId: string, avatarId: string, data: T): Promise<void>;
  setEncounterRoom<T extends JsonObject>(roomId: string, data: T): Promise<void>;
  setInventory<T extends JsonObject>(playerId: string, avatarId: string, data: T): Promise<void>;
  setProgression<T extends JsonObject>(playerId: string, avatarId: string, data: T): Promise<void>;
}

export async function withDocumentTransaction<T>(
  callback: (transaction: DocumentTransaction) => Promise<T>,
): Promise<T> {
  await ensureSchema();
  const client = await pool.connect();
  const postCommit: Array<() => Promise<void>> = [];
  // Rooms saved in this transaction; waiting players hear of them after COMMIT.
  const changedRooms = new Map<string, 'saved' | 'deleted'>();
  // Players whose dashboard data changed; their waiting requests answer after COMMIT.
  const changedPlayers = new Set<string>();
  let result!: T;

  try {
    await client.query('BEGIN');

    const transaction: DocumentTransaction = {
      onCommit: (callback) => { postCommit.push(callback); },
      query: <R extends QueryResultRow = QueryResultRow>(sql: string, values?: unknown[]) =>
        client.query<R>(sql, values),
      getPlayer: async <R>(playerId: string) =>
        one(client.query('SELECT data FROM players WHERE id = $1 FOR UPDATE', [playerId])) as Promise<R | null>,
      setSession: async <R extends JsonObject & { accessToken: string; playerId: string }>(
        sessionId: string,
        data: R,
      ) => {
        await client.query(
          `INSERT INTO sessions (id, access_token, player_id, data)
           VALUES ($1, $2, $3, $4::jsonb)
           ON CONFLICT (id) DO UPDATE SET
             access_token = EXCLUDED.access_token,
             player_id = EXCLUDED.player_id,
             data = EXCLUDED.data`,
          [sessionId, data.accessToken, data.playerId, JSON.stringify(data)],
        );
      },
      deleteSession: async (sessionId: string) => {
        await client.query('DELETE FROM sessions WHERE id = $1', [sessionId]);
      },
      getAvatar: async <R>(playerId: string, avatarId: string) =>
        one(client.query(
          'SELECT data FROM avatars WHERE player_id = $1 AND id = $2 FOR UPDATE',
          [playerId, avatarId],
        )) as Promise<R | null>,
      getActiveEncounter: async <R>(playerId: string, avatarId: string) =>
        one(client.query(
          `SELECT data FROM active_encounters
           WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'
           FOR UPDATE`,
          [playerId, avatarId],
        )) as Promise<R | null>,
      getEncounterRoom: async <R>(roomId: string) =>
        one(client.query(
          'SELECT data FROM encounter_rooms WHERE id = $1 FOR UPDATE',
          [roomId],
        )) as Promise<R | null>,
      getInventory: async <R>(playerId: string, avatarId: string) =>
        one(client.query(
          `SELECT data FROM inventories
           WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'
           FOR UPDATE`,
          [playerId, avatarId],
        )) as Promise<R | null>,
      getProgression: async <R>(playerId: string, avatarId: string) =>
        one(client.query(
          `SELECT data FROM progressions
           WHERE player_id = $1 AND avatar_id = $2 AND id = 'current'
           FOR UPDATE`,
          [playerId, avatarId],
        )) as Promise<R | null>,
      setPlayer: async <R extends JsonObject>(
        playerId: string,
        data: R,
        options: SetPlayerOptions = {},
      ) => {
        await client.query(
          `INSERT INTO players (id, data)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE
           SET data = CASE WHEN $3::boolean
             THEN players.data || EXCLUDED.data
             ELSE EXCLUDED.data END`,
          [playerId, JSON.stringify(data), options.merge === true],
        );
        if (!options.quiet) {
          changedPlayers.add(playerId);
        }
      },
      setAvatar: async <R extends JsonObject>(
        playerId: string,
        avatarId: string,
        data: R,
        options: { merge?: boolean } = {},
      ) => {
        await client.query(
          `INSERT INTO avatars (player_id, id, data)
           VALUES ($1, $2, $3::jsonb)
           ON CONFLICT (player_id, id) DO UPDATE
           SET data = CASE WHEN $4::boolean
             THEN avatars.data || EXCLUDED.data
             ELSE EXCLUDED.data END`,
          [playerId, avatarId, JSON.stringify(data), options.merge === true],
        );
        changedPlayers.add(playerId);
      },
      setActiveEncounter: async <R extends JsonObject>(playerId: string, avatarId: string, data: R) => {
        await client.query(
          `INSERT INTO active_encounters (player_id, avatar_id, id, data)
           VALUES ($1, $2, 'current', $3::jsonb)
           ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
          [playerId, avatarId, JSON.stringify(data)],
        );
      },
      setEncounterRoom: async <R extends JsonObject>(roomId: string, data: R) => {
        if (isClosedRoom(data)) {
          await client.query('DELETE FROM encounter_rooms WHERE id = $1', [roomId]);
          changedRooms.set(roomId, 'deleted');
          return;
        }
        await client.query(
          `INSERT INTO encounter_rooms (id, data)
           VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
          [roomId, JSON.stringify(data)],
        );
        changedRooms.set(roomId, 'saved');
      },
      setInventory: async <R extends JsonObject>(playerId: string, avatarId: string, data: R) => {
        await client.query(
          `INSERT INTO inventories (player_id, avatar_id, id, data)
           VALUES ($1, $2, 'current', $3::jsonb)
           ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
          [playerId, avatarId, JSON.stringify(data)],
        );
      },
      setProgression: async <R extends JsonObject>(playerId: string, avatarId: string, data: R) => {
        await client.query(
          `INSERT INTO progressions (player_id, avatar_id, id, data)
           VALUES ($1, $2, 'current', $3::jsonb)
           ON CONFLICT (player_id, avatar_id, id) DO UPDATE SET data = EXCLUDED.data`,
          [playerId, avatarId, JSON.stringify(data)],
        );
        changedPlayers.add(playerId);
      },
    };

    result = await callback(transaction);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  for (const [roomId, change] of changedRooms) {
    if (change === 'deleted') {
      forgetRoom(roomId);
    } else {
      notifyRoomChanged(roomId);
    }
  }

  for (const playerId of changedPlayers) {
    notifyPlayerChanged(playerId);
  }

  for (const callback of postCommit) {
    try {
      await callback();
    } catch (error) {
      // The transaction is already committed: Scribe/event failures must not
      // make callers retry completed currency or purchase mutations.
      console.error('Post-commit notification failed', error);
    }
  }
  return result;
}

export async function getSoloRoomCheckpoint<T>(
  playerId: string,
  avatarId: string,
): Promise<T | null> {
  await ensureSchema();
  const result = await pool.query<{ data: T }>(
    'SELECT data FROM solo_room_checkpoints WHERE player_id = $1 AND avatar_id = $2',
    [playerId, avatarId],
  );
  return result.rows[0]?.data ?? null;
}

export async function setSoloRoomCheckpoint(
  playerId: string,
  avatarId: string,
  data: unknown,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO solo_room_checkpoints (player_id, avatar_id, data)
     VALUES ($1, $2, $3::jsonb)
     ON CONFLICT (player_id, avatar_id)
     DO UPDATE SET data = EXCLUDED.data`,
    [playerId, avatarId, JSON.stringify(data)],
  );
}

export async function clearSoloRoomCheckpoint(
  playerId: string,
  avatarId: string,
): Promise<void> {
  await ensureSchema();
  await pool.query(
    'DELETE FROM solo_room_checkpoints WHERE player_id = $1 AND avatar_id = $2',
    [playerId, avatarId],
  );
}
