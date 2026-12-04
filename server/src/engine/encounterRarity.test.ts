import assert from 'node:assert/strict';
import test from 'node:test';

import { solutionSetSize } from '@shared/solutionSet.js';
import {
  NORMAL_APPEARANCE,
  appearanceOfSnapshot,
  encounterForAppearance,
  rollEncounterAppearance,
} from './encounterRarity.js';
import { generateEncounterRollSnapshot } from './encounterRollGenerator.js';
import { resolveEncounter, type SelectedEncounterAction } from './encounterResolver.js';
import { scaledUses } from '../services/inventoryService.js';
import {
  buildEncounterSnapshot,
  buildSlotEncounterSnapshots,
} from '../services/encounterGenerator.js';
import { getEncounterById, getEncounters, getSolutionMap } from '../services/gameData.js';
import type { EncounterData } from './types.js';

// D-078 (Babuni, 2026-12-04): one appearance in twenty is rare, one difficulty
// higher with one more reward; difficulty N needs N actions, without a cap.

const prepared = { encounterId: 20001, followMode: 'random' as const };

function encounter(id: number): EncounterData {
  const found = getEncounterById(id);
  assert.ok(found, `encounter ${id}`);
  return found;
}

test('one result in twenty makes an appearance rare, and the roll is its own die', () => {
  const rare = Array.from({ length: 20 }, (_, index) => rollEncounterAppearance(20001, () => index + 1).rare);
  assert.equal(rare.filter(Boolean).length, 1);
  assert.equal(rare[19], true, 'a 20 is rare');
  let asked: [number, number] | null = null;
  rollEncounterAppearance(20001, (min, max) => {
    asked = [min, max];
    return 1;
  });
  assert.deepEqual(asked, [1, 20]);
});

test('Atranor and Level Up never roll rare', () => {
  for (const id of [1, 2]) {
    assert.equal(rollEncounterAppearance(id, () => 20).rare, false);
    const snapshot = buildEncounterSnapshot('p', 'a', encounter(id), prepared, undefined, { rare: true });
    assert.equal(snapshot.rare, false);
    assert.equal(snapshot.encounterDifficulty, encounter(id).mEncounterDifficulty);
  }
});

for (const id of [20001, 19001, 19444, 19668, 19671]) {
  test(`encounter ${id}: normal keeps its authored difficulty, rare adds one difficulty and one reward`, () => {
    const authored = encounter(id);
    const before = JSON.stringify(authored);

    const normal = buildEncounterSnapshot('p', 'a', authored, prepared, undefined, NORMAL_APPEARANCE);
    assert.equal(normal.encounterDifficulty, authored.mEncounterDifficulty);
    assert.equal(normal.encounterRewardAmount, authored.mEncounterRewardAmount);
    assert.equal(normal.rare, false);
    assert.equal(normal.authoredDifficulty, authored.mEncounterDifficulty);

    const rare = buildEncounterSnapshot('p', 'a', authored, prepared, undefined, { rare: true });
    assert.equal(rare.encounterDifficulty, authored.mEncounterDifficulty + 1);
    assert.equal(rare.encounterRewardAmount, authored.mEncounterRewardAmount + 1);
    assert.equal(rare.rewardIds.length, authored.mEncounterRewardAmount + 1);
    assert.equal(rare.rare, true);
    assert.equal(rare.authoredDifficulty, authored.mEncounterDifficulty);
    assert.ok((rare.diceFillRolls?.length ?? 0) >= rare.encounterDifficulty - 1, 'a die for every gap');
    assert.ok(rare.extraRolls!.primary.A.length >= rare.encounterDifficulty - 1, 'a roll for every copy');

    assert.equal(JSON.stringify(authored), before, 'the catalog record is never changed');
  });
}

test('the sanctuaries stay authored at difficulty 2 and no authored difficulty changed', () => {
  assert.equal(encounter(19001).mEncounterDifficulty, 2);
  assert.equal(encounter(19444).mEncounterDifficulty, 2);
  const highest = Object.values(getEncounters()).filter((entry) => entry.mEncounterDifficulty > 3)
    .map((entry) => [entry.mEncounterID, entry.mEncounterDifficulty]);
  assert.deepEqual(highest, [[19668, 4], [19669, 5], [19670, 6], [19671, 7]]);
});

