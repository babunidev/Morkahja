import type { GameEvent } from '../events/GameEvent.js';
import { addToCount, advanceAchievement } from './achievementAwards.js';
import { addAlphaPlayerProgress } from './alphaPlayerProgress.js';
import {
  ADVENTURER_ACHIEVEMENT_ID,
  adventurerRankDefinition,
  adventurerRankFromProgress,
} from './adventurerAchievement.js';
import { recordDailyEncounterPlayed } from './dailyRewardService.js';
import { tryEarnHomeland } from './homecomingProgress.js';
import { syncFirestarterAchievementProgress } from './firestarterProgress.js';
import {
  CONTRIBUTOR_ACHIEVEMENT_ID,
  contributorRankDefinition,
  contributorRankFromProgress,
} from './contributorAchievement.js';
import {
  BLESSED_ACHIEVEMENT_ID,
  blessedRankDefinition,
  blessedRankFromProgress,
  isBlessedLuckyOutcome,
} from './blessedAchievement.js';
import {
  type EncounterSolveAchievementConfig,
  encounterSolveRankDefinition,
  encounterSolveRankFromProgress,
  getEncounterSolveAchievementByType,
} from './encounterSolveAchievements.js';

const ENCOUNTER_PLAYED_EVENT_TYPES = new Set([
  'encounter_resolved',
  'encounter_failed',
]);

const ALPHA_PLAYER_ACTIVITY_EVENT_TYPES = new Set([
  'level_up',
  'avatar_died',
]);

const FIRESTARTER_ACTIVITY_EVENT_TYPES = new Set([
  'avatar_created',
  'level_up',
  'avatar_died',
]);

export async function handleGameEvent(event: GameEvent): Promise<void> {
  if (!event.playerId) {
    return;
  }

  if (ENCOUNTER_PLAYED_EVENT_TYPES.has(event.type)) {
    await recordDailyEncounterPlayed(event.playerId, event.timestamp);
    await processAdventurerEncounterPlayed(event.playerId, event.timestamp);
    if (event.avatarId) {
      await tryEarnHomeland(event.playerId, event.avatarId, event.timestamp);
    }
  }

  if (event.type === 'encounter_resolved') {
    if (isBlessedLuckyEncounter(event)) {
      await processBlessedLuckyEncounter(event.playerId, event.timestamp);
    }

    await processEncounterSolveAchievements(event);
  }

  if (ALPHA_PLAYER_ACTIVITY_EVENT_TYPES.has(event.type)) {
    await addAlphaPlayerProgress(event.playerId, 1, event.timestamp);
  }

  if (FIRESTARTER_ACTIVITY_EVENT_TYPES.has(event.type)) {
    await syncFirestarterAchievementProgress(event.playerId, event.timestamp);
  }

  if (event.type === 'gems_donated') {
    const amount = readDonationAmount(event.payload);
    if (amount > 0) {
      await processContributorGemsDonated(event.playerId, amount, event.timestamp);
    }
  }
}

function isBlessedLuckyEncounter(event: GameEvent): boolean {
  if (event.payload.success !== true) {
    return false;
  }

  const outcome = event.payload.outcome;
  return typeof outcome === 'string' && isBlessedLuckyOutcome(outcome);
}

function readEncounterType(payload: Record<string, unknown>): number | undefined {
  const encounterType = payload.encounterType;
  return typeof encounterType === 'number' && Number.isInteger(encounterType)
    ? encounterType
    : undefined;
}

async function processEncounterSolveAchievements(event: GameEvent): Promise<void> {
  if (event.payload.success !== true || !event.playerId) {
    return;
  }

  const encounterType = readEncounterType(event.payload);
  if (encounterType === undefined) {
    return;
  }

  const config = getEncounterSolveAchievementByType(encounterType);
  if (!config) {
    return;
  }

  await incrementEncounterSolveAchievement(event.playerId, config, event.timestamp);
}

async function incrementEncounterSolveAchievement(
  playerId: string,
  config: EncounterSolveAchievementConfig,
  timestamp: number,
): Promise<void> {
  await advanceAchievement(
    playerId,
    config.achievementId,
    timestamp,
    addToCount(1, (progress) => encounterSolveRankFromProgress(config, progress)),
    (rank) => encounterSolveRankDefinition(config, rank)?.title,
  );
}

async function processBlessedLuckyEncounter(
  playerId: string,
  timestamp: number,
): Promise<void> {
  await advanceAchievement(
    playerId,
    BLESSED_ACHIEVEMENT_ID,
    timestamp,
    addToCount(1, blessedRankFromProgress),
    (rank) => blessedRankDefinition(rank)?.title,
  );
}

function readDonationAmount(payload: Record<string, unknown>): number {
  const amount = payload.amount;
  return typeof amount === 'number' && Number.isFinite(amount) && amount > 0
    ? Math.floor(amount)
    : 0;
}

async function processContributorGemsDonated(
  playerId: string,
  amount: number,
  timestamp: number,
): Promise<void> {
  await advanceAchievement(
    playerId,
    CONTRIBUTOR_ACHIEVEMENT_ID,
    timestamp,
    addToCount(amount, contributorRankFromProgress),
    (rank) => contributorRankDefinition(rank)?.title,
  );
}

async function processAdventurerEncounterPlayed(
  playerId: string,
  timestamp: number,
): Promise<void> {
  await advanceAchievement(
    playerId,
    ADVENTURER_ACHIEVEMENT_ID,
    timestamp,
    addToCount(1, adventurerRankFromProgress),
    (rank) => adventurerRankDefinition(rank)?.title,
  );
}

