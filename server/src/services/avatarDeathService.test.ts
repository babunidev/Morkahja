import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';
import { AvatarPictureRefusedError, savePlayerAvatar, loadPlayer } from './playerService.js';
import { setPlayer, setSoloRoomCheckpoint } from '../db/postgresDocumentStore.js';
import {
  applyFailedDeathState,
  finalizeAvatarDeath,
  readAvatarLifeStatus,
  sacrificeFailedAvatar,
  sacrificeCostForLevel,
} from './avatarDeathService.js';
import { loadAvatar, saveAvatar } from './encounterPersistence.js';
import { createRoom, RoomError } from './roomService.js';
import {
  findActiveRoomIdForPlayerAvatar,
  saveEncounterRoom,
} from './roomPersistence.js';
import { checkpointFromRoom, loadSoloRoomCheckpoint } from './soloRoomCheckpointService.js';
import { DEATH_ENCOUNTER_NUMERIC_ID } from '../domain/rooms/RoomSystemEvent.js';

function totalEssenceUses(inventory: { essences?: Array<{ uses?: number }> } | undefined): number {
  return (inventory?.essences ?? []).reduce((sum, entry) => sum + (entry.uses ?? 0), 0);
}

const identityKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const identityPublicJwk = JSON.stringify(identityKeyPair.publicKey.export({ format: 'jwk' }));
const session = await bootstrapTestSession(identityKeyPair, identityPublicJwk, `death-test-${Date.now()}`);

const strangerKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const stranger = await bootstrapTestSession(
  strangerKeyPair,
  JSON.stringify(strangerKeyPair.publicKey.export({ format: 'jwk' })),
  `death-stranger-${Date.now()}`,
);

const avatarId = `death-avatar-${Date.now()}`;
const baseAvatar = await savePlayerAvatar(session.playerId, {
  id: avatarId,
  name: 'Death Tester',
  race: 'Rokur',
  role: 'Warrior',
  portrait: 'm_portrait_rokur_warrior',
  frame: 'm_frame_01',
  createdAt: Date.now(),
});

const failedAvatar = applyFailedDeathState(
  baseAvatar,
  baseAvatar.inventory,
  baseAvatar.progression,
);
await setPlayer(session.playerId, {
  currencies: { yellow_red_gem: sacrificeCostForLevel(failedAvatar.preDeathSnapshot!.level) + 5 },
}, { merge: true });
await saveAvatar(session.playerId, avatarId, failedAvatar);

const preSacrificeUses = totalEssenceUses(failedAvatar.preDeathSnapshot!.inventory);
const sacrificed = await sacrificeFailedAvatar(session.playerId, avatarId);
assert.equal(readAvatarLifeStatus(sacrificed.avatar), 'active');
assert.equal(sacrificed.spent, sacrificeCostForLevel(failedAvatar.preDeathSnapshot!.level));
assert.ok((sacrificed.currencies.yellow_red_gem ?? 0) >= 0);
assert.ok(
  totalEssenceUses(sacrificed.avatar.inventory) >= preSacrificeUses + 2,
  'sacrifice should apply Fortune-tier essence reward',
);

await setPlayer(session.playerId, { activeAvatarId: avatarId }, { merge: true });
let deathRoom = await createRoom(session.playerId, avatarId);
const deathParticipant = deathRoom.participants[0]!;
deathRoom = {
  ...deathRoom,
  roomState: 'waiting_continue',
  activeEncounterSnapshot: {
    ...deathRoom.activeEncounterSnapshot,
    encounterId: DEATH_ENCOUNTER_NUMERIC_ID,
    encounterTitle: 'Atranor',
  },
  participants: [{
    ...deathParticipant,
    choiceState: 'resolved',
    continuePressed: true,
    resolutionSummary: {
      success: false,
      message: 'Atranor claims this life',
      rewards: [],
      avatarDied: true,
      selectedRoll: 4,
    },
  }],
  updatedAt: Date.now(),
};
await saveEncounterRoom(deathRoom);
const checkpoint = checkpointFromRoom(deathRoom);
assert.ok(checkpoint);
await setSoloRoomCheckpoint(session.playerId, avatarId, checkpoint);

const failedForResume = applyFailedDeathState(
  sacrificed.avatar,
  sacrificed.avatar.inventory,
  sacrificed.avatar.progression,
);
await setPlayer(session.playerId, {
  currencies: { yellow_red_gem: sacrificeCostForLevel(failedForResume.preDeathSnapshot!.level) + 5 },
}, { merge: true });
await saveAvatar(session.playerId, avatarId, failedForResume);

