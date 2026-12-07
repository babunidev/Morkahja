import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import { ensureAvatar } from './encounterGenerator.js';
import { persistInventory } from './inventoryService.js';
import { savePlayerAvatar } from './playerService.js';
import { saveEncounterRoom } from './roomPersistence.js';
import { createRoom, leaveAllRoomsForPlayer, submitChoice, submitSetPick } from './roomService.js';
import { getSolutionMap } from './gameData.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// The specialization's +1 (D-056) counts in the result of a room, not only in
// the rolls shown while a set is put together (bug found 2026-12-07).
const skill = Object.values(getSolutionMap()).find((entry) =>
  entry.mSolutionInventoryType === 1 && entry.mSolutionType === 29)!;

const keys = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const session = await bootstrapTestSession(keys, JSON.stringify(keys.publicKey.export({ format: 'jwk' })), `spec-room-${Date.now()}`);

async function playWith(difficulty: 1 | 2): Promise<{ selectedRoll?: number; revealed: number[] }> {
  const avatarId = `avatar-spec-room-${difficulty}-${Date.now()}`;
  await savePlayerAvatar(session.playerId, { id: avatarId, name: 'Spec', race: 'Rokur', role: 'Warrior', portrait: 'm_portrait_rokur_warrior', frame: 'm_frame_01', createdAt: Date.now() });
  await ensureAvatar(session.playerId, avatarId, { id: avatarId, name: 'Spec', profile: { raceRewardType: 40, roleRewardType: 37 }, specialization: 29 } as never);
  await persistInventory(session.playerId, avatarId, {
    spellbook: [{ solutionId: skill.mSolutionID, solutionType: 29, uses: 3 }],
    items: [],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
  });
  await leaveAllRoomsForPlayer(session.playerId);
  const room = await createRoom(session.playerId, avatarId);
  const fixture = {
    encounterDifficulty: difficulty, primarySolutionA: 0, secondarySolutionTypeA: 29, rollSecondaryA: 12,
    extraRolls: undefined, actionReadyAt: Date.now() - 1,
  };
  await saveEncounterRoom({
    ...room,
    activeEncounterSnapshot: { ...room.activeEncounterSnapshot, ...fixture },
    slotEncounterSnapshots: room.slotEncounterSnapshots.map((entry) => ({ ...entry, ...fixture })) as never,
  } as EncounterRoom);
  let revealed: number[] = [];
  if (difficulty === 2) {
    await submitSetPick(session.playerId, avatarId, 'A');
    revealed = (await submitSetPick(session.playerId, avatarId, 'A')).picks.map((pick) => pick.roll);
  }
  const after = await submitChoice(session.playerId, avatarId, 'A', skill.mSolutionID);
  return { revealed, selectedRoll: after.participants.find((entry) => entry.avatarId === avatarId)?.preparedResult?.selectedRoll };
}

const { solutionRollBonus } = await import('@shared/specialization.js');
const expected = 12 + solutionRollBonus(skill, 29);
assert.equal(expected > 12, true);
assert.equal((await playWith(1)).selectedRoll, expected, 'one solution: the bonus is in the result');
const set = await playWith(2);
assert.deepEqual(set.revealed, [expected, expected]);
assert.equal(set.selectedRoll, expected, 'a set: the result is the average of the revealed rolls');

await leaveAllRoomsForPlayer(session.playerId);
console.log('specializationRoom tests passed');
