import type { PoolClient } from 'pg';
import { HOMECOMING_ACHIEVEMENT_ID, homecomingRankFromProgress } from './homecomingAchievement.js';
import { pool } from '../../db/postgresDocumentStore.js';
import { notifyPlayerChanged } from '../../db/playerChanges.js';
import {
  ADVENTURER_ACHIEVEMENT_ID,
  adventurerRankFromProgress,
} from './adventurerAchievement.js';
import {
  ALPHA_PLAYER_ACHIEVEMENT_ID,
  alphaPlayerAwardedRank,
} from './alphaPlayerAchievement.js';
import {
  CONTRIBUTOR_ACHIEVEMENT_ID,
  contributorRankFromProgress,
} from './contributorAchievement.js';
import {
  BLESSED_ACHIEVEMENT_ID,
  blessedRankFromProgress,
} from './blessedAchievement.js';
import {
  decodeFirestarterProgress,
  FIRESTARTER_ACHIEVEMENT_ID,
  firestarterRankFromState,
} from './firestarterAchievement.js';
import {
  encounterSolveRankFromProgress,
  getEncounterSolveAchievementById,
} from './encounterSolveAchievements.js';
import {
  SPIRITGUIDE_ACHIEVEMENT_ID,
  spiritguideRankFromProgress,
} from './spiritguideAchievement.js';
import type { AchievementProgress } from './achievementProgress.js';

export function achievementRankFromProgress(achievementId: string, progress: number): number {
  if (achievementId === HOMECOMING_ACHIEVEMENT_ID) {
    return homecomingRankFromProgress(progress);
  }

  if (achievementId === ADVENTURER_ACHIEVEMENT_ID) {
    return adventurerRankFromProgress(progress);
  }

  if (achievementId === ALPHA_PLAYER_ACHIEVEMENT_ID) {
    // Points alone never make Legendborn (D-090); the stored rank does.
    return alphaPlayerAwardedRank({ rank: 0, progress });
  }

  if (achievementId === CONTRIBUTOR_ACHIEVEMENT_ID) {
    return contributorRankFromProgress(progress);
  }

  if (achievementId === BLESSED_ACHIEVEMENT_ID) {
    return blessedRankFromProgress(progress);
  }

  if (achievementId === SPIRITGUIDE_ACHIEVEMENT_ID) {
    return spiritguideRankFromProgress(progress);
  }

  if (achievementId === FIRESTARTER_ACHIEVEMENT_ID) {
    const { peakAvatarCount, peakTotalLevels } = decodeFirestarterProgress(progress);
    return firestarterRankFromState(peakAvatarCount, peakTotalLevels);
  }

  const encounterSolve = getEncounterSolveAchievementById(achievementId);
  if (encounterSolve) {
    return encounterSolveRankFromProgress(encounterSolve, progress);
  }

  return 0;
}

/** The rank a stored record stands for under the current thresholds. */
export function currentAchievementRank(record: AchievementProgress): number {
  if (record.achievementId === ALPHA_PLAYER_ACHIEVEMENT_ID) {
    return alphaPlayerAwardedRank(record);
  }
  if (record.achievementId === FIRESTARTER_ACHIEVEMENT_ID) {
    // Decode historic rank-4 encoding before applying current milestones.
    const { peakAvatarCount, peakTotalLevels } = decodeFirestarterProgress(
      record.progress,
      record.rank,
    );
    // Ranks never go down: keep a rank earned under earlier milestones.
    return Math.max(record.rank, firestarterRankFromState(peakAvatarCount, peakTotalLevels));
  }
  return achievementRankFromProgress(record.achievementId, record.progress);
}

/**
 * Re-apply rank thresholds to stored progress (e.g. after threshold changes).
 * Awards nothing, and leaves a record alone that has changed since it was read.
 */
export async function reconcileAchievementProgress(
  record: AchievementProgress,
): Promise<AchievementProgress> {
  const rank = currentAchievementRank(record);

  if (record.rank === rank && (rank > 0 || record.unlockedAt === undefined)) {
    return record;
  }

  const updated: AchievementProgress = {
    ...record,
    rank,
    unlockedAt: rank > 0 ? record.unlockedAt ?? Date.now() : undefined,
    updatedAt: Date.now(),
  };

  const saved = await pool.query(
    `UPDATE player_achievements SET rank = $3, unlocked_at = $4, updated_at = $5
     WHERE player_id = $1 AND achievement_id = $2 AND rank = $6 AND progress = $7`,
    [record.playerId, record.achievementId, rank, updated.unlockedAt ?? null, updated.updatedAt, record.rank, record.progress],
  );
  if (saved.rowCount) {
    notifyPlayerChanged(record.playerId);
  }
  return updated;
}

let schemaReady: Promise<void> | null = null;

