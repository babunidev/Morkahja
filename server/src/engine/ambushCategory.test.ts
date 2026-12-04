import assert from 'node:assert/strict';

import { sameSolutionCategory, solutionCategory } from '@shared/solutionCategory.js';
import { slotFaces } from '@shared/solutionSet.js';
import {
  choosableSpecializations,
  findSpecialization,
  heldSpecializationTypes,
  readAvatarSpecialization,
  solutionRollBonus,
} from '@shared/specialization.js';
import { createEncounterRollSnapshot, resolveEncounter } from './encounterResolver.js';
import type { EncounterData, SolutionDataMap } from './types.js';

// Babuni, 2026-12-04: Hunt (29/30) and Stealth (35/36) are one category, Ambush.
const record = (id: number, type: number, inventoryType: 1 | 2) => ({
  mSolutionID: id, mSolutionType: type, mSolutionName: `s${id}`, mSolutionIconName: `i${id}`,
  mSolutionInventoryType: inventoryType, mSolutionRewardType: 1, mSolutionText: '', mSolutionUses: 1,
});
const solutionMap = {
  '1': record(1, 29, 1), // hunting skill
  '2': record(2, 35, 1), // stealth skill
  '3': record(3, 30, 2), // hunting item
  '4': record(4, 36, 2), // stealth item
  '5': record(5, 9, 1), // combat skill
} as unknown as SolutionDataMap;

function encounter(secondaryTypeA: number): EncounterData {
  return {
    mEncounterID: 1, mEncounterTitle: 'Ambush test', mEncounterDifficulty: 1,
    mEncounterExpansion: 0, mEncounterFollow: 0, mEncounterImageName: 'test', mEncounterText: '',
    mEncounterType: 2, mEncounterRewardType: 1, mEncounterRewardAmount: 0,
    mEncounterSolutiuonA: 0, mEncounterSolutiuonTypeA: secondaryTypeA,
    mEncounterSolutiuonB: 0, mEncounterSolutiuonTypeB: 0, mEncounterSolutiuonC: 0,
    mEncounterSolutiuonTypeC: 0, mEncounterSolutiuonD: 0, mEncounterSolutiuonTypeD: 0,
  } satisfies EncounterData;
}
const rolls = createEncounterRollSnapshot({
  rollA: 11, rollB: 11, rollC: 11, rollD: 11,
  rollPrimaryA: 11, rollPrimaryB: 11, rollPrimaryC: 11, rollPrimaryD: 11,
  rollSecondaryA: 12, rollSecondaryB: 12, rollSecondaryC: 12, rollSecondaryD: 12,
  rollE: 5,
});
const resolveWith = (slotType: number, inventory: number[], specialization: number | null = null) =>
  resolveEncounter(encounter(slotType), inventory, solutionMap, rolls, { mode: 'slot', slot: 'A' }, [], [], specialization);

// The category itself.
assert.equal(solutionCategory(35), 29);
assert.equal(solutionCategory(36), 30);
assert.equal(solutionCategory(29), 29);
assert.equal(solutionCategory(9), 9);
assert.ok(sameSolutionCategory(29, 35) && sameSolutionCategory(36, 30));
assert.ok(!sameSolutionCategory(29, 30), 'skill and item stay apart');
assert.ok(!sameSolutionCategory(35, 9));

// A slot of either Ambush type takes a skill of the other, items alike.
for (const [slotType, inventory] of [[29, [2]], [35, [1]], [30, [4]], [36, [3]]] as const) {
  const result = resolveWith(slotType, [...inventory]);
  assert.deepEqual(result.usedInventorySolutions, [...inventory], `slot ${slotType} takes ${inventory}`);
}
// But not another category.
assert.deepEqual(resolveWith(29, [5]).usedInventorySolutions, [], 'a Combat skill does not fill an Ambush slot');

// The client's slot faces (shared) agree.
const requirements = {
  A: { primarySolutionId: 0, secondarySolutionType: 35 },
  B: { primarySolutionId: 0, secondarySolutionType: 0 },
  C: { primarySolutionId: 0, secondarySolutionType: 0 },
  D: { primarySolutionId: 0, secondarySolutionType: 0 },
};
const faces = slotFaces(requirements, [1], (id) => solutionMap[String(id)]?.mSolutionType, []);
assert.equal(faces.A?.solutionId, 1, 'a hunting skill shows in a stealth slot');

// One Ambush specialization for both.
assert.equal(findSpecialization(29)?.name, 'Ambush');
assert.equal(findSpecialization(35)?.name, 'Ambush', 'a stored Stealth reads as Ambush');
assert.equal(readAvatarSpecialization({ specialization: 35 }), 29);
assert.equal(solutionRollBonus(solutionMap['2'], 29), 1, 'a stealth skill counts for Ambush');
assert.equal(solutionRollBonus(solutionMap['1'], 29), 1);
assert.equal(resolveWith(29, [2], 29).selectedRoll, 13, 'the roll gets the +1');
const held = heldSpecializationTypes([{ solutionId: 2, uses: 1 }, { solutionId: 1, uses: 1 }], (id) => solutionMap[String(id)]);
assert.deepEqual(held, [29], 'both count as one held type');
assert.deepEqual(choosableSpecializations(held, null).map((entry) => entry.name), ['Ambush']);
