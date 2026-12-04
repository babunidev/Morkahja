import { gameSolutions } from '../../data/gameContent.js';
import { isPermanentSkillRecord, type SkillSolutionRecord } from '@shared/permanentSkills';
import { essenceRewardCount, interpretRoll } from '@shared/diceInterpreter';
import {
  ATRANOR_ESSENCE_CHARGES,
  DEATH_ENCOUNTER_ID,
  isAtranorSurvivalRoll,
} from '@shared/deathEncounter';

export const LEVEL_UP_ENCOUNTER_ID = 2;

/** A racial or role skill in the game content (D-081). */
export function isPermanentSkillId(solutionId: number): boolean {
  try {
    const record = (gameSolutions() as Record<string, SkillSolutionRecord | undefined>)[String(solutionId)];
    return isPermanentSkillRecord(record);
  } catch {
    // Content not loaded (tests): nothing is a skill.
    return false;
  }
}
export { DEATH_ENCOUNTER_ID } from '@shared/deathEncounter';

export interface VisibleRewardEntry {
  quantity: number;
  solutionId: number;
}

export function visibleEncounterRewardIds({
  encounterId,
  prosperityRewardId,
  rewardIds,
  outcome,
  roll,
}: {
  encounterId: number;
  prosperityRewardId?: number | null;
  rewardIds: number[];
  outcome: ReturnType<typeof interpretRoll>;
  /** The finished total; Atranor decides by it, not by the tier (D-055). */
  roll?: number | null;
}): number[] {
  if (encounterId === LEVEL_UP_ENCOUNTER_ID) {
    return rewardIds;
  }

  if (encounterId === DEATH_ENCOUNTER_ID) {
    return isAtranorSurvivalRoll(roll) ? rewardIds : [];
  }

  if (outcome === null) {
    return [];
  }

  const successful = outcome === 'Fortune' || outcome === 'Prosperity';

  if (!successful) {
    return [];
  }

  // Server resolutions already include the essences in rewardIds
  // (withProsperityEssenceReward). Only append for pre-resolution preview:
  // the first essence, from 16 up (D-079); without a total, a Prosperity.
  const earnsEssence = typeof roll === 'number' ? essenceRewardCount(roll) > 0 : outcome === 'Prosperity';
  const shouldAppendProsperity =
    earnsEssence
    && prosperityRewardId != null
    && !rewardIds.includes(prosperityRewardId);

  return [
    ...rewardIds,
    ...(shouldAppendProsperity ? [prosperityRewardId] : []),
  ];
}

/** Mirrors server grant size: one mSolutionUses charge per reward ID entry. */
export function rewardQuantityForVisibleEntry({
  encounterId,
  avatarLevel,
  solutionUses,
  skill = false,
}: {
  encounterId: number;
  avatarLevel: number;
  /** Kept for callers; Atranor's charges no longer depend on the tier (D-055). */
  outcome?: ReturnType<typeof interpretRoll>;
  solutionUses: number;
  /** A racial or role skill (D-081). */
  skill?: boolean;
}): number {
  if (encounterId === LEVEL_UP_ENCOUNTER_ID) {
    // D-081: the learned skill starts full (charges = level); each rolled essence is one charge.
    return skill ? Math.max(1, avatarLevel) : 1;
  }

  if (encounterId === DEATH_ENCOUNTER_ID) {
    return ATRANOR_ESSENCE_CHARGES;
  }

  return Math.max(1, solutionUses);
}

export function visibleEncounterRewards({
  encounterId,
  prosperityRewardId,
  rewardIds,
  outcome,
  roll,
  avatarLevel,
  getSolutionUses,
  rewardChargeBonus,
  isSkill = isPermanentSkillId,
}: {
  encounterId: number;
  prosperityRewardId?: number | null;
  rewardIds: number[];
  outcome: ReturnType<typeof interpretRoll>;
  /** The finished total; Atranor decides by it, not by the tier (D-055). */
  roll?: number | null;
  avatarLevel: number;
  getSolutionUses: (rewardId: number) => number | undefined;
  /** Two extra charges on one reward when a 25 filled an already full row (D-038). */
  rewardChargeBonus?: { solutionId: number; charges: number } | null;
  /** Whether a reward is a racial or role skill (D-081); by default from the game content. */
  isSkill?: (rewardId: number) => boolean;
}): VisibleRewardEntry[] {
  const merged = new Map<number, number>();

  for (const rewardId of visibleEncounterRewardIds({
    encounterId,
    prosperityRewardId,
    rewardIds,
    outcome,
    roll,
  })) {
    const solutionUses = getSolutionUses(rewardId);

    if (solutionUses === undefined) {
      continue;
    }

    const quantity = rewardQuantityForVisibleEntry({
      encounterId,
      avatarLevel,
      outcome,
      solutionUses,
      skill: encounterId === LEVEL_UP_ENCOUNTER_ID && isSkill(rewardId),
    });
    merged.set(rewardId, (merged.get(rewardId) ?? 0) + quantity);
  }

  if (
    rewardChargeBonus
    && rewardChargeBonus.charges > 0
    && merged.has(rewardChargeBonus.solutionId)
  ) {
    merged.set(
      rewardChargeBonus.solutionId,
      (merged.get(rewardChargeBonus.solutionId) ?? 0) + rewardChargeBonus.charges,
    );
  }

  return [...merged.entries()]
    .map(([solutionId, quantity]) => ({ solutionId, quantity }))
    .sort((left, right) => left.solutionId - right.solutionId);
}
