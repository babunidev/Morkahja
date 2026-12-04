import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import test from 'node:test';

import { isPermanentSkillRecord, skillCategoryName, skillFamilyOf } from '@shared/permanentSkills.js';
import { createEncounterRollSnapshot, resolveEncounter } from '../engine/encounterResolver.js';
import type { EncounterData } from '../engine/types.js';
import { getAvatar, getInventory, setAvatar, setInventory } from '../db/postgresDocumentStore.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { getSolutionMap } from './gameData.js';
import { applyFailurePenaltyToInventoryState, consumeSolutionFromInventoryState } from './inventoryService.js';
import {
  WARRIOR_IMPROVISED_WEAPON_ID as WEAPON,
  applyLevelUpSkillGrowth,
  learnSelectedSkillsState,
  learnedSkillIds,
  movePermanentItemsForAllAvatars,
  movePermanentItemsToItemsState,
  restoreSkillChargesState,
  skillPoolForAvatar,
  stripRacialAndRoleSkills,
} from './permanentSkillService.js';
import { savePlayerAvatar } from './playerService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Babuni, 2026-12-04: Improvised Weapon is chosen as a Warrior role skill and used as an item.
const empty = (): AvatarInventory => ({ spellbook: [], items: [], essences: [] });

test('the data is the item it was before D-081', () => {
  const record = getSolutionMap()[String(WEAPON)]!;
  assert.deepEqual(
    [record.mSolutionInventoryType, record.mSolutionType, record.mSolutionRewardType, record.mSolutionUses],
    [2, 10, 38, 4],
  );
  assert.ok(isPermanentSkillRecord(record), 'still a learnable Warrior role solution');
  assert.equal(skillFamilyOf(10), 'Combat');
  assert.equal(skillCategoryName(10), 'Combat item');
  const pool = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  assert.ok(pool.role.includes(WEAPON) && pool.role.length === 4);
});

test('it fills a Combat item slot, not a Combat skill slot', () => {
  const encounter = (slotType: number): EncounterData => ({
    mEncounterID: 1, mEncounterTitle: 'Weapon test', mEncounterDifficulty: 1,
    mEncounterExpansion: 0, mEncounterFollow: 0, mEncounterImageName: 'test', mEncounterText: '',
    mEncounterType: 2, mEncounterRewardType: 1, mEncounterRewardAmount: 0,
    mEncounterSolutiuonA: 0, mEncounterSolutiuonTypeA: slotType,
    mEncounterSolutiuonB: 0, mEncounterSolutiuonTypeB: 0, mEncounterSolutiuonC: 0,
    mEncounterSolutiuonTypeC: 0, mEncounterSolutiuonD: 0, mEncounterSolutiuonTypeD: 0,
  }) as EncounterData;
  const rolls = createEncounterRollSnapshot({
    rollA: 12, rollB: 12, rollC: 12, rollD: 12,
    rollPrimaryA: 12, rollPrimaryB: 12, rollPrimaryC: 12, rollPrimaryD: 12,
    rollSecondaryA: 12, rollSecondaryB: 12, rollSecondaryC: 12, rollSecondaryD: 12,
    rollE: 5,
  });
  const run = (slotType: number) => resolveEncounter(encounter(slotType), [WEAPON], getSolutionMap(), rolls, { mode: 'slot', slot: 'A' });
  assert.deepEqual(run(10).usedInventorySolutions, [WEAPON], 'Combat item slot');
  assert.deepEqual(run(9).usedInventorySolutions, [], 'not a Combat skill slot');
});

