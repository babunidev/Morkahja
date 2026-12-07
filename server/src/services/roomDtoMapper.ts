import type {
  ContinueReadinessDto,
  EncounterAction,
  EncounterRoomSnapshotDto,
  EncounterSnapshotDto,
  RoomParticipantDto,
  RoomSystemEventDto,
} from '../../../shared/src/contracts.js';
import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import type {
  ParticipantResolutionSummary,
  RoomParticipant,
} from '../domain/rooms/RoomParticipant.js';
import type { RoomSystemEventContext } from '../domain/rooms/RoomSystemEvent.js';
import {
  DEATH_ENCOUNTER_NUMERIC_ID,
  LEVEL_UP_ENCOUNTER_NUMERIC_ID,
} from '../domain/rooms/RoomSystemEvent.js';
import type { EncounterSnapshot, PlayerEncounterAction } from '../types/encounterSnapshot.js';
import type { DiceId } from '../../../shared/src/diceCatalog.js';
import { DEFAULT_DICE_ID } from '../../../shared/src/diceCatalog.js';
import { getPlayer } from '../db/postgresDocumentStore.js';
import { loadAvatar } from './encounterPersistence.js';
import { toPersistedAvatarDto } from './avatarPresentation.js';
import { readPlayerDiceState } from './diceService.js';
import { loadAvatarProgression } from './avatarProgressionService.js';
import type { PlayerDocument } from '../types/player.js';

const FALLBACK_PORTRAIT = 'm_portrait_rokur_warrior';
const FALLBACK_FRAME = 'm_frame_01';

function playerActionToClientAction(
  action: PlayerEncounterAction | undefined,
): EncounterAction | undefined {
  if (!action) {
    return undefined;
  }

  switch (action.type) {
    case 'primaryA':
      return 'A';
    case 'secondaryB':
      return 'B';
    case 'primaryC':
      return 'C';
    case 'secondaryD':
      return 'D';
    case 'dice':
      return 'dice';
    default:
      return undefined;
  }
}

const loggedParticipantFallbacks = new Set<string>();

export function toEncounterSnapshotDto(snapshot: EncounterSnapshot, revealFate: boolean): EncounterSnapshotDto {
  return {
    snapshotId: snapshot.snapshotId,
    encounterId: snapshot.encounterId,
    encounterTitle: snapshot.encounterTitle,
    encounterImageName: snapshot.encounterImageName,
    encounterText: snapshot.encounterText,
    encounterDifficulty: snapshot.encounterDifficulty,
    ...(snapshot.rare ? { rare: true } : {}),
    ...(snapshot.authoredDifficulty !== undefined ? { authoredDifficulty: snapshot.authoredDifficulty } : {}),
    encounterRewardAmount: snapshot.encounterRewardAmount,
    primarySolutionA: snapshot.primarySolutionA,
    primarySolutionB: snapshot.primarySolutionB,
    primarySolutionC: snapshot.primarySolutionC,
    primarySolutionD: snapshot.primarySolutionD,
    secondarySolutionTypeA: snapshot.secondarySolutionTypeA,
    secondarySolutionTypeB: snapshot.secondarySolutionTypeB,
    secondarySolutionTypeC: snapshot.secondarySolutionTypeC,
    secondarySolutionTypeD: snapshot.secondarySolutionTypeD,
    // The authoritative rolls and reward pool must not be sent until this
    // viewer has actually resolved a choice. UI timing is not a security gate.
    ...(revealFate ? {
      rollA: snapshot.rollA,
      rollB: snapshot.rollB,
      rollC: snapshot.rollC,
      rollD: snapshot.rollD,
      rollPrimaryA: snapshot.rollPrimaryA,
      rollPrimaryB: snapshot.rollPrimaryB,
      rollPrimaryC: snapshot.rollPrimaryC,
      rollPrimaryD: snapshot.rollPrimaryD,
      rollSecondaryA: snapshot.rollSecondaryA,
      rollSecondaryB: snapshot.rollSecondaryB,
      rollSecondaryC: snapshot.rollSecondaryC,
      rollSecondaryD: snapshot.rollSecondaryD,
      rollE: snapshot.rollE,
      rewardIds: snapshot.rewardIds,
      prosperityRewardId: snapshot.prosperityRewardId,
    } : {}),
    preparedEncounter: snapshot.preparedEncounter,
    state: snapshot.state,
    resolved: snapshot.resolved,
    loreGemOffer: snapshot.loreGemOffer,
    // Shown before the roll (D-049): picking one of them is the level-up's action.
    ...(snapshot.levelUpChoiceIds?.length ? { levelUpChoiceIds: snapshot.levelUpChoiceIds } : {}),
  };
}

async function readPlayerName(playerId: string): Promise<string> {
  const player = await getPlayer<Partial<PlayerDocument>>(playerId);
  const name = player?.playerName?.trim();
  return name && name.length > 0 ? name : playerId;
}

