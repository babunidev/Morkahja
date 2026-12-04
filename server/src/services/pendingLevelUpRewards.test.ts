import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';

import {
  applyPendingLevelUpRewardsFlag,
  createInitialProgression,
  type AvatarProgression,
} from '../domain/avatar/AvatarProgression.js';
import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import type { RoomParticipant } from '../domain/rooms/RoomParticipant.js';
import { LEVEL_UP_ENCOUNTER_NUMERIC_ID } from '../domain/rooms/RoomSystemEvent.js';
import { getProgression, setProgression } from '../db/postgresDocumentStore.js';
import { ensureAvatar } from './encounterGenerator.js';
import { savePlayerAvatar } from './playerService.js';
import {
  buildPendingSystemEventQueue,
  createRoom,
  getActiveRoomForPlayer,
  leaveAllRoomsForPlayer,
  leaveRoom,
  submitChoice,
  submitContinue,
  processRoomAway,
  chooseLevelUpReward,
} from './roomService.js';
import { loadEncounterRoom, saveEncounterRoom } from './roomPersistence.js';
import { bootstrapTestSession } from '../tests/sessionAuthTestHelpers.js';

function readyEncounterRoom(room: EncounterRoom, slotIndex: number): EncounterRoom {
  return {
    ...room,
    activeEncounterSnapshot: {
      ...room.activeEncounterSnapshot,
      encounterDifficulty: 2,
      primarySolutionA: 10001,
      secondarySolutionTypeA: 1,
      actionReadyAt: Date.now() - 1,
    },
    slotEncounterSnapshots: room.slotEncounterSnapshots.map((snapshot, index) => ({
      ...snapshot,
      encounterDifficulty: 2,
      primarySolutionA: 10001,
      secondarySolutionTypeA: 1,
      rollPrimaryA: index === slotIndex ? 10 : 96,
      // Every copy of the slot rolls this (no per-copy rolls), as the test intends.
      extraRolls: undefined,
      actionReadyAt: Date.now() - 1,
    })) as EncounterRoom['slotEncounterSnapshots'],
    updatedAt: Date.now(),
  };
}

{
  const progression = createInitialProgression();
  const flagged = applyPendingLevelUpRewardsFlag(progression, {
    leveledUp: true,
    resolvedEncounterId: 42,
    levelUpEncounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
  });
  assert.equal(flagged.pendingLevelUpRewards, true);

  const cleared = applyPendingLevelUpRewardsFlag(flagged, {
    leveledUp: false,
    resolvedEncounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
    levelUpEncounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
  });
  assert.equal(cleared.pendingLevelUpRewards, false);
}

{
  const room = { leaderPlayerId: 'leader' } as EncounterRoom;
  const participant: RoomParticipant = {
    playerId: 'leader',
    avatarId: 'leader-avatar',
    slotIndex: 0,
    joinedAt: 0,
    choiceState: 'choosing',
    focusState: 'none',
    continuePressed: false,
    lastInteractionAt: 0,
  };

  const queue = buildPendingSystemEventQueue(
    room,
    [participant],
    new Map([['leader', true]]),
  );

  assert.deepEqual(queue, [{
    actorPlayerId: 'leader',
    encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
  }]);
}

const identityKeyPair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const identityPublicJwk = JSON.stringify(identityKeyPair.publicKey.export({ format: 'jwk' }));
const session = await bootstrapTestSession(identityKeyPair, identityPublicJwk, `pending-level-up-${Date.now()}`);

const avatarId = `avatar-pending-lvl-${Date.now()}`;

await savePlayerAvatar(session.playerId, {
  id: avatarId,
  name: 'Pending Level Up',
  race: 'Rokur',
  role: 'Warrior',
  portrait: 'm_portrait_rokur_warrior',
  frame: 'm_frame_01',
  createdAt: Date.now(),
});

await ensureAvatar(session.playerId, avatarId, {
  id: avatarId,
  name: 'Pending Level Up',
  profile: { raceRewardType: 40, roleRewardType: 37 },
} as never);

{
  await leaveAllRoomsForPlayer(session.playerId);
  await setProgression(session.playerId, avatarId, {
    ...createInitialProgression(),
    level: 2,
    pendingLevelUpRewards: true,
  });

  const room = await createRoom(session.playerId, avatarId);
  assert.equal(room.roomState, 'system_event');
  assert.equal(room.systemEvent?.queue[0]?.encounterId, LEVEL_UP_ENCOUNTER_NUMERIC_ID);
  assert.equal(room.systemEvent?.queue[0]?.actorPlayerId, session.playerId);
}