test('learned into the items, with the permanent rules', () => {
  // Chosen at level 3: in the items, 3 charges, nothing in the skillbook.
  let inventory = learnSelectedSkillsState(empty(), [WEAPON], 3);
  assert.deepEqual(inventory.items.map((entry) => [entry.solutionId, entry.uses, entry.permanent, entry.solutionType]), [[WEAPON, 3, true, 10]]);
  assert.equal(inventory.spellbook.length, 0);
  assert.deepEqual(learnedSkillIds(inventory), [WEAPON]);

  // Spent to 0: it stays.
  for (let charge = 0; charge < 3; charge += 1) {
    inventory = consumeSolutionFromInventoryState(inventory, WEAPON);
  }
  assert.deepEqual(inventory.items.map((entry) => entry.uses), [0]);

  // 03:00 fills it to the level; a level-up adds the new level's charges.
  inventory = restoreSkillChargesState(inventory, 3, '2026-12-05');
  assert.equal(inventory.items[0]!.uses, 3);
  inventory = applyLevelUpSkillGrowth(inventory, 4, undefined);
  assert.equal(inventory.items[0]!.uses, 7);

  // Chosen at a level-up: it lands in the items too.
  const grown = applyLevelUpSkillGrowth(empty(), 5, WEAPON);
  assert.deepEqual(grown.items.map((entry) => [entry.solutionId, entry.uses, entry.permanent]), [[WEAPON, 5, true]]);
});

test('never lost to item losses (Misery, 7–8)', () => {
  const inventory = learnSelectedSkillsState(empty(), [WEAPON], 4);
  const misery = applyFailurePenaltyToInventoryState(inventory, 'Misery', 3, { randomInt: (min) => min });
  assert.equal(misery.inventory.items.find((entry) => entry.solutionId === WEAPON)?.uses, 4);
  const hardship = applyFailurePenaltyToInventoryState(inventory, 'Hardship', 3, { randomInt: (min) => min, selectedRoll: 7 });
  assert.equal(hardship.inventory.items.find((entry) => entry.solutionId === WEAPON)?.uses, 4);
  assert.ok(!hardship.lostSolutionIds.includes(WEAPON));
});

test('conversion: the old random item goes, a learned one moves from the skillbook to the items once', () => {
  const before = { ...empty(), items: [{ solutionId: WEAPON, solutionType: 10, uses: 2 }] };
  assert.deepEqual(stripRacialAndRoleSkills(before).items, []);
  const kept = { ...empty(), items: [{ solutionId: WEAPON, solutionType: 10, uses: 2, permanent: true }] };
  assert.equal(stripRacialAndRoleSkills(kept).items.length, 1);

  const misplaced: AvatarInventory = { ...empty(), spellbook: [{ solutionId: WEAPON, solutionType: 9, uses: 6, permanent: true }] };
  const moved = movePermanentItemsToItemsState(misplaced);
  assert.deepEqual(moved.spellbook, []);
  assert.deepEqual(moved.items.map((entry) => [entry.solutionId, entry.uses, entry.permanent, entry.solutionType]), [[WEAPON, 6, true, 10]]);
  assert.equal(movePermanentItemsToItemsState(moved), moved, 'idempotent');
});

test('start-up move on a stored avatar, run twice', async () => {
  const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const session = await bootstrapTestSession(identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `weapon-${Date.now()}`);
  const avatarId = `avatar-weapon-${Math.random().toString(36).slice(2, 8)}`;
  await savePlayerAvatar(session.playerId, { id: avatarId, name: 'Weapon', race: 'Rokur', role: 'Warrior', portrait: 'p', frame: 'f' });
  const misplaced: AvatarInventory = { ...empty(), spellbook: [{ solutionId: WEAPON, solutionType: 9, uses: 5, permanent: true }] };
  await setInventory(session.playerId, avatarId, misplaced as never);
  await setAvatar(session.playerId, avatarId, { inventory: misplaced } as never, { merge: true });

  assert.ok(await movePermanentItemsForAllAvatars() >= 1);
  const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
  assert.deepEqual(stored!.items.map((entry) => [entry.solutionId, entry.uses, entry.permanent]), [[WEAPON, 5, true]]);
  assert.ok(!stored!.spellbook.some((entry) => entry.solutionId === WEAPON));
  const avatar = await getAvatar<AvatarDocument>(session.playerId, avatarId);
  assert.ok(avatar!.inventory!.items.some((entry) => entry.solutionId === WEAPON && entry.permanent));

  await movePermanentItemsForAllAvatars();
  assert.deepEqual(await getInventory(session.playerId, avatarId), stored, 'a second run changes nothing');
});
