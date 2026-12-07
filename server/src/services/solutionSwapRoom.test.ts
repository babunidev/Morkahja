import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import { ensureAvatar } from './encounterGenerator.js';
import { loadInventory, persistInventory } from './inventoryService.js';
import { savePlayerAvatar } from './playerService.js';
import { loadEncounterRoom, saveEncounterRoom } from './roomPersistence.js';
import { toEncounterRoomSnapshotDto } from './roomDtoMapper.js';
import { createRoom, leaveAllRoomsForPlayer, submitChoice, submitContinue, submitSelection, submitSetPick, swapSlotSolution } from './roomService.js';
import { getSolutionMap } from './gameData.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Swapping through a room (D-087): what the player puts in the slot is spent,
// on the slot's own roll, and remembered on the avatar.
const skills = Object.values(getSolutionMap()).filter((entry) => entry.mSolutionInventoryType === 1);
const [HUNT, HUNT_2] = skills.filter((entry) => entry.mSolutionType === 29).map((entry) => entry.mSolutionID) as [number, number];
const STEALTH = skills.find((entry) => entry.mSolutionType === 35)!.mSolutionID;
const CHART = 10007;

const keys = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const { playerId } = await bootstrapTestSession(keys, JSON.stringify(keys.publicKey.export({ format: 'jwk' })), `swap-${Date.now()}`);
const avatarId = `avatar-swap-${Date.now()}`;
await savePlayerAvatar(playerId, { id: avatarId, name: 'Swap', race: 'Rokur', role: 'Warrior', portrait: 'm_portrait_rokur_warrior', frame: 'm_frame_01', createdAt: Date.now() });
await ensureAvatar(playerId, avatarId, { id: avatarId, name: 'Swap', profile: { raceRewardType: 40, roleRewardType: 37 } } as never);
await persistInventory(playerId, avatarId, {
  spellbook: [HUNT, HUNT_2, STEALTH].map((solutionId) => ({ solutionId, solutionType: getSolutionMap()[String(solutionId)]!.mSolutionType, uses: 5 })),
  items: [{ solutionId: CHART, solutionType: 6, uses: 5 }],
  essences: [{ solutionId: 10010, solutionType: 15, uses: 9 }],
});
await leaveAllRoomsForPlayer(playerId);

async function fixtureRoom(room: EncounterRoom, difficulty: number): Promise<EncounterRoom> {
  const fixture = {
    encounterDifficulty: difficulty,
    primarySolutionA: CHART, secondarySolutionTypeA: 29, rollPrimaryA: 18, rollSecondaryA: 14,
    primarySolutionB: 0, secondarySolutionTypeB: 35, rollSecondaryB: 13,
    primarySolutionC: 0, secondarySolutionTypeC: 0, primarySolutionD: 0, secondarySolutionTypeD: 0,
    extraRolls: undefined, actionReadyAt: Date.now() - 1,
  };
  const next = {
    ...room,
    activeEncounterSnapshot: { ...room.activeEncounterSnapshot, ...fixture },
    slotEncounterSnapshots: room.slotEncounterSnapshots.map((entry) => ({ ...entry, ...fixture })),
    updatedAt: Date.now(),
  } as EncounterRoom;
  await saveEncounterRoom(next);
  return next;
}
const usesOf = async (solutionId: number): Promise<number> => {
  const inventory = await loadInventory(playerId, avatarId);
  return [...inventory.spellbook, ...inventory.items].find((entry) => entry.solutionId === solutionId)?.uses ?? 0;
};
const refused = (code: string) => (error: unknown) => (error as { code?: string }).code === code;

const room = await fixtureRoom(await createRoom(playerId, avatarId), 1);

// Refused: not owned or the wrong kind, and no swap leaves a trace.
await assert.rejects(swapSlotSolution(playerId, avatarId, 'A', 10012), refused('INVALID_SOLUTION_SWAP'));
assert.equal((await loadInventory(playerId, avatarId)).rememberedSolutions, undefined);

// Put B's skill on HUNT, then swap A's primary for the Stealth skill.
const shownB = (await toEncounterRoomSnapshotDto(room, playerId)).activeEncounter.placedSolutions;
assert.equal(shownB, undefined, 'nothing placed before the first swap');
let current = room;
try {
  current = await swapSlotSolution(playerId, avatarId, 'B', HUNT);
} catch (error) {
  assert.equal((error as { code?: string }).code, 'INVALID_SOLUTION_SWAP', 'B already shows it');
}
await assert.rejects(swapSlotSolution(playerId, avatarId, 'A', HUNT), refused('INVALID_SOLUTION_SWAP'), 'shown in B');
current = await swapSlotSolution(playerId, avatarId, 'A', STEALTH);
assert.deepEqual((await toEncounterRoomSnapshotDto(current, playerId)).activeEncounter.placedSolutions, { A: STEALTH, B: HUNT });
assert.deepEqual((await loadInventory(playerId, avatarId)).rememberedSolutions, { 29: STEALTH }, 'one memory for Ambush');

// Back to the primary: the memory stays. Then the Stealth skill again.
await swapSlotSolution(playerId, avatarId, 'A', CHART);
assert.deepEqual((await loadInventory(playerId, avatarId)).rememberedSolutions, { 29: STEALTH });
await swapSlotSolution(playerId, avatarId, 'A', STEALTH);

// A chosen solution can no longer be swapped; it resolves on the secondary roll.
await submitSelection(playerId, avatarId, 'A', STEALTH);
await assert.rejects(swapSlotSolution(playerId, avatarId, 'A', HUNT_2), refused('SELECTION_LOCKED'));
const after = await submitChoice(playerId, avatarId, 'A', STEALTH);
const result = after.participants[0]!.preparedResult!;
assert.deepEqual(result.usedInventorySolutions, [STEALTH]);
assert.equal(result.selectedRoll, 14);
await assert.rejects(swapSlotSolution(playerId, avatarId, 'B', HUNT_2), (error: unknown) => (error as { statusCode?: number; code?: string }).code !== undefined);
await submitContinue(playerId, avatarId);
assert.equal(await usesOf(STEALTH), 4);
assert.equal(await usesOf(CHART), 5, 'the swapped-out primary is not spent');
assert.equal((await loadInventory(playerId, avatarId)).rememberedSolutions?.['29'], STEALTH, 'the memory survives the commit');

// The next encounter starts clean and suggests the primary in A and the memory in B.
const next = await fixtureRoom((await loadEncounterRoom(room.roomId))!, 3);
assert.equal(next.participants[0]!.placedSolutions, undefined);
assert.deepEqual((await submitSetPick(playerId, avatarId, 'A')).picks.map((pick) => pick.solutionId), [CHART]);
await assert.rejects(swapSlotSolution(playerId, avatarId, 'A', HUNT), refused('INVALID_SOLUTION_SWAP'), 'A is used');
await swapSlotSolution(playerId, avatarId, 'B', HUNT_2);
const { picks } = await submitSetPick(playerId, avatarId, 'B');
assert.deepEqual(picks.map((pick) => pick.solutionId), [CHART, HUNT_2], 'the locked pick keeps its item');
await submitSetPick(playerId, avatarId, 'B');
const set = await submitChoice(playerId, avatarId, 'A', CHART);
assert.deepEqual(set.participants[0]!.preparedResult!.usedInventorySolutions, [CHART, HUNT_2, HUNT_2]);

await leaveAllRoomsForPlayer(playerId);
console.log('solutionSwapRoom tests passed');
