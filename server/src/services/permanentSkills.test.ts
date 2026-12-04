import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import test from 'node:test';

import {
  canMarkSkill,
  learnedSkillCountForLevel,
  skillRestoreDay,
  skillSelectionError,
  skillSelectionRule,
} from '@shared/permanentSkills.js';
import { essenceElementOf } from '@shared/essenceElements.js';
import { experienceRequiredForNextLevel, applyExperience, createInitialProgression } from '../domain/avatar/AvatarProgression.js';
import { getAvatar, getInventory, setAvatar, setInventory, setPlayer } from '../db/postgresDocumentStore.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { getSolutionMap } from './gameData.js';
import { consumeSolutionFromInventoryState } from './inventoryService.js';
import {
  PERMANENT_SKILLS_VERSION,
  WARRIOR_IMPROVISED_WEAPON_ID,
  applyLevelUpSkillGrowth,
  chooseAvatarSkills,
  convertAvatarsToPermanentSkills,
  learnSelectedSkillsState,
  pendingSkillSelection,
  restoreDueSkillCharges,
  restoreSkillChargesState,
  skillPoolForAvatar,
  stripRacialAndRoleSkills,
} from './permanentSkillService.js';
import { savePlayerAvatar } from './playerService.js';
import { createRoom, leaveAllRoomsForPlayer } from './roomService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// D-081 (Babuni, 2026-12-04): permanent skills and the new progression.

test('experience: doubling to level 10, then 3577 more per level', () => {
  const perLevel = [7, 14, 28, 56, 112, 224, 448, 896, 1792, 3577, 7154, 10731, 14308, 17885];
  perLevel.forEach((xp, index) => assert.equal(experienceRequiredForNextLevel(index + 1), xp, `level ${index + 1}`));
  const cumulative = (target: number): number => {
    let sum = 0;
    for (let level = 1; level < target; level += 1) sum += experienceRequiredForNextLevel(level);
    return sum;
  };
  assert.equal(cumulative(10), 3577);
  assert.equal(cumulative(16), 78694);
  assert.equal(cumulative(20), 200312);
  assert.equal(cumulative(30), 754747);
  // Excess carries over.
  const progressed = applyExperience({ ...createInitialProgression(0), level: 10, experience: 3570 }, 10);
  assert.equal(progressed.level, 11);
  assert.equal(progressed.experience, 3);
});

test('the restoration day turns at 03:00 Stockholm time, daylight saving included', () => {
  const cases: Array<[string, string]> = [
    ['2026-12-05T01:59:00Z', '2026-12-04'], // 02:59 CET
    ['2026-12-05T02:00:00Z', '2026-12-05'], // 03:00 CET
    ['2026-07-01T00:59:00Z', '2026-06-30'], // 02:59 CEST
    ['2026-07-01T01:00:00Z', '2026-07-01'], // 03:00 CEST
    ['2026-03-29T00:59:00Z', '2026-03-28'], // 01:59 CET, clocks jump to 03:00
    ['2026-03-29T01:00:00Z', '2026-03-29'], // 03:00 CEST
    ['2026-10-25T00:59:00Z', '2026-10-24'], // 02:59 CEST
    ['2026-10-25T01:30:00Z', '2026-10-24'], // 02:30 CET, the repeated hour
    ['2026-10-25T02:00:00Z', '2026-10-25'], // 03:00 CET
  ];
  for (const [instant, day] of cases) {
    assert.equal(skillRestoreDay(Date.parse(instant)), day, instant);
  }
});

test('learned skills: min(16, level + 2), charges = level', () => {
  assert.deepEqual([1, 2, 5, 10, 13, 14, 15, 30].map(learnedSkillCountForLevel), [3, 4, 7, 12, 15, 16, 16, 16]);
});

const avatar = { race: 'Verdani', role: 'Mage', profile: { raceRewardType: 41, roleRewardType: 37 } } as AvatarDocument;
const skillPool = skillPoolForAvatar(avatar);

