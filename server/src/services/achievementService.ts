import { loadHomecomingState, type HomecomingState } from '../domain/achievements/homecomingProgress.js';
import {
  HOMECOMING_ACHIEVEMENT_ID,
  HOMECOMING_ENCOUNTERS_REQUIRED,
  HOMECOMING_BASE_ICON,
  HOMECOMING_CHAIN_TEXT,
  HOMECOMING_CHAIN_TITLE,
  HOMECOMING_RANKS,
  homecomingProgressBand,
  homecomingRankDefinition,
  homecomingRankFromProgress,
} from '../domain/achievements/homecomingAchievement.js';
import {
  ALPHA_PLAYER_ACHIEVEMENT_ID,
  ALPHA_PLAYER_BASE_ICON,
  ALPHA_PLAYER_CHAIN_TEXT,
  ALPHA_PLAYER_CHAIN_TITLE,
  ALPHA_PLAYER_RANK4_SLOT_CAP,
  ALPHA_PLAYER_RANKS,
  alphaPlayerProgressBand,
  alphaPlayerRankDefinition,
  ALPHA_PLAYER_SEALED_TEXT,
  alphaPlayerAwardedRank,
} from '../domain/achievements/alphaPlayerAchievement.js';
import {
  isAlphaPlayerGloballyLocked,
  loadAlphaPlayerGlobalState,
} from '../domain/achievements/alphaPlayerGlobalLock.js';
import {
  ADVENTURER_ACHIEVEMENT_ID,
  ADVENTURER_BASE_ICON,
  ADVENTURER_RANKS,
  adventurerProgressBand,
  adventurerRankDefinition,
  adventurerRankFromProgress,
} from '../domain/achievements/adventurerAchievement.js';
import {
  loadAchievementProgress,
  reconcileAchievementProgress,
} from '../domain/achievements/achievementPersistence.js';
import {
  claimDailyReward,
  getDailyRewardStatus,
  type DailyRewardStatus,
} from '../domain/achievements/dailyRewardService.js';
import {
  FIRESTARTER_ACHIEVEMENT_ID,
  FIRESTARTER_BASE_ICON,
  FIRESTARTER_RANKS,
  firestarterProgressBand,
  firestarterRankDefinition,
} from '../domain/achievements/firestarterAchievement.js';
import { loadFirestarterState } from '../domain/achievements/firestarterProgress.js';
import {
  CONTRIBUTOR_ACHIEVEMENT_ID,
  CONTRIBUTOR_BASE_ICON,
  CONTRIBUTOR_RANKS,
  contributorProgressBand,
  contributorRankDefinition,
  contributorRankFromProgress,
} from '../domain/achievements/contributorAchievement.js';
import {
  BLESSED_ACHIEVEMENT_ID,
  BLESSED_BASE_ICON,
  BLESSED_CHAIN_TEXT,
  BLESSED_RANKS,
  blessedProgressBand,
  blessedRankDefinition,
  blessedRankFromProgress,
} from '../domain/achievements/blessedAchievement.js';
import {
  ENCOUNTER_SOLVE_ACHIEVEMENTS,
  type EncounterSolveAchievementConfig,
  encounterSolveProgressBand,
  encounterSolveRankDefinition,
  encounterSolveRankFromProgress,
} from '../domain/achievements/encounterSolveAchievements.js';
import {
  SPIRITGUIDE_ACHIEVEMENT_ID,
  SPIRITGUIDE_BASE_ICON,
  SPIRITGUIDE_CHAIN_TEXT,
  SPIRITGUIDE_CHAIN_TITLE,
  SPIRITGUIDE_RANKS,
  spiritguideProgressBand,
  spiritguideRankDefinition,
  spiritguideRankFromProgress,
} from '../domain/achievements/spiritguideAchievement.js';

export interface AchievementRankView {
  rank: number;
  title: string;
  text: string;
  rankOverlayUrl?: string;
}

export interface AchievementProgressView {
  achievementId: string;
  rank: number;
  progress: number;
  bandStart: number;
  bandEnd: number | null;
  progressInBand: number;
  baseIconUrl: string;
  rankOverlayUrl?: string;
  title: string;
  text: string;
  ranks: AchievementRankView[];
  chainTitle?: string;
  globallyLocked?: boolean;
  /** Alpha Player only: Legendborn (rank 4) places still free of the first 100 (D-068). */
  legendbornPlacesLeft?: number;
}

export interface AchievementsSnapshot {
  achievements: AchievementProgressView[];
  dailyReward: DailyRewardStatus;
}

function toPublicPath(relativePath: string): string {
  return `/${relativePath.replace(/^\/+/, '')}`;
}

