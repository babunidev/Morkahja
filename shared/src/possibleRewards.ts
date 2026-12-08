import { DEATH_ENCOUNTER_ID } from './deathEncounter.js';
import { RACE_ELEMENTS, essenceIdsOfElement, type ElementRace } from './essenceElements.js';
import { ESSENCE_SOLUTION_TYPE } from './solutionRarity.js';

/**
 * What an encounter can give. The server draws its rewards from these pools;
 * the client shows them in the solution shuffle while the player waits.
 */

export interface RewardSolutionRecord {
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionRewardType: number;
  mSolutionType: number;
}

const LEVEL_UP_ENCOUNTER_ID = 2;

/** An encounter's own rewards: every solution of its reward type. */
export function encounterRewardCandidates<T extends RewardSolutionRecord>(
  rewardType: number | undefined,
  solutions: Iterable<T>,
): T[] {
  return [...solutions].filter((solution) => solution?.mSolutionRewardType === rewardType);
}

/** An essence that a good roll adds in any ordinary encounter (D-079), whatever its element. */
export function isRolledEssence(solution: RewardSolutionRecord): boolean {
  return solution.mSolutionInventoryType === 3
    && solution.mSolutionRewardType === 3
    && solution.mSolutionType === ESSENCE_SOLUTION_TYPE;
}

/** Every solution this avatar can get in the encounter, whatever is rolled. */
export function possibleRewardIds({ encounterId, rewardType, rewardAmount, race, levelUpChoiceIds, solutions }: {
  encounterId: number;
  rewardType: number | undefined;
  rewardAmount: number;
  race: string;
  /** The skills the level-up offers. */
  levelUpChoiceIds: readonly number[];
  solutions: Iterable<RewardSolutionRecord>;
}): number[] {
  const records = [...solutions].filter(Boolean);
  if (encounterId === LEVEL_UP_ENCOUNTER_ID || encounterId === DEATH_ENCOUNTER_ID) {
    const element = RACE_ELEMENTS[race as ElementRace];
    return [
      ...(encounterId === LEVEL_UP_ENCOUNTER_ID ? levelUpChoiceIds : []),
      ...(element ? essenceIdsOfElement(element) : []),
    ];
  }
  return [...new Set([
    ...(rewardAmount > 0 ? encounterRewardCandidates(rewardType, records) : []),
    ...records.filter(isRolledEssence),
  ].map((solution) => solution.mSolutionID))];
}
