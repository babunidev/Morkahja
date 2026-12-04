import assert from 'node:assert/strict';

import { levelUpChoiceIdsForAvatar, levelUpChoicesStale, levelUpRolledRewardCount, withPrecomputedSnapshotRewards } from './encounterGenerator.js';
import { LEVEL_UP_ENCOUNTER_NUMERIC_ID } from '../domain/rooms/RoomSystemEvent.js';
import type { EncounterSnapshot } from '../types/encounter.js';
import { getSolutionMap } from './gameData.js';
import type { AvatarDocument } from '../types/avatar.js';

// D-081: the roll gives one own-element essence per 5 on the d20, at most four.
const expected: Record<number, number> = {
  1: 0, 4: 0, 5: 1, 9: 1, 10: 2, 14: 2, 15: 3, 19: 3, 20: 4, 27: 4, [-2]: 0,
};
for (const [roll, count] of Object.entries(expected)) {
  assert.equal(levelUpRolledRewardCount(Number(roll)), count, `roll ${roll}`);
}

// D-081: a level-up offers every racial and role skill not learned yet.
const solutions = getSolutionMap();
const fresh = { race: 'Rokur', role: 'Warrior', profile: {} } as unknown as AvatarDocument;
const all = levelUpChoiceIdsForAvatar(fresh);
assert.equal(all.length, 16, 'twelve racial and four role skills');
assert.equal(new Set(all).size, 16);
for (const id of all) {
  const type = solutions[String(id)]?.mSolutionRewardType;
  assert.ok(type === 38 || type === 40, `choice ${id} is a Rokur or Warrior skill (type ${type})`);
  // A skill, or the Warrior's Improvised Weapon: chosen as a skill, kept as an item (Babuni, 2026-12-04).
  assert.equal(solutions[String(id)]?.mSolutionInventoryType, id === 10062 ? 2 : 1, 'a skill, or the permanent item');
}
assert.ok(all.includes(10062), 'Improvised Weapon is one of the Warrior\'s four to choose');

const learned = all.slice(0, 5);
const partly = {
  ...fresh,
  inventory: {
    spellbook: learned.map((solutionId) => ({ solutionId, solutionType: 9, uses: 0, permanent: true })),
    items: [],
    essences: [],
  },
} as unknown as AvatarDocument;
const offered = levelUpChoiceIdsForAvatar(partly);
assert.equal(offered.length, 11);
assert.ok(learned.every((id) => !offered.includes(id)), 'learned skills, even at zero charges, are not offered');

const complete = {
  ...fresh,
  inventory: { spellbook: all.map((solutionId) => ({ solutionId, solutionType: 9, uses: 3, permanent: true })), items: [], essences: [] },
} as unknown as AvatarDocument;
assert.deepEqual(levelUpChoiceIdsForAvatar(complete), [], 'all sixteen learned: no choice');
assert.deepEqual(levelUpChoiceIdsForAvatar(undefined), []);

console.log('levelUpChoice.test.ts passed');

// D-081: a stored level-up whose choices no longer fit is drawn again; one that fits stays.
assert.equal(levelUpChoicesStale(undefined, fresh), false, 'nothing stored yet');
assert.equal(levelUpChoicesStale(all.slice(0, 5), fresh), false, 'still open: kept as drawn');
assert.equal(levelUpChoicesStale([], fresh), true, 'empty while skills remain');
assert.equal(levelUpChoicesStale([10001], fresh), true, 'an old choice outside the pool');
const learnedOne = {
  ...fresh,
  inventory: { spellbook: [{ solutionId: all[0]!, solutionType: 9, uses: 1, permanent: true }], items: [], essences: [] },
} as unknown as AvatarDocument;
assert.equal(levelUpChoicesStale(all.slice(0, 3), learnedOne), true, 'a learned skill offered again');
const stale = { encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID, levelUpChoiceIds: [], rewardIds: [10001], prosperityRewardId: null } as unknown as EncounterSnapshot;
const redrawn = withPrecomputedSnapshotRewards(stale, learnedOne);
assert.equal(redrawn.levelUpChoiceIds?.length, 15, 'drawn again from the open skills');
assert.ok(!redrawn.levelUpChoiceIds?.includes(all[0]!));