function buildParticipantDto(
  participant: RoomParticipant,
  localPlayerId: string,
  playerName: string,
  avatar: RoomParticipantDto['avatar'],
  selectedDiceId: DiceId,
): RoomParticipantDto {
  return {
    playerId: participant.playerId,
    avatarId: participant.avatarId,
    slotIndex: participant.slotIndex,
    playerName,
    avatar,
    selectedDiceId,
    choiceState: participant.choiceState,
    focusState: participant.focusState,
    selectedAction: playerActionToClientAction(participant.selectedAction),
    selectedSolutionId: participant.selectedSolutionId,
    continuePressed: participant.continuePressed,
    resolutionSummary: participant.resolutionSummary,
    preparedResult: participant.preparedResult,
    loreGemCollected: participant.loreGemCollected === true,
    // A player's own revealed set picks; teammates never see them before the result.
    ...(participant.playerId === localPlayerId && participant.setPicks?.length
      ? { setPicks: participant.setPicks }
      : {}),
    ...(participant.playerId === localPlayerId && participant.setDiceRolls?.length
      ? { setDiceRolls: participant.setDiceRolls }
      : {}),
    isLocal: participant.playerId === localPlayerId,
  };
}

function engagedParticipantsForDto(room: EncounterRoom): RoomParticipant[] {
  return room.participants.filter(
    (participant) => participant.choiceState !== 'disengaged',
  );
}

function continueTargetsForDto(room: EncounterRoom): RoomParticipant[] {
  const engaged = engagedParticipantsForDto(room);
  if (room.systemEvent?.lastEvent) {
    return engaged;
  }
  const awaiting = engaged.filter(
    (participant) =>
      participant.choiceState === 'ready_to_continue' ||
      participant.choiceState === 'resolved',
  );
  return awaiting.length > 0 ? awaiting : engaged;
}

function continueReadinessForRoom(
  room: EncounterRoom,
  localPlayerId: string,
): ContinueReadinessDto {
  if (room.roomState !== 'waiting_continue' && room.roomState !== 'advancing') {
    return 'none';
  }

  const targets = continueTargetsForDto(room);
  if (targets.length === 0) {
    return 'none';
  }

  if (!targets.some((participant) => participant.continuePressed)) {
    return 'gathering';
  }

  const local = targets.find((participant) => participant.playerId === localPlayerId);
  if (local && !local.continuePressed && targets.every((participant) =>
    participant.playerId === localPlayerId || participant.continuePressed,
  )) {
    return 'awaiting_local';
  }

  return 'none';
}

async function participantToDto(
  participant: RoomParticipant,
  localPlayerId: string,
  roomId: string,
): Promise<RoomParticipantDto> {
  const [playerName, avatarDoc, diceState, progression] = await Promise.all([
    readPlayerName(participant.playerId),
    loadAvatar(participant.playerId, participant.avatarId),
    readPlayerDiceState(participant.playerId),
    loadAvatarProgression(participant.playerId, participant.avatarId),
  ]);
  const dto = avatarDoc ? toPersistedAvatarDto(avatarDoc) : null;

  if (dto) {
    // The in-game avatar card's statistics (as `GET /avatars` gives the menu's card):
    // without it the game showed 0 encounters.
    return buildParticipantDto(
      participant,
      localPlayerId,
      playerName,
      { ...dto, encountersPlayed: progression.encountersCompleted },
      diceState.selectedDiceId,
    );
  }

  if (avatarDoc?.portrait && avatarDoc.frame && avatarDoc.race && avatarDoc.role) {
    return buildParticipantDto(participant, localPlayerId, playerName, {
      id: participant.avatarId,
      name: avatarDoc.name?.trim() || playerName,
      race: avatarDoc.race,
      role: avatarDoc.role,
      level: typeof avatarDoc.level === 'number' ? avatarDoc.level : 1,
      experience: typeof avatarDoc.experience === 'number' ? avatarDoc.experience : 0,
      portrait: avatarDoc.portrait,
      frame: avatarDoc.frame,
      displayTitle: null,
    }, diceState.selectedDiceId);
  }

  const fallbackKey = `${roomId}:${participant.playerId}:${participant.avatarId}`;
  if (!loggedParticipantFallbacks.has(fallbackKey)) {
    loggedParticipantFallbacks.add(fallbackKey);
    console.warn(
      `[roomDtoMapper] Using placeholder avatar for participant ${participant.playerId} in room ${roomId}`,
    );
  }

  return buildParticipantDto(participant, localPlayerId, playerName, {
    id: participant.avatarId,
    name: playerName,
    race: 'Rokur',
    role: 'Mage',
    level: 1,
    experience: 0,
    portrait: FALLBACK_PORTRAIT,
    frame: FALLBACK_FRAME,
    displayTitle: null,
  }, diceState.selectedDiceId ?? DEFAULT_DICE_ID);
}

function currentSystemEventActorId(room: EncounterRoom): string | undefined {
  const item = room.systemEvent?.queue[room.systemEvent.queueIndex];
  return item?.actorPlayerId;
}

function witnessActorOutcomeSummary(
  actorParticipant: RoomParticipant | undefined,
  context: RoomSystemEventContext,
): ParticipantResolutionSummary | undefined {
  if (actorParticipant?.preparedResult) {
    return actorParticipant.preparedResult;
  }

  if (actorParticipant?.resolutionSummary) {
    return actorParticipant.resolutionSummary;
  }

  return context.lastEvent?.resolutionSummary;
}