/** Hide achievement chains until the player has started them. */
function isAchievementVisible(achievement: AchievementProgressView): boolean {
  // Alpha Player shows from the start while its places are open, so new
  // players learn about it (Babuni, 2026-11-26, D-068). Once sealed, only an
  // earned rank is shown (D-090).
  if (achievement.achievementId === ALPHA_PLAYER_ACHIEVEMENT_ID) {
    return !achievement.globallyLocked || achievement.rank > 0;
  }
  return achievement.progress > 0 || achievement.rank > 0;
}

function buildAdventurerView(progress: number): AchievementProgressView {
  const rank = adventurerRankFromProgress(progress);
  const rankDefinition = adventurerRankDefinition(rank);
  const band = adventurerProgressBand(progress);
  const fallback = ADVENTURER_RANKS[0];

  return {
    achievementId: ADVENTURER_ACHIEVEMENT_ID,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(ADVENTURER_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    title: rankDefinition?.title ?? fallback.title,
    text: rankDefinition?.text ?? fallback.text,
    ranks: ADVENTURER_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildFirestarterView(
  avatarCount: number,
  totalLevels: number,
  rank: number,
): AchievementProgressView {
  const rankDefinition = firestarterRankDefinition(rank);
  const band = firestarterProgressBand(avatarCount, totalLevels);
  const fallback = FIRESTARTER_RANKS[0];

  return {
    achievementId: FIRESTARTER_ACHIEVEMENT_ID,
    rank,
    progress: rank >= 2 ? totalLevels : avatarCount,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(FIRESTARTER_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    title: rankDefinition?.title ?? fallback.title,
    text: rankDefinition?.text ?? fallback.text,
    ranks: FIRESTARTER_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildEncounterSolveView(
  config: EncounterSolveAchievementConfig,
  progress: number,
): AchievementProgressView {
  const rank = encounterSolveRankFromProgress(config, progress);
  const rankDefinition = encounterSolveRankDefinition(config, rank);
  const band = encounterSolveProgressBand(progress);
  const fallback = config.ranks[0];

  return {
    achievementId: config.achievementId,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(config.baseIcon),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    chainTitle: config.chainTitle,
    title: rankDefinition?.title ?? (rank > 0 ? fallback.title : config.chainTitle),
    text: rankDefinition?.text ?? (rank > 0 ? fallback.text : config.chainText),
    ranks: config.ranks.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildBlessedView(progress: number): AchievementProgressView {
  const rank = blessedRankFromProgress(progress);
  const rankDefinition = blessedRankDefinition(rank);
  const band = blessedProgressBand(progress);
  const fallback = BLESSED_RANKS[0];

  return {
    achievementId: BLESSED_ACHIEVEMENT_ID,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(BLESSED_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    title: rankDefinition?.title ?? (rank > 0 ? fallback.title : 'Blessed'),
    text: rankDefinition?.text ?? (rank > 0 ? fallback.text : BLESSED_CHAIN_TEXT),
    ranks: BLESSED_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildContributorView(progress: number): AchievementProgressView {
  const rank = contributorRankFromProgress(progress);
  const rankDefinition = contributorRankDefinition(rank);
  const band = contributorProgressBand(progress);
  const fallback = CONTRIBUTOR_RANKS[0];

  return {
    achievementId: CONTRIBUTOR_ACHIEVEMENT_ID,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(CONTRIBUTOR_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    title: rankDefinition?.title ?? fallback.title,
    text: rankDefinition?.text ?? fallback.text,
    ranks: CONTRIBUTOR_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

/**
 * Homecoming's bar runs over encounters, not homelands: 0–100 for the best
 * avatar whose homeland is still closed; the rank counts homelands earned.
 */
function buildHomecomingView(state: HomecomingState): AchievementProgressView {
  const rank = homecomingRankFromProgress(state.earned);
  const rankDefinition = homecomingRankDefinition(rank);
  const complete = homecomingProgressBand(state.earned).bandEnd === null;

  return {
    achievementId: HOMECOMING_ACHIEVEMENT_ID,
    rank,
    progress: complete ? state.earned : state.towardNext,
    bandStart: 0,
    bandEnd: complete ? null : HOMECOMING_ENCOUNTERS_REQUIRED,
    progressInBand: complete ? 1 : state.towardNext / HOMECOMING_ENCOUNTERS_REQUIRED,
    baseIconUrl: toPublicPath(HOMECOMING_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    chainTitle: HOMECOMING_CHAIN_TITLE,
    title: rankDefinition?.title ?? HOMECOMING_CHAIN_TITLE,
    text: rankDefinition?.text ?? HOMECOMING_CHAIN_TEXT,
    ranks: HOMECOMING_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildSpiritguideView(progress: number): AchievementProgressView {
  const rank = spiritguideRankFromProgress(progress);
  const rankDefinition = spiritguideRankDefinition(rank);
  const band = spiritguideProgressBand(progress);
  const fallback = SPIRITGUIDE_RANKS[0];

  return {
    achievementId: SPIRITGUIDE_ACHIEVEMENT_ID,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(SPIRITGUIDE_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    chainTitle: SPIRITGUIDE_CHAIN_TITLE,
    title: rankDefinition?.title ?? (rank > 0 ? fallback.title : SPIRITGUIDE_CHAIN_TITLE),
    text: rankDefinition?.text ?? (rank > 0 ? fallback.text : SPIRITGUIDE_CHAIN_TEXT),
    ranks: SPIRITGUIDE_RANKS.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

function buildAlphaPlayerView(
  { progress, rank }: { progress: number; rank: number },
  globallyLocked: boolean,
  legendbornPlacesLeft: number,
): AchievementProgressView {
  const rankDefinition = alphaPlayerRankDefinition(rank);
  // Once sealed, the earned rank is the player's highest and counts as completed (D-090).
  const band = globallyLocked
    ? { bandStart: 0, bandEnd: null, progressInBand: 1 }
    : alphaPlayerProgressBand(progress, rank);
  const ranks = globallyLocked
    ? ALPHA_PLAYER_RANKS.filter((entry) => entry.rank <= rank)
    : ALPHA_PLAYER_RANKS;

  return {
    achievementId: ALPHA_PLAYER_ACHIEVEMENT_ID,
    rank,
    progress,
    bandStart: band.bandStart,
    bandEnd: band.bandEnd,
    progressInBand: band.progressInBand,
    baseIconUrl: toPublicPath(ALPHA_PLAYER_BASE_ICON),
    rankOverlayUrl: rankDefinition?.rankOverlayPath
      ? toPublicPath(rankDefinition.rankOverlayPath)
      : undefined,
    chainTitle: ALPHA_PLAYER_CHAIN_TITLE,
    globallyLocked,
    legendbornPlacesLeft,
    title: rankDefinition?.title ?? ALPHA_PLAYER_CHAIN_TITLE,
    text: globallyLocked ? ALPHA_PLAYER_SEALED_TEXT : rankDefinition?.text ?? ALPHA_PLAYER_CHAIN_TEXT,
    ranks: ranks.map((entry) => ({
      rank: entry.rank,
      title: entry.title,
      text: entry.text,
      rankOverlayUrl: entry.rankOverlayPath
        ? toPublicPath(entry.rankOverlayPath)
        : undefined,
    })),
  };
}

async function loadSyncedAchievementProgress(
  playerId: string,
  achievementId: string,
): Promise<number> {
  const stored = await loadAchievementProgress(playerId, achievementId);

  if (!stored) {
    return 0;
  }

  const synced = await reconcileAchievementProgress(stored);
  return synced.progress;
}

async function readAchievementProgressValue(
  playerId: string,
  achievementId: string,
): Promise<number> {
  const stored = await loadAchievementProgress(playerId, achievementId);
  return stored?.progress ?? 0;
}

async function readAlphaPlayer(playerId: string): Promise<{ progress: number; rank: number }> {
  const stored = await loadAchievementProgress(playerId, ALPHA_PLAYER_ACHIEVEMENT_ID);
  return { progress: stored?.progress ?? 0, rank: alphaPlayerAwardedRank(stored) };
}

function buildAchievementsViews(input: {
  adventurerProgress: number;
  firestarterState: Awaited<ReturnType<typeof loadFirestarterState>>;
  blessedProgress: number;
  combatantProgress: number;
  tricksterProgress: number;
  helperProgress: number;
  envoyProgress: number;
  contributorProgress: number;
  spiritguideProgress: number;
  homecoming: HomecomingState;
  alpha: { progress: number; rank: number };
  alphaLocked: boolean;
  alphaPlacesLeft: number;
}): AchievementProgressView[] {
  const allAchievements = [
    buildAdventurerView(input.adventurerProgress),
    buildFirestarterView(
      input.firestarterState.avatarCount,
      input.firestarterState.totalLevels,
      input.firestarterState.rank,
    ),
    buildBlessedView(input.blessedProgress),
    buildEncounterSolveView(ENCOUNTER_SOLVE_ACHIEVEMENTS[0], input.combatantProgress),
    buildEncounterSolveView(ENCOUNTER_SOLVE_ACHIEVEMENTS[1], input.tricksterProgress),
    buildEncounterSolveView(ENCOUNTER_SOLVE_ACHIEVEMENTS[2], input.helperProgress),
    buildEncounterSolveView(ENCOUNTER_SOLVE_ACHIEVEMENTS[3], input.envoyProgress),
    buildContributorView(input.contributorProgress),
    buildSpiritguideView(input.spiritguideProgress),
    buildHomecomingView(input.homecoming),
    buildAlphaPlayerView(input.alpha, input.alphaLocked, input.alphaPlacesLeft),
  ];

  return allAchievements.filter(isAchievementVisible);
}

/** Read-only snapshot for viewing another player (no progress writes or unlock events). */
export async function getAchievementsSnapshotReadOnly(
  playerId: string,
): Promise<AchievementProgressView[]> {
  const [
    adventurerProgress,
    firestarterState,
    blessedProgress,
    combatantProgress,
    tricksterProgress,
    helperProgress,
    envoyProgress,
    contributorProgress,
    spiritguideProgress,
    homecoming,
    alpha,
    alphaGlobal,
  ] = await Promise.all([
    readAchievementProgressValue(playerId, ADVENTURER_ACHIEVEMENT_ID),
    loadFirestarterState(playerId),
    readAchievementProgressValue(playerId, BLESSED_ACHIEVEMENT_ID),
    readAchievementProgressValue(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[0].achievementId),
    readAchievementProgressValue(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[1].achievementId),
    readAchievementProgressValue(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[2].achievementId),
    readAchievementProgressValue(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[3].achievementId),
    readAchievementProgressValue(playerId, CONTRIBUTOR_ACHIEVEMENT_ID),
    readAchievementProgressValue(playerId, SPIRITGUIDE_ACHIEVEMENT_ID),
    loadHomecomingState(playerId),
    readAlphaPlayer(playerId),
    loadAlphaPlayerGlobalState(),
  ]);
  const alphaLocked = isAlphaPlayerGloballyLocked(alphaGlobal);

  return buildAchievementsViews({
    adventurerProgress,
    firestarterState,
    blessedProgress,
    combatantProgress,
    tricksterProgress,
    helperProgress,
    envoyProgress,
    contributorProgress,
    spiritguideProgress,
    homecoming,
    alpha,
    alphaLocked,
    alphaPlacesLeft: alphaLocked ? 0 : Math.max(0, ALPHA_PLAYER_RANK4_SLOT_CAP - alphaGlobal.rank4Count),
  });
}

export async function getAchievementsSnapshot(
  playerId: string,
): Promise<AchievementsSnapshot> {
  const [
    adventurerProgress,
    firestarterState,
    blessedProgress,
    combatantProgress,
    tricksterProgress,
    helperProgress,
    envoyProgress,
    contributorProgress,
    spiritguideProgress,
    homecoming,
    alpha,
    alphaGlobal,
  ] = await Promise.all([
    loadSyncedAchievementProgress(playerId, ADVENTURER_ACHIEVEMENT_ID),
    loadFirestarterState(playerId),
    loadSyncedAchievementProgress(playerId, BLESSED_ACHIEVEMENT_ID),
    loadSyncedAchievementProgress(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[0].achievementId),
    loadSyncedAchievementProgress(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[1].achievementId),
    loadSyncedAchievementProgress(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[2].achievementId),
    loadSyncedAchievementProgress(playerId, ENCOUNTER_SOLVE_ACHIEVEMENTS[3].achievementId),
    loadSyncedAchievementProgress(playerId, CONTRIBUTOR_ACHIEVEMENT_ID),
    loadSyncedAchievementProgress(playerId, SPIRITGUIDE_ACHIEVEMENT_ID),
    loadHomecomingState(playerId),
    readAlphaPlayer(playerId),
    loadAlphaPlayerGlobalState(),
  ]);
  const alphaLocked = isAlphaPlayerGloballyLocked(alphaGlobal);

  return {
    achievements: buildAchievementsViews({
      adventurerProgress,
      firestarterState,
      blessedProgress,
      combatantProgress,
      tricksterProgress,
      helperProgress,
      envoyProgress,
      contributorProgress,
      spiritguideProgress,
      homecoming,
      alpha,
      alphaLocked,
      alphaPlacesLeft: alphaLocked ? 0 : Math.max(0, ALPHA_PLAYER_RANK4_SLOT_CAP - alphaGlobal.rank4Count),
    }),
    dailyReward: await getDailyRewardStatus(playerId),
  };
}

export async function claimPlayerDailyReward(playerId: string): Promise<{
  achievements: AchievementsSnapshot;
  granted: boolean;
  currencies: { yellow_red_gem: number; [key: string]: number | undefined };
}> {
  const claim = await claimDailyReward(playerId);
  const snapshot = await getAchievementsSnapshot(playerId);

  return {
    achievements: snapshot,
    granted: claim.granted,
    currencies: {
      ...claim.currencies,
      yellow_red_gem: claim.currencies.yellow_red_gem ?? 0,
    },
  };
}