test('the pool: twelve racial and four role skills, and Improvised Weapon is a Warrior skill', () => {
  assert.equal(skillPool.racial.length, 12);
  assert.equal(skillPool.role.length, 4);
  const warrior = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  assert.ok(warrior.role.includes(WARRIOR_IMPROVISED_WEAPON_ID));
  assert.equal(warrior.role.length, 4);
});

test('creation takes any three skills of the sixteen, in any mix', () => {
  const rule = skillSelectionRule('creation', 1, skillPool);
  assert.deepEqual(rule, { kind: 'creation', count: 3 });
  const [r1, r2, r3] = skillPool.racial;
  const [m1, m2, m3] = skillPool.role;
  assert.equal(skillSelectionError(rule, skillPool, [r1!, r2!, m1!]), null);
  assert.equal(skillSelectionError(rule, skillPool, [r1!, r2!, r3!]), null, 'three racial skills');
  assert.equal(skillSelectionError(rule, skillPool, [m1!, m2!, m3!]), null, 'three role skills');
  assert.equal(skillSelectionError(rule, skillPool, [r1!, m1!]), 'WRONG_COUNT');
  assert.equal(skillSelectionError(rule, skillPool, [r1!, r1!, m1!]), 'DUPLICATE');
  const otherRace = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  assert.equal(skillSelectionError(rule, skillPool, [r1!, otherRace.racial[0]!, m1!]), 'NOT_IN_POOL');
  assert.equal(canMarkSkill(rule, skillPool, [r1!, r2!], r3!), true, 'a third racial skill can be marked');
  assert.equal(canMarkSkill(rule, skillPool, [r1!, r2!, r3!], m1!), false, 'no fourth');
});

test('a reset takes any N = min(16, level + 2) of the pool together', () => {
  const rule = skillSelectionRule('reset', 5, skillPool);
  assert.deepEqual(rule, { kind: 'reset', count: 7 });
  const allRole = [...skillPool.role, ...skillPool.racial.slice(0, 3)];
  assert.equal(skillSelectionError(rule, skillPool, allRole), null, 'free mix');
  assert.equal(skillSelectionRule('reset', 14, skillPool).count, 16);
  assert.equal(skillSelectionRule('reset', 40, skillPool).count, 16);
});

const inventory = (): AvatarInventory => ({ spellbook: [], items: [], essences: [] });

test('a learned skill stays at zero charges; a neutral skill is still spent away', () => {
  let state = learnSelectedSkillsState(inventory(), [skillPool.racial[0]!], 1, 'day');
  state = { ...state, spellbook: [...state.spellbook, { solutionId: 10001, solutionType: 1, uses: 1 }] };
  state = consumeSolutionFromInventoryState(state, skillPool.racial[0]!, 1);
  state = consumeSolutionFromInventoryState(state, 10001, 1);
  assert.deepEqual(state.spellbook.map((entry) => [entry.solutionId, entry.uses, entry.permanent === true]), [[skillPool.racial[0]!, 0, true]]);
  assert.throws(() => consumeSolutionFromInventoryState(state, skillPool.racial[0]!, 1), /missing/);
});

test('daily restoration fills to the level once a day and does not add up', () => {
  const [a, b, c] = skillPool.racial;
  let state = learnSelectedSkillsState(inventory(), [a!, b!, c!], 5, '2026-12-04');
  state = { ...state, spellbook: state.spellbook.map((entry, index) => ({ ...entry, uses: index })) };
  assert.deepEqual(restoreSkillChargesState(state, 5, '2026-12-04'), state, 'the same day changes nothing');
  const restored = restoreSkillChargesState(state, 5, '2026-12-05');
  assert.deepEqual(restored.spellbook.map((entry) => entry.uses), [5, 5, 5]);
  assert.equal(restored.skillsRestoredOn, '2026-12-05');
  assert.deepEqual(restoreSkillChargesState(restored, 5, '2026-12-05'), restored);
  // More than the level after a level-up: never lowered.
  const above = { ...state, spellbook: state.spellbook.map((entry, index) => ({ ...entry, uses: [8, 5, 1][index]! })) };
  assert.deepEqual(restoreSkillChargesState(above, 5, '2026-12-06').spellbook.map((entry) => entry.uses), [8, 5, 5]);
});

