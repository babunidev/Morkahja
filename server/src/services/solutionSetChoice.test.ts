import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import { ensureAvatar } from './encounterGenerator.js';
import { flattenInventorySolutionIds, loadInventory, persistInventory } from './inventoryService.js';
import { savePlayerAvatar } from './playerService.js';
import { saveEncounterRoom } from './roomPersistence.js';
import {
  createRoom,
  leaveAllRoomsForPlayer,
  parseClientSolutionSet,
  RoomError,
  submitChoice,
  submitContinue,
  submitSetDice,
  submitSetPick,
} from './roomService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Solution sets (D-019) through the room choice path: one skill and the dice
// for the missing solution in an encounter that needs two.
function setEncounterRoom(room: EncounterRoom): EncounterRoom {
  const fixture = {
    encounterDifficulty: 3 as const,
    primarySolutionA: 10001,
    secondarySolutionTypeA: 0,
    primarySolutionB: 0,
    secondarySolutionTypeB: 6,
    rollPrimaryA: 12,
    rollSecondaryB: 10,
    rollE: 11,
    extraRolls: undefined,
    actionReadyAt: Date.now() - 1,
  };
  return {
    ...room,
    activeEncounterSnapshot: { ...room.activeEncounterSnapshot, ...fixture },
    slotEncounterSnapshots: room.slotEncounterSnapshots.map((snapshot) => ({
      ...snapshot,
      ...fixture,
    })) as EncounterRoom['slotEncounterSnapshots'],
    updatedAt: Date.now(),
  };
}

const identityKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const identityPublicJwk = JSON.stringify(identityKeyPair.publicKey.export({ format: 'jwk' }));
const session = await bootstrapTestSession(identityKeyPair, identityPublicJwk, `solution-set-${Date.now()}`);
const avatarId = `avatar-solution-set-${Date.now()}`;

await savePlayerAvatar(session.playerId, {
  id: avatarId,
  name: 'Solution Set',
  race: 'Rokur',
  role: 'Warrior',
  portrait: 'm_portrait_rokur_warrior',
  frame: 'm_frame_01',
  createdAt: Date.now(),
});
await ensureAvatar(session.playerId, avatarId, {
  id: avatarId,
  name: 'Solution Set',
  profile: { raceRewardType: 40, roleRewardType: 37 },
} as never);
await persistInventory(session.playerId, avatarId, {
  spellbook: [{ solutionId: 10001, solutionType: 1, uses: 1 }],
  items: [{ solutionId: 10005, solutionType: 6, uses: 1 }],
  essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
});

// The request shape is checked before anything else.
assert.throws(() => parseClientSolutionSet(['A', 'E'], false), RoomError);
assert.throws(() => parseClientSolutionSet([], false), RoomError);
// No four-action cap (D-078): a long set parses; the encounter's difficulty decides its size.
assert.deepEqual(parseClientSolutionSet(['A', 'A', 'A', 'A', 'A'], false), { picks: ['A', 'A', 'A', 'A', 'A'], diceFill: false });
assert.throws(() => parseClientSolutionSet(Array.from({ length: 1001 }, () => 'A'), false), RoomError);
assert.deepEqual(parseClientSolutionSet(['A', 'B'], true), { picks: ['A', 'B'], diceFill: true });
assert.equal(parseClientSolutionSet(undefined, true), undefined);