export async function ensurePlayerAchievementsReady(): Promise<void> {
  schemaReady ??= pool.query(`
    CREATE TABLE IF NOT EXISTS player_achievements (
      player_id TEXT NOT NULL,
      achievement_id TEXT NOT NULL,
      rank INTEGER NOT NULL DEFAULT 0,
      progress INTEGER NOT NULL DEFAULT 0,
      unlocked_at BIGINT NULL,
      updated_at BIGINT NOT NULL,
      PRIMARY KEY (player_id, achievement_id)
    );

    CREATE INDEX IF NOT EXISTS player_achievements_player_id_idx
      ON player_achievements (player_id);

    -- Ranks that already gave their Alpha Player point (D-090): each counts once per account.
    CREATE TABLE IF NOT EXISTS alpha_player_rank_credits (
      player_id TEXT NOT NULL,
      achievement_id TEXT NOT NULL,
      rank INTEGER NOT NULL,
      credited_at BIGINT NOT NULL,
      PRIMARY KEY (player_id, achievement_id, rank)
    );
  `).then(() => undefined);

  await schemaReady;
}

function rowToAchievementProgress(row: {
  player_id: string;
  achievement_id: string;
  rank: number;
  progress: number;
  unlocked_at: string | null;
  updated_at: string;
}): AchievementProgress {
  return {
    achievementId: row.achievement_id,
    playerId: row.player_id,
    rank: Number(row.rank),
    progress: Number(row.progress),
    unlockedAt: row.unlocked_at === null ? undefined : Number(row.unlocked_at),
    updatedAt: Number(row.updated_at),
  };
}

export async function loadAllAchievementProgressForPlayer(
  playerId: string,
): Promise<AchievementProgress[]> {
  return loadAchievementRecords(playerId);
}

/** One player's records, or everyone's. */
export async function loadAchievementRecords(playerId: string | null = null): Promise<AchievementProgress[]> {
  await ensurePlayerAchievementsReady();

  const result = await pool.query<{
    player_id: string;
    achievement_id: string;
    rank: number;
    progress: number;
    unlocked_at: string | null;
    updated_at: string;
  }>(
    `SELECT player_id, achievement_id, rank, progress, unlocked_at, updated_at
     FROM player_achievements
     WHERE $1::text IS NULL OR player_id = $1`,
    [playerId],
  );

  return result.rows.map(rowToAchievementProgress);
}

export async function loadAchievementProgress(
  playerId: string,
  achievementId: string,
  db: Pick<PoolClient, 'query'> = pool,
): Promise<AchievementProgress | null> {
  await ensurePlayerAchievementsReady();

  const result = await db.query<{
    player_id: string;
    achievement_id: string;
    rank: number;
    progress: number;
    unlocked_at: string | null;
    updated_at: string;
  }>(
    `SELECT player_id, achievement_id, rank, progress, unlocked_at, updated_at
     FROM player_achievements
     WHERE player_id = $1 AND achievement_id = $2`,
    [playerId, achievementId],
  );

  const row = result.rows[0];
  return row ? rowToAchievementProgress(row) : null;
}

export async function saveAchievementProgress(progress: AchievementProgress): Promise<void> {
  await ensurePlayerAchievementsReady();
  if (await writeAchievementProgress(pool, progress)) {
    notifyPlayerChanged(progress.playerId);
  }
}

/** Returns whether anything a player can see changed; inside a transaction the caller signals it after the commit. */
export async function writeAchievementProgress(
  db: Pick<PoolClient, 'query'>,
  progress: AchievementProgress,
): Promise<boolean> {

  // `old` reads the row as it was before this statement, so the answer tells
  // whether rank, progress or unlock really changed. Reading achievements
  // re-saves some of them; only a real change may wake the player's waiting
  // `/player/changes` request, or that read would wake it again and again.
  const result = await db.query<{ changed: boolean }>(
    `WITH old AS (
      SELECT rank, progress, unlocked_at
      FROM player_achievements
      WHERE player_id = $1 AND achievement_id = $2
    ), saved AS (
      INSERT INTO player_achievements (
        player_id,
        achievement_id,
        rank,
        progress,
        unlocked_at,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (player_id, achievement_id) DO UPDATE SET
        rank = EXCLUDED.rank,
        progress = EXCLUDED.progress,
        unlocked_at = CASE
          WHEN EXCLUDED.rank > 0
            THEN COALESCE(player_achievements.unlocked_at, EXCLUDED.unlocked_at)
          ELSE NULL
        END,
        updated_at = EXCLUDED.updated_at
      RETURNING rank, progress, unlocked_at
    )
    SELECT NOT EXISTS (
      SELECT 1 FROM old, saved
      WHERE old.rank = saved.rank
        AND old.progress = saved.progress
        AND old.unlocked_at IS NOT DISTINCT FROM saved.unlocked_at
    ) AS changed`,
    [
      progress.playerId,
      progress.achievementId,
      progress.rank,
      progress.progress,
      progress.unlockedAt ?? null,
      progress.updatedAt,
    ],
  );
  return result.rows[0]?.changed === true;
}