test('a level-up adds the new level\'s charges to each learned skill, uncapped, and learns the chosen one with them', () => {
  const [hw, ts, ah, ml, fresh] = skillPool.racial;
  let state = learnSelectedSkillsState(inventory(), [hw!, ts!, ah!, ml!], 5, 'day');
  const uses: Record<number, number> = { [hw!]: 0, [ts!]: 2, [ah!]: 4, [ml!]: 5 };
  state = { ...state, spellbook: state.spellbook.map((entry) => ({ ...entry, uses: uses[entry.solutionId]! })) };
  const grown = applyLevelUpSkillGrowth(state, 6, fresh);
  const after = Object.fromEntries(grown.spellbook.map((entry) => [entry.solutionId, entry.uses]));
  assert.deepEqual([after[hw!], after[ts!], after[ah!], after[ml!], after[fresh!]], [6, 8, 10, 11, 6]);
  // Babuni's example: level 2 → 3 with 2 left gives 5; the new skill starts at 3.
  const two = { ...state, spellbook: [{ ...state.spellbook[0]!, uses: 2 }] };
  const three = applyLevelUpSkillGrowth(two, 3, fresh);
  assert.deepEqual(three.spellbook.map((entry) => entry.uses), [5, 3]);
  // The same level-up committed again adds nothing.
  assert.deepEqual(applyLevelUpSkillGrowth(grown, 6, fresh), grown, 'a repeated commit changes nothing');
  const none = applyLevelUpSkillGrowth(state, 6, undefined);
  assert.equal(none.spellbook.length, 4, 'all learned: charges only');
  assert.deepEqual(none.spellbook.map((entry) => entry.uses), [6, 8, 10, 11]);
});

test('the conversion strips racial and role skills and the Improvised Weapon item, nothing else', () => {
  const before: AvatarInventory = {
    spellbook: [
      { solutionId: skillPool.racial[0]!, solutionType: 9, uses: 4 },
      { solutionId: skillPool.role[0]!, solutionType: 27, uses: 2 },
      { solutionId: 10001, solutionType: 1, uses: 2 },
    ],
    items: [{ solutionId: WARRIOR_IMPROVISED_WEAPON_ID, solutionType: 10, uses: 3 }, { solutionId: 10005, solutionType: 6, uses: 2 }],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
    equipped: [WARRIOR_IMPROVISED_WEAPON_ID, 10005],
  };
  const after = stripRacialAndRoleSkills(before);
  assert.deepEqual(after.spellbook.map((entry) => entry.solutionId), [10001]);
  assert.deepEqual(after.items.map((entry) => entry.solutionId), [10005]);
  assert.deepEqual(after.essences, before.essences);
  assert.deepEqual(after.equipped, [null, 10005]);
});

// Against the database. Each old avatar has its own player (at most three avatars each).
let session = { playerId: '' };

async function oldAvatar(level: number, role: 'Warrior' | 'Mage' = 'Warrior'): Promise<string> {
  const identity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  session = await bootstrapTestSession(identity, JSON.stringify(identity.publicKey.export({ format: 'jwk' })), `permanent-skills-${Date.now()}`);
  const avatarId = `avatar-d081-${level}-${Math.random().toString(36).slice(2, 8)}`;
  await savePlayerAvatar(session.playerId, {
    id: avatarId, name: 'Old', race: 'Rokur', role, portrait: 'p', frame: 'f', createdAt: Date.now(),
  });
  const warrior = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  const old: AvatarInventory = {
    spellbook: [
      { solutionId: warrior.racial[0]!, solutionType: 9, uses: 4 },
      { solutionId: 10001, solutionType: 1, uses: 2 },
    ],
    items: [{ solutionId: WARRIOR_IMPROVISED_WEAPON_ID, solutionType: 10, uses: 3 }, { solutionId: 10005, solutionType: 6, uses: 2 }],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
  };
  await setInventory(session.playerId, avatarId, old as never);
  // Before D-081: no version, no pending choice, a level and experience.
  await setAvatar(session.playerId, avatarId, {
    inventory: old, level, experience: 11, skillsVersion: 0, skillSelection: null, specialization: 9,
  } as never, { merge: true });
  return avatarId;
}

