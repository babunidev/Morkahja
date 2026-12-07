import { notifyPlayerChanged } from '../../db/playerChanges.js';
import {
  announceAlphaPlayerRank,
  applyAlphaPlayerPoints,
  withPlayerAchievements,
} from './achievementAwards.js';

/**
 * Alpha Player progress: one point per level-up or death, and
 * ALPHA_PLAYER_POINTS_PER_SOUL_LINK for each soul link that pays its gift
 * (Babuni, 2026-11-26, D-068). New ranks in other achievements add their point
 * in `advanceAchievement` (D-090). Lives in its own module so the soul-link
 * gift can award it without importing the achievement engine.
 */
export async function addAlphaPlayerProgress(
  playerId: string,
  amount: number,
  timestamp = Date.now(),
): Promise<void> {
  if (!Number.isInteger(amount) || amount <= 0) {
    return;
  }
  const rank = await withPlayerAchievements(playerId, (client) => (
    applyAlphaPlayerPoints(client, playerId, amount, timestamp)
  ));
  notifyPlayerChanged(playerId);
  await announceAlphaPlayerRank(playerId, rank);
}
