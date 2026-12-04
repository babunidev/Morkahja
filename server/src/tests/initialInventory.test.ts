import { getSolutionMap } from '../services/gameData.js';
import { WARRIOR_IMPROVISED_WEAPON_ID } from '../services/permanentSkillService.js';
import {
  buildInitialAvatarSeedIds,
  createInitialAvatarInventory,
  randomSampleSolutionIds,
  type RandomIntFn,
} from '../services/inventoryService.js';
import type { AvatarProfile } from '../types/avatar.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

const alwaysFirstPick: RandomIntFn = () => 0;

function solutionPredicate(
  solutionId: number,
  predicate: (solution: ReturnType<typeof getSolutionMap>[string]) => boolean,
): boolean {
  const solution = getSolutionMap()[String(solutionId)];

  return Boolean(solution && predicate(solution));
}

function inventoryEntryCount(inventory: ReturnType<typeof createInitialAvatarInventory>): number {
  return inventory.spellbook.length + inventory.items.length + inventory.essences.length;
}

function assertInventoryShape(
  profile: AvatarProfile,
  inventory: ReturnType<typeof createInitialAvatarInventory>,
): void {
  // D-081: no skills at start (the player chooses them), five items, three essences.
  assertEqual(inventory.spellbook.length, 0, 'spellbook entry count');
  assertEqual(inventory.items.length, 5, 'item entry count');
  assertEqual(inventory.essences.length, 3, 'essence entry count');
  void profile;

  const itemIds = inventory.items.map((item) => item.solutionId);
  const essenceIds = inventory.essences.map((item) => item.solutionId);

  assert(new Set(itemIds).size === itemIds.length, 'items must not contain duplicate solution ids');
  assert(new Set(essenceIds).size === essenceIds.length, 'essences must not contain duplicate solution ids');

  for (const solutionId of itemIds) {
    assert(
      solutionPredicate(
        solutionId,
        (solution) =>
          solution.mSolutionRewardType === 2 &&
          solution.mSolutionInventoryType === 2,
      ),
      `unexpected item solution id ${solutionId}`,
    );
  }

  for (const solutionId of essenceIds) {
    assert(
      solutionPredicate(
        solutionId,
        (solution) =>
          solution.mSolutionType === 15 &&
          solution.mSolutionInventoryType === 3,
      ),
      `unexpected essence solution id ${solutionId}`,
    );
  }
}

function testRandomSampleWithoutReplacement(): void {
  const picks = randomSampleSolutionIds(
    (solution) =>
      solution.mSolutionRewardType === 2 &&
      solution.mSolutionInventoryType === 2,
    5,
    { randomInt: alwaysFirstPick },
  );

  assertEqual(picks.length, 5, 'item sample length');
  assert(
    new Set(picks).size === picks.length,
    'random item sample must not repeat ids',
  );

  const exhaustivePool = randomSampleSolutionIds(
    (solution) => solution.mSolutionID === 10062,
    1,
    { randomInt: alwaysFirstPick },
  );
  assertEqual(exhaustivePool.join(','), '10062', 'single-candidate pool');
}

function testDeterministicMageStarterPack(): void {
  const profile: AvatarProfile = {
    roleRewardType: 37,
    raceRewardType: 40,
  };
  const seedIds = buildInitialAvatarSeedIds(profile, { randomInt: alwaysFirstPick });
  const inventory = createInitialAvatarInventory(profile, { randomInt: alwaysFirstPick });

  assert(!seedIds.includes(WARRIOR_IMPROVISED_WEAPON_ID), 'mage starter must not include improvised weapon');
  assertInventoryShape(profile, inventory);
  assertEqual(
    inventoryEntryCount(inventory),
    8,
    'mage total seeded entries',
  );
  // D-068: three own-god essences with two charges each, six in all.
  assertEqual(inventory.essences.length, 3, 'three starting essences');
  assert(inventory.essences.every((item) => item.uses === 2), 'each starting essence has two charges');
}

function testWarriorNoLongerGetsImprovisedWeaponItem(): void {
  const profile: AvatarProfile = {
    roleRewardType: 38,
    raceRewardType: 40,
  };
  const seedIds = buildInitialAvatarSeedIds(profile, { randomInt: alwaysFirstPick });
  const inventory = createInitialAvatarInventory(profile, { randomInt: alwaysFirstPick });

  // D-081: the Warrior chooses Improvised Weapon like a skill instead of
  // getting it at random; the data keeps it a Combat item (Babuni, 2026-12-04).
  assert(!seedIds.includes(WARRIOR_IMPROVISED_WEAPON_ID), 'warrior seed no longer includes improvised weapon');
  const weapon = getSolutionMap()[String(WARRIOR_IMPROVISED_WEAPON_ID)];
  assertEqual(weapon?.mSolutionInventoryType, 2, 'improvised weapon is an item');
  assertEqual(weapon?.mSolutionType, 10, 'improvised weapon is a Combat item');
  assertInventoryShape(profile, inventory);
  assertEqual(inventoryEntryCount(inventory), 8, 'warrior total seeded entries');
}

function testLiveRandomizationVaries(): void {
  const profile: AvatarProfile = {
    roleRewardType: 37,
    raceRewardType: 40,
  };
  const samples = new Set(
    Array.from({ length: 12 }, () => buildInitialAvatarSeedIds(profile).join(',')),
  );

  assert(samples.size > 1, 'live random starter packs should not all be identical');
}

async function main(): Promise<void> {
  getSolutionMap();
  testRandomSampleWithoutReplacement();
  testDeterministicMageStarterPack();
  testWarriorNoLongerGetsImprovisedWeaponItem();
  testLiveRandomizationVaries();
  console.log('initialInventory.test.ts: all checks passed');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