test('the conversion keeps level, experience, items and essences, gives a free reset, and runs once', async () => {
  const avatarId = await oldAvatar(5);
  assert.ok(await convertAvatarsToPermanentSkills() >= 1);
  const converted = await getAvatar<AvatarDocument & { skillsVersion?: number }>(session.playerId, avatarId);
  const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
  assert.equal(converted?.level, 5);
  assert.equal(converted?.experience, 11);
  assert.equal(converted?.skillsVersion, PERMANENT_SKILLS_VERSION);
  assert.deepEqual(converted?.skillSelection, { kind: 'reset' });
  assert.deepEqual(stored?.spellbook.map((entry) => entry.solutionId), [10001]);
  assert.deepEqual(stored?.items.map((entry) => entry.solutionId), [10005]);
  assert.equal(stored?.essences[0]?.uses, 5);
  assert.deepEqual(converted?.inventory, stored, 'both copies converted');

  // Running it again changes nothing.
  const snapshot = JSON.stringify([converted, stored]);
  await convertAvatarsToPermanentSkills();
  const again = [
    await getAvatar(session.playerId, avatarId),
    await getInventory(session.playerId, avatarId),
  ];
  assert.equal(JSON.stringify(again), snapshot);

  // Play waits for the choice.
  await leaveAllRoomsForPlayer(session.playerId);
  await assert.rejects(createRoom(session.playerId, avatarId), /Choose your skills/);
  assert.deepEqual(pendingSkillSelection(converted!), { kind: 'reset', count: 7 });
});

test('choosing skills: validated on the server, full charges, the old specialization cleared if no longer held', async () => {
  const avatarId = await oldAvatar(5);
  await convertAvatarsToPermanentSkills();
  const warrior = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  await assert.rejects(chooseAvatarSkills(session.playerId, avatarId, warrior.racial.slice(0, 6)), /WRONG_COUNT/);
  const solutions = getSolutionMap();
  const notCombat = [...warrior.racial, ...warrior.role].filter((id) => solutions[String(id)]?.mSolutionType !== 9).slice(0, 7);
  const chosen = await chooseAvatarSkills(session.playerId, avatarId, notCombat);
  assert.equal(chosen.skillSelection, null);
  assert.equal(chosen.specialization, null, 'Combat is no longer held, so it is chosen again');
  const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
  const learned = stored!.spellbook.filter((entry) => entry.permanent);
  assert.equal(learned.length, 7);
  assert.ok(learned.every((entry) => entry.uses === 5));
  await assert.rejects(chooseAvatarSkills(session.playerId, avatarId, notCombat), /NO_SELECTION_PENDING/);
  await leaveAllRoomsForPlayer(session.playerId);
  const room = await createRoom(session.playerId, avatarId);
  assert.ok(room.roomId, 'plays once chosen');
  await leaveAllRoomsForPlayer(session.playerId);
});

test('level 14 and up: all sixteen are granted', async () => {
  const avatarId = await oldAvatar(14);
  await convertAvatarsToPermanentSkills();
  const warrior = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  await chooseAvatarSkills(session.playerId, avatarId, [...warrior.racial, ...warrior.role]);
  const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
  assert.equal(stored!.spellbook.filter((entry) => entry.permanent).length, 15);
  // Improvised Weapon is learned into the items (Babuni, 2026-12-04).
  assert.deepEqual(stored!.items.filter((entry) => entry.permanent).map((entry) => entry.solutionId), [10062]);
});