const resumedSacrifice = await sacrificeFailedAvatar(session.playerId, avatarId);
assert.ok(resumedSacrifice.room, 'sacrifice should return an advanced room');
assert.equal(resumedSacrifice.room!.roomState, 'active_encounter');
assert.notEqual(
  resumedSacrifice.room!.activeEncounterSnapshot.encounterId,
  DEATH_ENCOUNTER_NUMERIC_ID,
);

const failedAgain = applyFailedDeathState(
  resumedSacrifice.avatar,
  resumedSacrifice.avatar.inventory,
  resumedSacrifice.avatar.progression,
);
await saveAvatar(session.playerId, avatarId, failedAgain);
await setPlayer(session.playerId, { activeAvatarId: avatarId }, { merge: true });

try {
  await createRoom(session.playerId, avatarId);
  assert.fail('expected failed avatar to be rejected from createRoom');
} catch (error) {
  assert.ok(error instanceof RoomError);
  assert.equal(error.code, 'AVATAR_FAILED');
}

assert.ok(await findActiveRoomIdForPlayerAvatar(session.playerId, avatarId));
assert.ok(await loadSoloRoomCheckpoint(session.playerId, avatarId));

const deceased = await finalizeAvatarDeath(session.playerId, avatarId);
assert.equal(readAvatarLifeStatus(deceased), 'deceased');
assert.equal(deceased.preDeathSnapshot, undefined);
assert.equal(await findActiveRoomIdForPlayerAvatar(session.playerId, avatarId), null);
assert.equal(await loadSoloRoomCheckpoint(session.playerId, avatarId), null);

const stored = await loadAvatar(session.playerId, avatarId);
assert.equal(readAvatarLifeStatus(stored!), 'deceased');

const playerAfter = await loadPlayer(session.playerId);
assert.notEqual(playerAfter?.activeAvatarId, avatarId);

try {
  await createRoom(session.playerId, avatarId);
  assert.fail('expected deceased avatar to be rejected from createRoom');
} catch (error) {
  assert.ok(error instanceof RoomError);
  assert.equal(error.code, 'AVATAR_DECEASED');
}

// Same soul (D-091): the fallen avatar comes back in its frame, also one that fits neither its race nor its account.
// Frame 73 is for Verdani, 101 for founders.
for (const frame of ['frame_73.webp', 'frame_101.webp']) {
  const look = { name: 'Same Soul', race: 'Rokur' as const, role: 'Warrior' as const, portrait: 'avatar_25.webp', frame };
  const fallenId = `fallen-${frame}-${Date.now()}`;
  const fallen = await savePlayerAvatar(session.playerId, { ...look, id: fallenId, frame: 'frame_1.webp' });
  const wearing = { ...fallen, frame };
  await saveAvatar(session.playerId, fallenId, wearing);
  const back = (id: string, change: Partial<typeof look> = {}, sameSoulOf: string | undefined = fallenId, playerId = session.playerId) => (
    savePlayerAvatar(playerId, { ...look, ...change, id: `${fallenId}-${id}` }, { sameSoulOf })
  );
  // Not while it lives, and not before its death is final.
  await assert.rejects(back('living'), AvatarPictureRefusedError);
  await saveAvatar(session.playerId, fallenId, applyFailedDeathState(wearing, fallen.inventory, fallen.progression));
  await assert.rejects(back('failed'), AvatarPictureRefusedError);
  await finalizeAvatarDeath(session.playerId, fallenId);
  // Not for another frame, look, race or role, without the fallen avatar, or from another account.
  await assert.rejects(back('frame', { frame: 'frame_74.webp' }), AvatarPictureRefusedError);
  await assert.rejects(back('portrait', { portrait: 'avatar_26.webp' }), AvatarPictureRefusedError);
  await assert.rejects(back('race', { race: 'Grimnir' as never }), AvatarPictureRefusedError);
  await assert.rejects(back('role', { role: 'Mage' as never }), AvatarPictureRefusedError);
  await assert.rejects(back('unknown', {}, 'no-such-avatar'), AvatarPictureRefusedError);
  await assert.rejects(savePlayerAvatar(session.playerId, { ...look, id: `${fallenId}-new` }), AvatarPictureRefusedError);
  await assert.rejects(back('stranger', {}, fallenId, stranger.playerId), AvatarPictureRefusedError);
  // Two returns at once: one avatar.
  const returns = await Promise.allSettled([back('a'), back('b')]);
  assert.equal(returns.filter((entry) => entry.status === 'fulfilled').length, 1);
  await assert.rejects(back('again'), AvatarPictureRefusedError);
}

console.log('avatarDeathService.test.ts passed');
