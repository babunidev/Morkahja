import assert from 'node:assert/strict';
import test from 'node:test';

import { essenceRewardCount, failureLossKind, TOP_ROLL_TOTAL } from '@shared/diceInterpreter.js';
import type { EncounterResolution } from '../engine/encounterResolver.js';
import type { AvatarInventory } from '../types/avatar.js';
import type { EncounterSnapshot } from '../types/encounter.js';
import { essenceRewardsForTest } from './encounterGenerator.js';
import { applyEncounterInventoryChanges, applyFailurePenaltyToInventoryState } from './inventoryService.js';

// D-079 (Babuni, 2026-12-04): essences from 16 up, two from 20, three on 27;
// 7–8 lose items instead of essences.

const CHART = 10007;
const KEY = 10012;
const ESSENCE = 10010;
const OTHER_ESSENCE = 10011;

function inventory(items: Array<[number, number]>, equipped: (number | null)[] = [null, null]): AvatarInventory {
  return {
    spellbook: [],
    items: items.map(([solutionId, uses]) => ({ solutionId, solutionType: 6, uses })),
    essences: [{ solutionId: ESSENCE, solutionType: 15, uses: 6 }],
    equipped,
  };
}

function uses(inv: AvatarInventory, solutionId: number): number {
  return [...inv.items, ...inv.essences].filter((item) => item.solutionId === solutionId)
    .reduce((sum, item) => sum + item.uses, 0);
}

test('essences per successful total', () => {
  const expected: Array<[number, number]> = [
    [13, 0], [15, 0], [16, 1], [18, 1], [19, 1], [20, 2], [24, 2], [25, 2], [26, 3], [27, 3],
  ];
  for (const [total, count] of expected) {
    assert.equal(essenceRewardCount(total), count, `total ${total}`);
  }
  // Three on the highest reachable total, tied to the constant (26 today).
  assert.equal(TOP_ROLL_TOTAL, 26);
  assert.equal(essenceRewardCount(TOP_ROLL_TOTAL - 1), 2);
  assert.equal(essenceRewardCount(TOP_ROLL_TOTAL), 3);
});

test('what a failure takes', () => {
  assert.equal(failureLossKind(1), 'items-and-essences');
  assert.equal(failureLossKind(2), 'items-and-essences');
  for (const total of [3, 4, 5, 6]) assert.equal(failureLossKind(total), 'essences');
  assert.equal(failureLossKind(7), 'items');
  assert.equal(failureLossKind(8), 'items');
  for (const total of [9, 10, 11, 12]) assert.equal(failureLossKind(total), 'none');
});

function resolution(selectedRoll: number, success = selectedRoll >= 13): EncounterResolution {
  return {
    encounterId: 20001,
    success,
    selectedRoll,
    slotResults: { A: false, B: false, C: false, D: false },
    usedInventorySolutions: [],
    failurePenalty: 1,
    rewards: [KEY],
    message: '',
  };
}

const snapshot = { encounterId: 20001, prosperityRewardId: ESSENCE } as EncounterSnapshot;

test('the essences are added to the rewards: the snapshot one first, then random ones', () => {
  const next = (): number => OTHER_ESSENCE;
  assert.deepEqual(essenceRewardsForTest(snapshot, resolution(15), next).rewards, [KEY]);
  assert.deepEqual(essenceRewardsForTest(snapshot, resolution(16), next).rewards, [KEY, ESSENCE]);
  assert.deepEqual(essenceRewardsForTest(snapshot, resolution(20), next).rewards, [KEY, ESSENCE, OTHER_ESSENCE]);
  assert.deepEqual(essenceRewardsForTest(snapshot, resolution(26), next).rewards, [KEY, ESSENCE, OTHER_ESSENCE, OTHER_ESSENCE]);
  const same = (): number => ESSENCE;
  assert.deepEqual(essenceRewardsForTest(snapshot, resolution(22), same).rewards, [KEY, ESSENCE, ESSENCE], 'two of the same');
  assert.deepEqual(essenceRewardsForTest({ ...snapshot, encounterId: 2 } as EncounterSnapshot, resolution(20), next).rewards, [KEY]);
  assert.deepEqual(essenceRewardsForTest({ ...snapshot, encounterId: 1 } as EncounterSnapshot, resolution(20), next).rewards, [KEY]);
});

test('two essences of the same kind both land in the inventory', () => {
  const result = applyEncounterInventoryChanges(inventory([]), [], [ESSENCE, ESSENCE], true, 'Prosperity', 1, 0);
  assert.equal(uses(result.inventory, ESSENCE), 6 + 2);
});

test('7–8 lose items, scaled by difficulty, and keep equipped items and essences', () => {
  for (const total of [7, 8]) {
    const result = applyFailurePenaltyToInventoryState(
      inventory([[CHART, 3], [KEY, 3]], [CHART, null]), 'Hardship', 2, { randomInt: () => 0, selectedRoll: total },
    );
    assert.equal(uses(result.inventory, ESSENCE), 6, 'no essence lost');
    assert.equal(uses(result.inventory, CHART), 3, 'the equipped chart is protected');
    assert.equal(uses(result.inventory, KEY), 1, 'two key charges at difficulty 2');
  }
});

test('3–6 still lose essences, and 9–12 nothing', () => {
  const hardship = applyFailurePenaltyToInventoryState(
    inventory([[KEY, 3]]), 'Hardship', 2, { randomInt: () => 0, selectedRoll: 5 },
  );
  assert.equal(uses(hardship.inventory, ESSENCE), 4);
  assert.equal(uses(hardship.inventory, KEY), 3);
  const fate = applyEncounterInventoryChanges(inventory([[KEY, 3]]), [], [], false, 'Disengage', 2, 0, { selectedRoll: 10 });
  assert.equal(uses(fate.inventory, ESSENCE), 6);
  assert.equal(uses(fate.inventory, KEY), 3);
});

test('the total reaches the penalty through the encounter path', () => {
  const result = applyEncounterInventoryChanges(
    inventory([[KEY, 3]]), [], [], false, 'Hardship', 1, 0, { randomInt: () => 0, selectedRoll: 8 },
  );
  assert.deepEqual(result.lostInventorySolutions, [KEY]);
  assert.equal(uses(result.inventory, ESSENCE), 6);
});