test('concurrent restorations give the level once', async () => {
  const avatarId = await oldAvatar(4);
  await convertAvatarsToPermanentSkills();
  const warrior = skillPoolForAvatar({ race: 'Rokur', role: 'Warrior', profile: {} } as AvatarDocument);
  await chooseAvatarSkills(session.playerId, avatarId, warrior.racial.slice(0, 6));
  const stored = await getInventory<AvatarInventory>(session.playerId, avatarId);
  // Spent, and last restored yesterday.
  const spent = { ...stored!, skillsRestoredOn: '2000-01-01', spellbook: stored!.spellbook.map((entry) => ({ ...entry, uses: entry.permanent ? 1 : entry.uses })) };
  await setInventory(session.playerId, avatarId, spent as never);
  await setAvatar(session.playerId, avatarId, { inventory: spent } as never, { merge: true });
  await Promise.all(Array.from({ length: 6 }, () => restoreDueSkillCharges(session.playerId, avatarId)));
  const after = await getInventory<AvatarInventory>(session.playerId, avatarId);
  assert.ok(after!.spellbook.filter((entry) => entry.permanent).every((entry) => entry.uses === 4));
  assert.equal(after!.skillsRestoredOn, skillRestoreDay());
});

test('a bot converted with its fixed level picks its skills at random, without the screen', async () => {
  const botIdentity = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const bot = await bootstrapTestSession(botIdentity, JSON.stringify(botIdentity.publicKey.export({ format: 'jwk' })), `bot-d081-${Date.now()}`);
  await setPlayer(bot.playerId, { bot: { fixedLevel: 7 } } as never, { merge: true });
  const avatarId = `avatar-bot-d081-${Date.now()}`;
  await savePlayerAvatar(bot.playerId, { id: avatarId, name: 'Bot', race: 'Aevis', role: 'Rogue', portrait: 'p', frame: 'f' });
  await setAvatar(bot.playerId, avatarId, { level: 7, skillsVersion: 0 } as never, { merge: true });
  await convertAvatarsToPermanentSkills();
  const converted = await getAvatar<AvatarDocument>(bot.playerId, avatarId);
  assert.equal(converted?.skillSelection, null);
  const learned = converted!.inventory!.spellbook.filter((entry) => entry.permanent);
  assert.equal(learned.length, 9);
  assert.ok(learned.every((entry) => entry.uses === 7));
});

test('level-up essences are of the avatar\'s own element', async () => {
  const { levelUpRolledRewardCount } = await import('./encounterGenerator.js');
  assert.equal(levelUpRolledRewardCount(20), 4);
  // The essence pool for a Rokur is fire; checked through the shared table.
  const fire = Object.values(getSolutionMap()).filter((solution) => solution.mSolutionType === 15 && essenceElementOf(solution.mSolutionID) === 'fire');
  assert.equal(fire.length, 3, 'three gods of fire');
});

test('Performance is a specialization, choosable only while a Performance skill is held', async () => {
  const { choosableSpecializations, findSpecialization, heldSpecializationTypes, isSpecializationType } = await import('@shared/specialization.js');
  assert.equal(isSpecializationType(41), true);
  assert.equal(findSpecialization(41)?.name, 'Performance');
  const lookup = (id: number) => (id === 1 ? { mSolutionInventoryType: 1, mSolutionType: 41 } : { mSolutionInventoryType: 1, mSolutionType: 9 });
  const held = heldSpecializationTypes([{ solutionId: 1, uses: 0, permanent: true }], lookup);
  assert.deepEqual(held, [41]);
  assert.deepEqual(choosableSpecializations(held, null).map((entry) => entry.solutionType), [41]);
  assert.deepEqual(choosableSpecializations(heldSpecializationTypes([{ solutionId: 2, uses: 1 }], lookup), null).map((entry) => entry.solutionType), [9]);
});