{
  await leaveAllRoomsForPlayer(session.playerId);
  const room = setEncounterRoom(await createRoom(session.playerId, avatarId));
  await saveEncounterRoom(room);

  // A set must start with the action it is sent with.
  await assert.rejects(
    submitChoice(session.playerId, avatarId, 'A', 10001, { picks: ['B', 'A'], diceFill: true }),
    RoomError,
  );

  // The skill in A (12), the item in B as an alternative (10) and the dice for
  // the third (11): (12 + 10 + 11) / 3 = 11 → Fate, not a success.
  const after = await submitChoice(session.playerId, avatarId, 'A', 10001, {
    picks: ['A', 'B'],
    diceFill: true,
  });
  const actor = after.participants.find((entry) => entry.avatarId === avatarId);
  assert.equal(actor?.preparedResult?.selectedRoll, 11);
  assert.equal(actor?.preparedResult?.success, false);
  assert.deepEqual(actor?.preparedResult?.usedInventorySolutions, [10001, 10005]);
  assert.deepEqual(actor?.selectedAction, { type: 'primaryA', picks: ['A', 'B'], diceFill: true });

  // Spent on Continue, like every prepared result.
  await submitContinue(session.playerId, avatarId);
  const inventory = await loadInventory(session.playerId, avatarId);
  const remaining = flattenInventorySolutionIds(inventory);
  assert.equal(remaining.filter((id) => id === 10001).length, 0);
  assert.equal(remaining.filter((id) => id === 10005).length, 0);
}

// Picks are locked and revealed one at a time (D-025); the final choice
// resolves the locked picks, whatever the client sends.
{
  await persistInventory(session.playerId, avatarId, {
    spellbook: [{ solutionId: 10001, solutionType: 1, uses: 1 }],
    items: [{ solutionId: 10005, solutionType: 6, uses: 1 }],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
  });
  await leaveAllRoomsForPlayer(session.playerId);
  const room = setEncounterRoom(await createRoom(session.playerId, avatarId));
  await saveEncounterRoom(room);

  const first = await submitSetPick(session.playerId, avatarId, 'A');
  assert.deepEqual(first.picks, [{ slot: 'A', solutionId: 10001, roll: 12 }]);
  const second = await submitSetPick(session.playerId, avatarId, 'B');
  assert.deepEqual(second.picks.map((pick) => pick.roll), [12, 10]);
  // Nothing left to cover a third pick of A.
  await assert.rejects(submitSetPick(session.playerId, avatarId, 'A'), RoomError);

  const after = await submitChoice(session.playerId, avatarId, 'B', 10005, { picks: ['B'], diceFill: true });
  const actor = after.participants.find((entry) => entry.avatarId === avatarId);
  assert.equal(actor?.preparedResult?.selectedRoll, 11);
  assert.deepEqual(actor?.preparedResult?.pickRolls, [12, 10]);
  assert.equal(actor?.preparedResult?.diceFillRoll, 11);
  await submitContinue(session.playerId, avatarId);
}

// A die reveals its own face as it is rolled. That face is the one the result uses.
{
  await persistInventory(session.playerId, avatarId, {
    spellbook: [{ solutionId: 10001, solutionType: 1, uses: 1 }],
    items: [{ solutionId: 10005, solutionType: 6, uses: 1 }],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
  });
  await leaveAllRoomsForPlayer(session.playerId);
  const room = setEncounterRoom(await createRoom(session.playerId, avatarId));
  await saveEncounterRoom(room);

  const firstDie = await submitSetDice(session.playerId, avatarId);
  assert.deepEqual(firstDie.rolls, [11]);
  const secondFace = firstDie.room.slotEncounterSnapshots[0]?.diceFillRolls?.[0];
  if (typeof secondFace !== 'number') {
    throw new Error('missing second die face');
  }
  const picked = await submitSetPick(session.playerId, avatarId, 'A');
  assert.equal(picked.picks[0]?.roll, 12);
  const secondDie = await submitSetDice(session.playerId, avatarId);
  assert.deepEqual(secondDie.rolls, [11, secondFace]);
  await assert.rejects(submitSetDice(session.playerId, avatarId), RoomError);

  const after = await submitChoice(session.playerId, avatarId, 'A', 10001, {
    picks: ['A'],
    diceFill: true,
  });
  const actor = after.participants.find((entry) => entry.avatarId === avatarId);
  assert.equal(actor?.preparedResult?.selectedRoll, Math.round((12 + 11 + secondFace) / 3));
  assert.deepEqual(actor?.preparedResult?.diceFillRolls, [11, secondFace]);
  assert.deepEqual(actor?.setDiceRolls, [11, secondFace]);
  await submitContinue(session.playerId, avatarId);
}

console.log('solutionSetChoice.test.ts: all assertions passed');