function actorHasCommittedSystemEventRoll(
  actorParticipant: RoomParticipant | undefined,
): boolean {
  if (!actorParticipant) {
    return false;
  }

  return (
    actorParticipant.preparedResult !== undefined
    || actorParticipant.resolutionSummary !== undefined
    || actorParticipant.choiceState === 'ready_to_continue'
    || actorParticipant.choiceState === 'resolved'
  );
}

function toSystemEventDto(
  room: EncounterRoom,
  localPlayerId: string,
): RoomSystemEventDto | undefined {
  const context = room.systemEvent;
  if (!context) {
    return undefined;
  }

  const actorPlayerId = currentSystemEventActorId(room)
    ?? context.lastEvent?.actorPlayerId;
  if (!actorPlayerId) {
    return undefined;
  }

  const currentItem = context.queue[context.queueIndex];
  const encounterId = currentItem?.encounterId
    ?? (context.lastEvent?.kind === 'level_up'
      ? LEVEL_UP_ENCOUNTER_NUMERIC_ID
      : DEATH_ENCOUNTER_NUMERIC_ID);
  const kind = encounterId === LEVEL_UP_ENCOUNTER_NUMERIC_ID ? 'level_up' : 'atranor';
  const actorParticipant = room.participants.find(
    (participant) => participant.playerId === actorPlayerId,
  );
  const localParticipant = room.participants.find(
    (participant) => participant.playerId === localPlayerId,
  );
  const actorSlotSnapshot = actorParticipant
    ? room.slotEncounterSnapshots[actorParticipant.slotIndex]
    : undefined;
  const isWitness = (
    localPlayerId !== actorPlayerId
    && (
      room.roomState === 'system_event'
      || (room.roomState === 'waiting_continue' && context.lastEvent !== undefined)
    )
  ) || localParticipant?.choiceState === 'witnessing';
  const actorOutcome = isWitness && actorHasCommittedSystemEventRoll(actorParticipant)
    ? witnessActorOutcomeSummary(actorParticipant, context)
    : undefined;

  return {
    actorPlayerId,
    encounterId,
    kind,
    isLocalActor: localPlayerId === actorPlayerId,
    isLocalWitness: isWitness,
    ...(actorOutcome ? { actorOutcome } : {}),
    ...(actorHasCommittedSystemEventRoll(actorParticipant) && actorSlotSnapshot?.rewardIds?.length
      ? { actorRewardIds: actorSlotSnapshot.rewardIds }
      : {}),
    ...(actorHasCommittedSystemEventRoll(actorParticipant) && actorSlotSnapshot
      ? { actorProsperityRewardId: actorSlotSnapshot.prosperityRewardId ?? null }
      : {}),
    lastEventRecap: context.lastEvent?.resolutionSummary,
  };
}

export async function toEncounterRoomSnapshotDto(
  room: EncounterRoom,
  localPlayerId: string,
): Promise<EncounterRoomSnapshotDto> {
  const localParticipant = room.participants.find(
    (participant) => participant.playerId === localPlayerId,
  );
  const revealFate = Boolean(
    localParticipant?.preparedResult || localParticipant?.resolutionSummary,
  );
  const participantDtos = await Promise.all(
    room.participants.map((participant) => participantToDto(participant, localPlayerId, room.roomId)),
  );
  // A party member may have precomputed an outcome while this viewer is still
  // choosing. Never expose another member's result before the viewer reveals.
  const safeParticipants = participantDtos.map((participant) => (
    revealFate || participant.isLocal
      ? participant
      : {
          ...participant,
          selectedAction: undefined,
          selectedSolutionId: undefined,
          preparedResult: undefined,
          resolutionSummary: undefined,
        }
  ));
  safeParticipants.sort((a, b) => a.slotIndex - b.slotIndex);
  const localSlotIndex = localParticipant?.slotIndex ?? 0;
  const localEncounterSnapshot = room.slotEncounterSnapshots[localSlotIndex]
    ?? room.activeEncounterSnapshot;

  return {
    roomId: room.roomId,
    leaderPlayerId: room.leaderPlayerId,
    roomState: room.roomState,
    slotStates: room.slotStates,
    participants: safeParticipants,
    activeEncounter: {
      ...toEncounterSnapshotDto(localEncounterSnapshot, revealFate),
      ...(localParticipant?.placedSolutions ? { placedSolutions: localParticipant.placedSolutions } : {}),
    },
    helpCalledForEncounter:
      room.helpCalledSnapshotId === room.activeEncounterSnapshot.snapshotId,
    systemEvent: toSystemEventDto(room, localPlayerId),
    lineageEncounterId: room.systemEvent?.lineage.originEncounterId,
    continueReadiness: continueReadinessForRoom(room, localPlayerId),
    loreGemActivated: room.loreGemActivated === true,
    loreGemActivatedSnapshotId: room.loreGemActivatedSnapshotId,
    updatedAt: room.updatedAt,
  };
}
