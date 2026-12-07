import type { PoolClient } from 'pg';
import { pool } from '../../db/postgresDocumentStore.js';
import { notifyPlayerChanged } from '../../db/playerChanges.js';
import { recordAchievementUnlockedEvent } from '../../services/gameEventService.js';
import {
  loadAchievementProgress,
  writeAchievementProgress,
} from './achievementPersistence.js';
import { syncAchievementFrames } from './achievementFrames.js';
import type { AchievementProgress } from './achievementProgress.js';
import {
  ALPHA_PLAYER_ACHIEVEMENT_ID,
  ALPHA_PLAYER_MAX_RANK,
  alphaPlayerAwardedRank,
  alphaPlayerRankDefinition,
  alphaPlayerRankFromProgress,
} from './alphaPlayerAchievement.js';
import {
  ensureAlphaPlayerGlobalStateReady,
  isAlphaPlayerGloballyLocked,
  lockAlphaPlayerGlobalState,
  saveLegendbornCount,
} from './alphaPlayerGlobalLock.js';

/** Runs `work` in one transaction, with the player's achievements locked against parallel awards. */
export async function withPlayerAchievements<T>(
  playerId: string,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  await ensureAlphaPlayerGlobalStateReady();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`achievements:${playerId}`]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Adds Alpha Player points inside the caller's transaction; a Legendborn place
 * and the rank are stored together or not at all (D-090). Returns the new rank,
 * or null when it did not rise. Nothing counts once the achievement is sealed.
 */
export async function applyAlphaPlayerPoints(
  client: PoolClient,
  playerId: string,
  points: number,
  timestamp: number,
): Promise<number | null> {
  const state = await lockAlphaPlayerGlobalState(client, timestamp);
  if (isAlphaPlayerGloballyLocked(state)) {
    return null;
  }
  const existing = await loadAchievementProgress(playerId, ALPHA_PLAYER_ACHIEVEMENT_ID, client);
  const previousRank = alphaPlayerAwardedRank(existing);
  const progress = (existing?.progress ?? 0) + points;
  // Not sealed, so a place is free.
  const rank = Math.max(previousRank, alphaPlayerRankFromProgress(progress));
  await writeAchievementProgress(client, {
    achievementId: ALPHA_PLAYER_ACHIEVEMENT_ID,
    playerId,
    rank,
    progress,
    updatedAt: timestamp,
    unlockedAt: existing?.unlockedAt ?? (rank >= 1 ? timestamp : undefined),
  });
  if (rank === ALPHA_PLAYER_MAX_RANK && previousRank < rank) {
    await saveLegendbornCount(client, { ...state, rank4Count: state.rank4Count + 1 }, timestamp);
  }
  return rank > previousRank ? rank : null;
}

/** Marks ranks `from` to `to` as counted and returns how many were new. */
export async function creditAchievementRanks(
  client: PoolClient,
  playerId: string,
  achievementId: string,
  from: number,
  to: number,
  timestamp: number,
): Promise<number> {
  const inserted = await client.query(
    `INSERT INTO alpha_player_rank_credits (player_id, achievement_id, rank, credited_at)
     SELECT $1, $2, rank, $5 FROM generate_series($3::int, $4::int) AS rank
     ON CONFLICT DO NOTHING`,
    [playerId, achievementId, from, to, timestamp],
  );
  return inserted.rowCount ?? 0;
}

export async function announceAlphaPlayerRank(playerId: string, rank: number | null): Promise<void> {
  if (rank !== null) {
    await syncAchievementFrames(playerId);
    await recordAchievementUnlockedEvent(playerId, {
      achievementId: ALPHA_PLAYER_ACHIEVEMENT_ID,
      rank,
      rankTitle: alphaPlayerRankDefinition(rank)?.title ?? `Rank ${rank}`,
    });
  }
}

/**
 * The one way an achievement other than Alpha Player advances: progress, rank
 * and one Alpha Player point per newly earned rank are saved together, then
 * announced. `advance` sees the stored record under the lock; null changes nothing.
 */
export async function advanceAchievement(
  playerId: string,
  achievementId: string,
  timestamp: number,
  advance: (existing: AchievementProgress | null) => {
    progress: number;
    rank: number;
    previousRank: number;
  } | null,
  rankTitle: (rank: number) => string | undefined,
): Promise<void> {
  const result = await withPlayerAchievements(playerId, async (client) => {
    const existing = await loadAchievementProgress(playerId, achievementId, client);
    const next = advance(existing);
    if (!next) {
      return null;
    }
    const changed = await writeAchievementProgress(client, {
      achievementId,
      playerId,
      rank: next.rank,
      progress: next.progress,
      updatedAt: timestamp,
      unlockedAt: next.rank >= 1 ? existing?.unlockedAt ?? timestamp : undefined,
    });
    const points = next.rank > next.previousRank
      ? await creditAchievementRanks(client, playerId, achievementId, next.previousRank + 1, next.rank, timestamp)
      : 0;
    const alphaRank = points > 0
      ? await applyAlphaPlayerPoints(client, playerId, points, timestamp)
      : null;
    return { ...next, alphaRank, changed };
  });
  if (!result) {
    return;
  }
  if (result.changed) {
    notifyPlayerChanged(playerId);
  }
  if (result.rank > result.previousRank) {
    await syncAchievementFrames(playerId);
    await recordAchievementUnlockedEvent(playerId, {
      achievementId,
      rank: result.rank,
      rankTitle: rankTitle(result.rank) ?? `Rank ${result.rank}`,
    });
  }
  await announceAlphaPlayerRank(playerId, result.alphaRank);
}

/** `advance` for chains whose rank follows from a growing count. */
export function addToCount(amount: number, rankFromProgress: (progress: number) => number) {
  return (existing: AchievementProgress | null) => {
    const previous = existing?.progress ?? 0;
    return {
      progress: previous + amount,
      rank: rankFromProgress(previous + amount),
      previousRank: rankFromProgress(previous),
    };
  };
}
