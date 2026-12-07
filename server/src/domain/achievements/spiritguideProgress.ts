import { addToCount, advanceAchievement } from './achievementAwards.js';
import {
  SPIRITGUIDE_ACHIEVEMENT_ID,
  spiritguideRankDefinition,
  spiritguideRankFromProgress,
} from './spiritguideAchievement.js';

/**
 * Grants a single Spiritguide progress point ("Gift of the Gods") to the soul-link
 * target. Lives in its own module so the soul-link gift (soulLinkGift.ts) can award it without
 * importing the achievement engine (which would create a cycle).
 */
export async function awardSpiritguidePoint(
  playerId: string,
  timestamp = Date.now(),
): Promise<void> {
  await advanceAchievement(
    playerId,
    SPIRITGUIDE_ACHIEVEMENT_ID,
    timestamp,
    addToCount(1, spiritguideRankFromProgress),
    (rank) => spiritguideRankDefinition(rank)?.title,
  );
}
