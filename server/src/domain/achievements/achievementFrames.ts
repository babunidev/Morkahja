import { FRAME_TYPE_ACHIEVEMENT } from '@shared/avatarFrames.js';
import { withDocumentTransaction } from '../../db/postgresDocumentStore.js';
import { getFramesData } from '../../services/gameData.js';
import type { PlayerDocument } from '../../types/player.js';
import {
  currentAchievementRank,
  loadAchievementRecords,
  loadAllAchievementProgressForPlayer,
} from './achievementPersistence.js';
import type { AchievementProgress } from './achievementProgress.js';
import { HOMECOMING_ACHIEVEMENT_ID, HOMECOMING_MAX_RANK } from './homecomingAchievement.js';

/** Every other chain has four ranks. */
const HIGHEST_RANK = 4;

/** The frames these records have earned under today's thresholds; Legendborn only as an awarded place (D-090). */
function earnedFrames(records: readonly AchievementProgress[]): number[] {
  const finished = new Set(records
    .filter((record) => currentAchievementRank(record)
      >= (record.achievementId === HOMECOMING_ACHIEVEMENT_ID ? HOMECOMING_MAX_RANK : HIGHEST_RANK))
    .map((record) => record.achievementId));
  return getFramesData().Frames.flatMap((frame) => (
    frame?.frameType === FRAME_TYPE_ACHIEVEMENT && finished.has(frame.frameAchievement ?? '') ? [frame.frameID] : []
  ));
}

async function grantFrames(playerId: string, earned: readonly number[]): Promise<number> {
  if (earned.length === 0) {
    return 0;
  }
  return withDocumentTransaction(async (transaction) => {
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    const owned = player?.achievementFrames ?? [];
    const added = earned.filter((id) => !owned.includes(id));
    if (!player || added.length === 0) {
      return 0;
    }
    await transaction.setPlayer(playerId, {
      achievementFrames: [...owned, ...added],
      freeFrameEquips: [...player.freeFrameEquips ?? [], ...added],
      pendingFrameReveals: [...player.pendingFrameReveals ?? [], ...added],
      updatedAt: Date.now(),
    }, { merge: true });
    return added.length;
  });
}

/**
 * An achievement's highest rank gives the account its frame, once and for good
 * (D-091). Safe to repeat: it only adds what is missing. Called after every
 * rank-up; a failure is made up for at the next one or at server start.
 */
export async function syncAchievementFrames(playerId: string): Promise<void> {
  try {
    await grantFrames(playerId, earnedFrames(await loadAllAchievementProgressForPlayer(playerId)));
  } catch (error) {
    console.error('Achievement frames: check failed', { playerId, error });
  }
}

/** At start-up: ranks reached before their frame existed count too. Returns how many frames were new. */
export async function syncAchievementFramesForAllPlayers(): Promise<number> {
  const byPlayer = new Map<string, AchievementProgress[]>();
  for (const record of await loadAchievementRecords()) {
    byPlayer.set(record.playerId, [...byPlayer.get(record.playerId) ?? [], record]);
  }
  let added = 0;
  for (const [playerId, records] of byPlayer) {
    added += await grantFrames(playerId, earnedFrames(records));
  }
  return added;
}
