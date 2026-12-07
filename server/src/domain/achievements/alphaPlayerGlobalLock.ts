import type { PoolClient } from 'pg';
import { pool } from '../../db/postgresDocumentStore.js';
import { ensurePlayerAchievementsReady } from './achievementPersistence.js';
import {
  ALPHA_PLAYER_ACHIEVEMENT_ID,
  ALPHA_PLAYER_MAX_RANK,
  ALPHA_PLAYER_RANK4_SLOT_CAP,
} from './alphaPlayerAchievement.js';

let schemaReady: Promise<void> | null = null;

export interface AlphaPlayerGlobalState {
  /** Legendborn places taken. */
  rank4Count: number;
  lockedAt?: number;
}

export async function ensureAlphaPlayerGlobalStateReady(): Promise<void> {
  await ensurePlayerAchievementsReady();
  schemaReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS achievement_global_state (
      achievement_id TEXT PRIMARY KEY,
      rank4_count INTEGER NOT NULL DEFAULT 0,
      locked_at BIGINT NULL
    );
  `).then(() => undefined);

  await schemaReady;
}

/**
 * A stored Legendborn rank is a place taken. The stored count only ever rises,
 * so a removed account does not free its place.
 */
async function readState(
  db: Pick<PoolClient, 'query'>,
  lock: '' | 'FOR UPDATE',
): Promise<AlphaPlayerGlobalState & { storedCount: number }> {
  const state = await db.query<{ rank4_count: number; locked_at: string | null }>(
    `SELECT rank4_count, locked_at FROM achievement_global_state WHERE achievement_id = $1 ${lock}`,
    [ALPHA_PLAYER_ACHIEVEMENT_ID],
  );
  // A statement of its own: it must see what was committed while waiting for the lock.
  const awarded = await db.query<{ count: number }>(
    'SELECT count(*)::int AS count FROM player_achievements WHERE achievement_id = $1 AND rank >= $2',
    [ALPHA_PLAYER_ACHIEVEMENT_ID, ALPHA_PLAYER_MAX_RANK],
  );
  const row = state.rows[0];
  const storedCount = row?.rank4_count ?? 0;
  return {
    storedCount,
    rank4Count: Math.max(storedCount, awarded.rows[0]?.count ?? 0),
    lockedAt: row?.locked_at ? Number(row.locked_at) : undefined,
  };
}

export async function loadAlphaPlayerGlobalState(): Promise<AlphaPlayerGlobalState> {
  await ensureAlphaPlayerGlobalStateReady();
  const { rank4Count, lockedAt } = await readState(pool, '');
  return { rank4Count, lockedAt };
}

export function isAlphaPlayerGloballyLocked(state: AlphaPlayerGlobalState): boolean {
  return state.lockedAt !== undefined || state.rank4Count >= ALPHA_PLAYER_RANK4_SLOT_CAP;
}

/**
 * Locks the global state until the transaction ends, creating its row first:
 * a row that does not exist cannot be locked. All Alpha Player points go
 * through here, so nothing counts after the achievement is sealed.
 */
export async function lockAlphaPlayerGlobalState(
  client: PoolClient,
  timestamp: number,
): Promise<AlphaPlayerGlobalState> {
  await client.query(
    'INSERT INTO achievement_global_state (achievement_id) VALUES ($1) ON CONFLICT DO NOTHING',
    [ALPHA_PLAYER_ACHIEVEMENT_ID],
  );
  const { storedCount, ...state } = await readState(client, 'FOR UPDATE');
  if (storedCount !== state.rank4Count || (isAlphaPlayerGloballyLocked(state) && state.lockedAt === undefined)) {
    return saveLegendbornCount(client, state, timestamp);
  }
  return state;
}

/** Stores the places taken (the state must be locked); the hundredth seals the achievement. */
export async function saveLegendbornCount(
  client: PoolClient,
  state: AlphaPlayerGlobalState,
  timestamp: number,
): Promise<AlphaPlayerGlobalState> {
  const lockedAt = state.lockedAt ?? (isAlphaPlayerGloballyLocked(state) ? timestamp : undefined);
  await client.query(
    'UPDATE achievement_global_state SET rank4_count = $2, locked_at = $3 WHERE achievement_id = $1',
    [ALPHA_PLAYER_ACHIEVEMENT_ID, state.rank4Count, lockedAt ?? null],
  );
  return { rank4Count: state.rank4Count, lockedAt };
}