{
  // A separate avatar prevents the preceding system event from being restored.
  const avatarId = `avatar-pending-from-xp-${Date.now()}`;
  await savePlayerAvatar(session.playerId, {
    id: avatarId,
    name: 'Level Up Through XP',
    race: 'Rokur',
    role: 'Warrior',
    portrait: 'm_portrait_rokur_warrior',
    frame: 'm_frame_01',
  });
  await leaveAllRoomsForPlayer(session.playerId);
  await setProgression(session.playerId, avatarId, {
    ...createInitialProgression(),
    experience: 6,
  });

  let room = await createRoom(session.playerId, avatarId);
  assert.equal(room.roomState, 'active_encounter');
  const slotIndex = room.participants[0]!.slotIndex;
  room = {
    ...readyEncounterRoom(room, slotIndex),
    activeEncounterSnapshot: {
      ...readyEncounterRoom(room, slotIndex).activeEncounterSnapshot,
      rollPrimaryA: 96,
      // Every copy of the slot rolls this (no per-copy rolls), as the test intends.
      extraRolls: undefined,
    },
    slotEncounterSnapshots: readyEncounterRoom(room, slotIndex).slotEncounterSnapshots.map(
      (snapshot, index) => ({
        ...snapshot,
        rollPrimaryA: index === slotIndex ? 96 : 50,
        // Every copy of the slot rolls this (no per-copy rolls), as the test intends.
        extraRolls: undefined,
      }),
    ) as EncounterRoom['slotEncounterSnapshots'],
  };
  await saveEncounterRoom(room);

  await submitChoice(session.playerId, avatarId, 'A');
  const afterContinue = await submitContinue(session.playerId, avatarId);
  assert.equal(afterContinue.roomState, 'system_event');
  assert.equal(afterContinue.systemEvent?.queue[0]?.encounterId, LEVEL_UP_ENCOUNTER_NUMERIC_ID);

  const progressionAfterCommit = await getProgression<AvatarProgression>(session.playerId, avatarId);
  assert.equal(progressionAfterCommit?.pendingLevelUpRewards, true);

  await leaveRoom(session.playerId, avatarId);

  const newRoom = await createRoom(session.playerId, avatarId);
  assert.equal(newRoom.roomState, 'system_event');
  assert.equal(newRoom.systemEvent?.queue[0]?.encounterId, LEVEL_UP_ENCOUNTER_NUMERIC_ID);

  const slotIndexAfterRejoin = newRoom.participants[0]!.slotIndex;
  const persisted = await loadEncounterRoom(newRoom.roomId);
  await saveEncounterRoom({
    ...persisted!,
    activeEncounterSnapshot: {
      ...persisted!.activeEncounterSnapshot,
      encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
      actionReadyAt: Date.now() - 1,
    },
    slotEncounterSnapshots: persisted!.slotEncounterSnapshots.map((snapshot, index) => ({
      ...snapshot,
      encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
      rollE: index === slotIndexAfterRejoin ? 96 : 50,
      actionReadyAt: Date.now() - 1,
    })) as EncounterRoom['slotEncounterSnapshots'],
    updatedAt: Date.now(),
  });

  const levelUpRolled = await submitChoice(session.playerId, avatarId, 'dice');
  // D-081: Continue waits for one of the offered skills (all sixteen, none learned yet).
  const offered = levelUpRolled.participants.find((p) => p.playerId === session.playerId)?.preparedResult?.levelUpChoiceIds ?? [];
  assert.equal(offered.length, 16, 'a level-up offers every unlearned skill');
  await assert.rejects(submitContinue(session.playerId, avatarId), /level-up reward/);
  // A refresh (away) keeps the open choice for the player's return.
  await processRoomAway(session.playerId, avatarId);
  const afterAway = await getActiveRoomForPlayer(session.playerId, avatarId);
  assert.equal(afterAway?.roomState, 'system_event', 'stepping away does not take a level-up reward');
  const stillOffered = afterAway?.participants.find((p) => p.playerId === session.playerId)?.preparedResult;
  assert.deepEqual(stillOffered?.levelUpChoiceIds, offered);
  assert.equal(stillOffered?.levelUpChosenId, undefined);
  await chooseLevelUpReward(session.playerId, avatarId, offered[1]!);
  const afterLevelUpRoll = await submitContinue(session.playerId, avatarId);
  // Current solo system-event Continue commits the reward and advances in one
  // action. There is no second waiting_continue acknowledgement.
  assert.equal(afterLevelUpRoll.roomState, 'active_encounter');

  const activeAfterRewards = await getActiveRoomForPlayer(session.playerId, avatarId);
  assert.equal(activeAfterRewards?.roomState, 'active_encounter');
  assert.notEqual(activeAfterRewards?.roomState, 'system_event');

  const progressionAfterRewards = await getProgression<AvatarProgression>(session.playerId, avatarId);
  assert.equal(progressionAfterRewards?.pendingLevelUpRewards, false);
}

{
  // Reconciliation uses a third avatar, not a parked checkpoint from earlier.
  const avatarId = `avatar-pending-reconcile-${Date.now()}`;
  await savePlayerAvatar(session.playerId, {
    id: avatarId,
    name: 'Pending Level Up Reconcile',
    race: 'Rokur',
    role: 'Warrior',
    portrait: 'm_portrait_rokur_warrior',
    frame: 'm_frame_01',
  });
  await leaveAllRoomsForPlayer(session.playerId);
  await setProgression(session.playerId, avatarId, {
    ...createInitialProgression(),
    level: 2,
    pendingLevelUpRewards: true,
  });

  await createRoom(session.playerId, avatarId);
  const active = await getActiveRoomForPlayer(session.playerId, avatarId);
  assert.equal(active?.roomState, 'system_event');
  assert.equal(active?.systemEvent?.queue[0]?.encounterId, LEVEL_UP_ENCOUNTER_NUMERIC_ID);
}

console.log('pendingLevelUpRewards.test.ts: all assertions passed');
