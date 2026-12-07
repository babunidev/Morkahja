import { loadPlayerAvatars } from '../../services/playerService.js';
import {
  FIRESTARTER_ACHIEVEMENT_ID,
  decodeFirestarterProgress,
  encodeFirestarterProgress,
  firestarterRankDefinition,
  firestarterRankFromState,
  totalAvatarLevels,
} from './firestarterAchievement.js';
import { advanceAchievement } from './achievementAwards.js';
import { loadAchievementProgress } from './achievementPersistence.js';

export interface FirestarterState {
  avatarCount: number;
  totalLevels: number;
  rank: number;
}

export function mergeFirestarterPeaks(
  storedProgress: number | undefined,
  storedRank: number | undefined,
  liveAvatarCount: number,
  liveTotalLevels: number,
): {
  peakAvatarCount: number;
  peakTotalLevels: number;
  rank: number;
  progress: number;
} {
  const peaks = decodeFirestarterProgress(storedProgress ?? 0, storedRank ?? 0);
  const peakAvatarCount = Math.max(peaks.peakAvatarCount, liveAvatarCount);
  const peakTotalLevels = Math.max(peaks.peakTotalLevels, liveTotalLevels);
  const computedRank = firestarterRankFromState(peakAvatarCount, peakTotalLevels);
  // Ranks never go down: earlier milestones stay earned after rule changes.
  const rank = Math.max(storedRank ?? 0, computedRank);

  return {
    peakAvatarCount,
    peakTotalLevels,
    rank,
    progress: encodeFirestarterProgress(peakAvatarCount, peakTotalLevels),
  };
}

export async function loadFirestarterState(playerId: string): Promise<FirestarterState> {
  const avatars = await loadPlayerAvatars(playerId);
  const liveAvatarCount = avatars.length;
  const liveTotalLevels = totalAvatarLevels(avatars);
  const existing = await loadAchievementProgress(playerId, FIRESTARTER_ACHIEVEMENT_ID);
  const merged = mergeFirestarterPeaks(
    existing?.progress,
    existing?.rank,
    liveAvatarCount,
    liveTotalLevels,
  );

  return {
    avatarCount: merged.peakAvatarCount,
    totalLevels: merged.peakTotalLevels,
    rank: merged.rank,
  };
}

export async function syncFirestarterAchievementProgress(
  playerId: string,
  timestamp = Date.now(),
): Promise<FirestarterState> {
  const avatars = await loadPlayerAvatars(playerId);
  const liveAvatarCount = avatars.length;
  const liveTotalLevels = totalAvatarLevels(avatars);
  let state: FirestarterState = { avatarCount: liveAvatarCount, totalLevels: liveTotalLevels, rank: 0 };
  await advanceAchievement(
    playerId,
    FIRESTARTER_ACHIEVEMENT_ID,
    timestamp,
    (existing) => {
      const merged = mergeFirestarterPeaks(
        existing?.progress,
        existing?.rank,
        liveAvatarCount,
        liveTotalLevels,
      );
      state = { avatarCount: merged.peakAvatarCount, totalLevels: merged.peakTotalLevels, rank: merged.rank };
      return { progress: merged.progress, rank: merged.rank, previousRank: existing?.rank ?? 0 };
    },
    (rank) => firestarterRankDefinition(rank)?.title,
  );
  return state;
}
