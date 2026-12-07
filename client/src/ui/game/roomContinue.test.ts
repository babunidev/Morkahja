import assert from 'node:assert/strict';

import type { EncounterRoomSnapshotDto, PersistedAvatar } from '../../api/http.js';
import { localAvatarDeathPending, othersHoldAdvance, sacrificeGemCostForAvatar } from './roomContinue.js';

const avatar: PersistedAvatar = {
  id: 'avatar-1',
  name: 'Tester',
  race: 'Rokur',
  role: 'Mage',
  level: 3,
  experience: 0,
  portrait: 'm_portrait_1',
  frame: 'm_frame_1',
  displayTitle: null,
};

function roomWithLocal(
  local: EncounterRoomSnapshotDto['participants'][number],
  extras?: Partial<EncounterRoomSnapshotDto>,
): EncounterRoomSnapshotDto {
  return {
    roomId: 'room-1',
    leaderPlayerId: 'player-1',
    roomState: 'active_encounter',
    activeEncounter: {
      snapshotId: 'snap-1',
      encounterId: 1,
      encounterTitle: 'Atranor',
      encounterImageName: 'atranor.webp',
      rewardIds: [],
    },
    participants: [local],
    slotStates: ['locked', 'open', 'open'],
    updatedAt: 1,
    ...extras,
  } as EncounterRoomSnapshotDto;
}

{
  const pending = localAvatarDeathPending(roomWithLocal({
    playerId: 'player-1',
    avatarId: avatar.id,
    slotIndex: 0,
    playerName: 'Tester',
    avatar,
    choiceState: 'resolved',
    focusState: 'none',
    continuePressed: true,
    isLocal: true,
    resolutionSummary: {
      success: false,
      message: 'Misery',
      rewards: [],
      avatarDied: true,
    },
  }));
  assert.equal(pending?.id, avatar.id);
}

{
  const pending = localAvatarDeathPending(roomWithLocal({
    playerId: 'player-1',
    avatarId: avatar.id,
    slotIndex: 0,
    playerName: 'Tester',
    avatar: { ...avatar, status: 'failed' },
    choiceState: 'choosing',
    focusState: 'none',
    continuePressed: false,
    isLocal: true,
  }));
  assert.equal(pending?.status, 'failed');
}

{
  const pending = localAvatarDeathPending(roomWithLocal({
    playerId: 'player-1',
    avatarId: avatar.id,
    slotIndex: 0,
    playerName: 'Tester',
    avatar,
    choiceState: 'choosing',
    focusState: 'none',
    continuePressed: false,
    isLocal: true,
  }, {
    systemEvent: {
      actorPlayerId: 'player-1',
      encounterId: 1,
      kind: 'atranor',
      isLocalActor: true,
      isLocalWitness: false,
      lastEventRecap: {
        success: false,
        message: 'Hardship',
        rewards: [],
        avatarDied: true,
      },
    },
  }));
  assert.equal(pending?.id, avatar.id);
}

{
  const pending = localAvatarDeathPending(roomWithLocal({
    playerId: 'player-1',
    avatarId: avatar.id,
    slotIndex: 0,
    playerName: 'Tester',
    avatar,
    choiceState: 'ready_to_continue',
    focusState: 'none',
    continuePressed: false,
    isLocal: true,
    preparedResult: {
      success: false,
      message: 'Misery',
      rewards: [],
      avatarDied: true,
    },
  }));
  assert.equal(pending, null);
}

{
  assert.equal(sacrificeGemCostForAvatar({ ...avatar, level: 3 }), 30);
  assert.equal(sacrificeGemCostForAvatar({ ...avatar, sacrificeGemCost: 50 }), 50);
}

console.log('roomContinue.test.ts passed');

{
  // While others hold the party back, no timer line runs (D-089).
  type Participant = EncounterRoomSnapshotDto['participants'][number];
  const me = { playerId: 'player-1', isLocal: true, choiceState: 'ready_to_continue', continuePressed: false } as Participant;
  const other = { ...me, playerId: 'player-2', isLocal: false } as Participant;
  const party = (participant: Participant): EncounterRoomSnapshotDto => roomWithLocal(me, { participants: [me, participant] });
  assert.equal(othersHoldAdvance(null), false);
  assert.equal(othersHoldAdvance(roomWithLocal(me)), false);
  assert.equal(othersHoldAdvance(party(other)), true);
  assert.equal(othersHoldAdvance(party({ ...other, continuePressed: true })), false);
}
