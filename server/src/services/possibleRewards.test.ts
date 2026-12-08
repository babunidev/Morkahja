import assert from 'node:assert/strict';
import { test } from 'node:test';
import { essenceIdsOfElement } from '@shared/essenceElements.js';
import { possibleRewardIds } from '@shared/possibleRewards.js';
import { randomRewardsForEncounter } from './encounterGenerator.js';
import { getEncounterById, getSolutionMap } from './gameData.js';

function pool(encounterId: number, levelUpChoiceIds: number[] = []): number[] {
  const encounter = getEncounterById(encounterId)!;
  return possibleRewardIds({
    encounterId,
    rewardType: encounter.mEncounterRewardType,
    rewardAmount: encounter.mEncounterRewardAmount,
    race: 'Rokur',
    levelUpChoiceIds,
    solutions: Object.values(getSolutionMap()),
  });
}

test('a level-up offers its skills and the own element; Atranor only the own element', () => {
  assert.deepEqual(pool(2, [10062]), [10062, ...essenceIdsOfElement('fire')]);
  assert.deepEqual(pool(1, [10062]), essenceIdsOfElement('fire'));
});

test('every drawn reward is in the pool of its encounter, and nothing of another kind', () => {
  // Magic Source gives neutral skills, Lovely Meadows items, Rare Treasurechest rare rewards.
  for (const [encounterId, rewardType] of [[20011, 1], [20001, 2], [20032, 3]] as const) {
    const possible = new Set(pool(encounterId));
    for (let run = 0; run < 100; run += 1) {
      randomRewardsForEncounter(getEncounterById(encounterId)!).forEach((id) => assert.ok(possible.has(id)));
    }
    for (const id of possible) {
      const solution = getSolutionMap()[String(id)]!;
      assert.ok(solution.mSolutionRewardType === rewardType || solution.mSolutionType === 15);
    }
  }
});
