import { homecomingDailyRewardGems } from './homecomingAchievement.js';
import { adventurerDailyRewardGems } from './adventurerAchievement.js';
import { alphaPlayerDailyRewardGems } from './alphaPlayerAchievement.js';
import { spiritguideDailyRewardGems } from './spiritguideAchievement.js';

/** Upper bound for a single daily claim (all chains maxed + Alpha Player). */
export const MAX_DAILY_REWARD_GEMS = 300;
export const BASE_DAILY_REWARD_GEMS = 1;

export interface DailyRewardAchievementRanks {
  adventurer: number;
  firestarter: number;
  blessed: number;
  combatant: number;
  trickster: number;
  helper: number;
  envoy: number;
  contributor: number;
  spiritguide: number;
  alphaPlayer: number;
  homecoming: number;
}

export function sumAchievementRanks(ranks: DailyRewardAchievementRanks): number {
  return ranks.adventurer
    + ranks.firestarter
    + ranks.blessed
    + ranks.combatant
    + ranks.trickster
    + ranks.helper
    + ranks.envoy
    + ranks.contributor
    + ranks.spiritguide
    + ranks.alphaPlayer
    + ranks.homecoming;
}

export function computeDailyRewardGems(ranks: DailyRewardAchievementRanks): number {
  const raw = BASE_DAILY_REWARD_GEMS + adventurerDailyRewardGems(ranks.adventurer)
    + adventurerDailyRewardGems(ranks.firestarter)
    + adventurerDailyRewardGems(ranks.blessed)
    + adventurerDailyRewardGems(ranks.combatant)
    + adventurerDailyRewardGems(ranks.trickster)
    + adventurerDailyRewardGems(ranks.helper)
    + adventurerDailyRewardGems(ranks.envoy)
    + adventurerDailyRewardGems(ranks.contributor)
    + spiritguideDailyRewardGems(ranks.spiritguide)
    + alphaPlayerDailyRewardGems(ranks.alphaPlayer)
    + homecomingDailyRewardGems(ranks.homecoming);

  if (!Number.isFinite(raw) || raw <= 0) {
    return 0;
  }

  return Math.min(MAX_DAILY_REWARD_GEMS, Math.floor(raw));
}