test('every slot of a room shares the one roll of the appearance', () => {
  const authored = encounter(20001);
  const slots = buildSlotEncounterSnapshots(authored, prepared, 'room', 'p', 'a', undefined, [], () => undefined, { rare: true });
  assert.equal(slots.length, 3);
  for (const slot of slots) {
    assert.equal(slot.rare, true);
    assert.equal(slot.encounterDifficulty, authored.mEncounterDifficulty + 1);
    assert.equal(slot.rewardIds.length, authored.mEncounterRewardAmount + 1);
  }
  const normal = buildSlotEncounterSnapshots(authored, prepared, 'room', 'p', 'a', undefined, [], () => undefined, NORMAL_APPEARANCE);
  assert.ok(normal.every((slot) => slot.rare === false && slot.encounterDifficulty === authored.mEncounterDifficulty));
});

test('a stored appearance is kept; snapshots from before D-078 count as normal', () => {
  assert.equal(appearanceOfSnapshot({ rare: true }).rare, true);
  assert.equal(appearanceOfSnapshot({}).rare, false);
  assert.equal(appearanceOfSnapshot({ rare: false }).rare, false);
});

test('difficulty N needs N actions, without a cap', () => {
  for (const difficulty of [1, 2, 4, 5, 7, 8, 20]) {
    assert.equal(solutionSetSize(difficulty), difficulty);
  }
});

test('failure losses follow the effective difficulty; a normal one is unchanged', () => {
  assert.equal(scaledUses(1, 2), 2);
  assert.equal(scaledUses(1, encounterForAppearance(encounter(19001), { rare: true }).mEncounterDifficulty), 3);
  assert.equal(scaledUses(1, encounterForAppearance(encounter(19001), NORMAL_APPEARANCE).mEncounterDifficulty), 2);
});

// Long sets on the Keldor D7 (slot B takes type 40, C type 39), raised and stretched.
function itemsOfType(type: number): number[] {
  return Object.values(getSolutionMap())
    .filter((solution) => solution.mSolutionType === type)
    .map((solution) => solution.mSolutionID)
    .sort((left, right) => left - right);
}

for (const difficulty of [7, 8, 20]) {
  const played: EncounterData = { ...encounter(19671), mEncounterDifficulty: difficulty };
  const rolls = generateEncounterRollSnapshot(difficulty);
  const typeB = itemsOfType(40);
  const typeC = itemsOfType(39);
  assert.ok(typeB.length >= 2 && typeC.length >= 1, 'fixture items exist');

  test(`D${difficulty}: all dice uses one die per action`, () => {
    const resolution = resolveEncounter(played, [], getSolutionMap(), rolls, { mode: 'dice' }, []);
    assert.equal(resolution.diceFillRolls?.length, difficulty);
    assert.equal(resolution.failurePenalty, difficulty);
  });

  test(`D${difficulty}: a full set of refilled slots and further charges`, () => {
    // Two different type-40 items with several charges each: B refills from the second.
    const half = Math.ceil(difficulty / 2);
    const inventory = [
      ...Array.from({ length: half }, () => typeB[0]!),
      ...Array.from({ length: difficulty }, () => typeB[1]!),
    ];
    const picks = Array.from({ length: difficulty }, () => 'B' as const);
    const action: SelectedEncounterAction = { mode: 'slot', slot: 'B', picks, diceFill: false };
    const resolution = resolveEncounter(played, inventory, getSolutionMap(), rolls, action, []);
    assert.equal(resolution.usedInventorySolutions.length, difficulty);
    assert.deepEqual(new Set(resolution.usedInventorySolutions), new Set([typeB[0], typeB[1]]));
  });

  test(`D${difficulty}: mixed slots finished by the dice`, () => {
    const inventory = [typeB[0]!, typeB[0]!, typeC[0]!];
    const picks: ('B' | 'C')[] = ['B', 'C', 'B'];
    const action: SelectedEncounterAction = { mode: 'slot', slot: 'B', picks, diceFill: true };
    const resolution = resolveEncounter(played, inventory, getSolutionMap(), rolls, action, []);
    assert.equal(resolution.usedInventorySolutions.length, 3);
    assert.equal(resolution.diceFillRolls?.length, difficulty - 3);
  });

  test(`D${difficulty}: a set longer than the difficulty is refused`, () => {
    const inventory = Array.from({ length: difficulty + 1 }, () => typeB[1]!);
    const picks = Array.from({ length: difficulty + 1 }, () => 'B' as const);
    const action: SelectedEncounterAction = { mode: 'slot', slot: 'B', picks, diceFill: false };
    const resolution = resolveEncounter(played, inventory, getSolutionMap(), rolls, action, []);
    assert.equal(resolution.usedInventorySolutions.length, 0);
  });
}
