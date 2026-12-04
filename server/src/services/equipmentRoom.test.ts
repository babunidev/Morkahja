import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import type { AvatarInventory } from '../types/avatar.js';
import { ensureAvatar } from './encounterGenerator.js';
import { equipAvatarItem, EquipmentRequestError } from './equipmentService.js';
import { loadInventory, persistInventory } from './inventoryService.js';
import { savePlayerAvatar } from './playerService.js';
import { saveEncounterRoom } from './roomPersistence.js';
import { createRoom, joinRoom, leaveAllRoomsForPlayer, submitChoice, submitContinue } from './roomService.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

// Equipment through the room (D-056, D-085): outside a room a change applies at
// once; in a room it waits for the next encounter, the current one keeps the
// active equipment, and Continue (which writes the prepared outcome) makes it
// active. In a party each member's change waits the same way.
const CHART = 10007; // Explorer's Chart, solution type 6
const KEY = 10012; // Shadowgate Key, solution type 8

function chartEncounterRoom(room: EncounterRoom): EncounterRoom {
  const fixture = {
    encounterDifficulty: 1 as const,
    primarySolutionA: 0,
    secondarySolutionTypeA: 0,
    primarySolutionB: 0,
    secondarySolutionTypeB: 6,
    rollSecondaryB: 14,
    rollE: 3,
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

function uses(inventory: AvatarInventory, solutionId: number): number {
  return inventory.items
    .filter((item) => item.solutionId === solutionId)
    .reduce((sum, item) => sum + item.uses, 0);
}

const identityKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const identityPublicJwk = JSON.stringify(identityKeyPair.publicKey.export({ format: 'jwk' }));
const session = await bootstrapTestSession(identityKeyPair, identityPublicJwk, `equipment-${Date.now()}`);
const avatarId = `avatar-equipment-${Date.now()}`;

await savePlayerAvatar(session.playerId, {
  id: avatarId,
  name: 'Equipment',
  race: 'Rokur',
  role: 'Warrior',
  portrait: 'm_portrait_rokur_warrior',
  frame: 'm_frame_01',
  createdAt: Date.now(),
});
await ensureAvatar(session.playerId, avatarId, {
  id: avatarId,
  name: 'Equipment',
  profile: { raceRewardType: 40, roleRewardType: 37 },
} as never);
await persistInventory(session.playerId, avatarId, {
  spellbook: [],
  items: [
    { solutionId: CHART, solutionType: 6, uses: 2 },
    { solutionId: KEY, solutionType: 8, uses: 1 },
  ],
  essences: [{ solutionId: 10010, solutionType: 15, uses: 5 }],
});
await leaveAllRoomsForPlayer(session.playerId);

// Outside a room (the avatar selection): equipping adds the slot's charge.
{
  const inventory = await equipAvatarItem(session.playerId, avatarId, 0, CHART);
  assert.deepEqual(inventory.equipped, [CHART, null]);
  assert.equal(uses(inventory, CHART), 3);
}

const room = chartEncounterRoom(await createRoom(session.playerId, avatarId));
await saveEncounterRoom(room);

// In the room, the key for slot A waits for the next encounter.
{
  const inventory = await equipAvatarItem(session.playerId, avatarId, 0, KEY);
  assert.deepEqual(inventory.equipped, [CHART, null], 'the chart is still active');
  assert.deepEqual(inventory.pendingEquipped, [KEY, null]);
  assert.equal(uses(inventory, KEY), 1, 'no slot charge yet');
}
// Changed again and cancelled, then requested once more.
assert.equal((await equipAvatarItem(session.playerId, avatarId, 0, null)).pendingEquipped, undefined);
await equipAvatarItem(session.playerId, avatarId, 0, KEY);
// The other slot can't take the item waiting for slot A.
await assert.rejects(
  equipAvatarItem(session.playerId, avatarId, 1, KEY),
  (error: unknown) => error instanceof EquipmentRequestError && error.code === 'ALREADY_EQUIPPED',
);

// The current encounter uses the active chart: rolled 14 in slot B, its charge comes back.
const after = await submitChoice(session.playerId, avatarId, 'B', CHART);
const actor = after.participants.find((entry) => entry.avatarId === avatarId);
assert.equal(actor?.preparedResult?.selectedRoll, 14);
assert.deepEqual(actor?.preparedResult?.equipmentRegain, [{ solutionId: CHART, charges: 1 }]);
{
  const inventory = await loadInventory(session.playerId, avatarId);
  assert.deepEqual(inventory.equipped, [CHART, null], 'still the chart until Continue');
}

// Continue ends the encounter: the key is active, with the slot's charge.
await submitContinue(session.playerId, avatarId);
{
  const inventory = await loadInventory(session.playerId, avatarId);
  assert.deepEqual(inventory.equipped, [KEY, null]);
  assert.equal(inventory.pendingEquipped, undefined);
  assert.equal(uses(inventory, KEY), 2, 'one charge and the slot charge');
  assert.equal(uses(inventory, CHART), 2, 'used once at 14 and given back, then one charge lost on leaving the slot');
}

// A party: the guest's change waits for the room's next encounter.
await leaveAllRoomsForPlayer(session.playerId);
const hostAvatar = `avatar-equipment-host-${Date.now()}`;
const guestKeys = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const guest = await bootstrapTestSession(guestKeys, JSON.stringify(guestKeys.publicKey.export({ format: 'jwk' })), `equipment-guest-${Date.now()}`);
const guestAvatar = `avatar-equipment-guest-${Date.now()}`;
for (const [playerId, id] of [[session.playerId, hostAvatar], [guest.playerId, guestAvatar]] as const) {
  await savePlayerAvatar(playerId, { id, name: 'Party', race: 'Rokur', role: 'Warrior', portrait: 'm_portrait_rokur_warrior', frame: 'm_frame_01', createdAt: Date.now() });
  await ensureAvatar(playerId, id, { id, name: 'Party', profile: { raceRewardType: 40, roleRewardType: 37 } } as never);
  await persistInventory(playerId, id, {
    spellbook: [],
    items: [{ solutionId: CHART, solutionType: 6, uses: 2 }, { solutionId: KEY, solutionType: 8, uses: 1 }],
    essences: [{ solutionId: 10010, solutionType: 15, uses: 9 }],
  });
}
await equipAvatarItem(guest.playerId, guestAvatar, 0, CHART);
let party = await createRoom(session.playerId, hostAvatar);
party = await joinRoom(guest.playerId, guestAvatar, party.roomId);
assert.equal(party.participants.length, 2);
await saveEncounterRoom(chartEncounterRoom(party));
{
  const inventory = await equipAvatarItem(guest.playerId, guestAvatar, 0, KEY);
  assert.deepEqual([inventory.equipped, inventory.pendingEquipped], [[CHART, null], [KEY, null]]);
}
await submitChoice(session.playerId, hostAvatar, 'dice');
await submitChoice(guest.playerId, guestAvatar, 'dice');
assert.deepEqual((await loadInventory(guest.playerId, guestAvatar)).equipped, [CHART, null], 'unchanged during the encounter');
await submitContinue(session.playerId, hostAvatar);
await submitContinue(guest.playerId, guestAvatar);
{
  const inventory = await loadInventory(guest.playerId, guestAvatar);
  assert.deepEqual(inventory.equipped, [KEY, null], 'active from the next encounter');
  assert.equal(inventory.pendingEquipped, undefined);
}
await leaveAllRoomsForPlayer(guest.playerId);

await leaveAllRoomsForPlayer(session.playerId);
console.log('equipmentRoom.test.ts passed');
