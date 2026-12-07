import { pendingSkillSelection } from './permanentSkillService.js';
import {
  NORMAL_APPEARANCE,
  appearanceOfSnapshot,
  rollEncounterAppearance,
} from '../engine/encounterRarity.js';
import { randomUUID } from 'node:crypto';
import type { EncounterAction } from '../../../shared/src/contracts.js';
import {
  SOLUTION_SET_PICKS_SANITY_LIMIT,
  isSolutionSetSlot,
  nextSetDieFace,
  placeSolutionInSlot,
  solutionSetSize,
  type SolutionSetSlot,
} from '../../../shared/src/solutionSet.js';
import type { EncounterRoom } from '../domain/rooms/EncounterRoom.js';
import type {
  ParticipantFocusState,
  ParticipantPreparedResult,
  RoomParticipant,
} from '../domain/rooms/RoomParticipant.js';
import type {
  RoomEncounterLineage,
  RoomSystemEventQueueItem,
} from '../domain/rooms/RoomSystemEvent.js';
import {
  DEATH_ENCOUNTER_NUMERIC_ID,
  LEVEL_UP_ENCOUNTER_NUMERIC_ID,
} from '../domain/rooms/RoomSystemEvent.js';
import type { RoomInvitation } from '../domain/rooms/RoomInvitation.js';
import type { PlayerPresence } from '../domain/rooms/PlayerPresence.js';
import type { SlotState } from '../domain/rooms/RoomSlot.js';
import { DEFAULT_SLOT_STATES } from '../domain/rooms/RoomSlot.js';
import {
  MAX_PARTICIPANTS,
  ROOM_INVITE_TTL_MS,
} from '../domain/rooms/roomConstants.js';
import { chooseHelpRecipientIds } from './helpRecipients.js';
import {
  withDocumentTransaction,
  getProgression,
  listPlayerIdsWithLiveSessions,
  setSoloRoomCheckpoint,
  deleteActiveEncounter,
  type DocumentTransaction,
} from '../db/postgresDocumentStore.js';
import type { PlayerDocument } from '../types/player.js';
import type { EncounterData } from '../engine/types.js';
import type { PlayerEncounterAction } from '../types/encounterSnapshot.js';
import type { EncounterSnapshot } from '../types/encounterSnapshot.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { buildSlotRequirements, revealSolutionSetPicks } from '../engine/encounterResolver.js';
import { snapshotToEncounterData, snapshotToRolls } from '../types/encounter.js';
import { activatePendingEquipmentState, flattenInventorySolutionIds, solutionChoicesFor } from './inventoryService.js';
import { solutionCategory } from '@shared/solutionCategory.js';
import { readAvatarSpecialization } from '@shared/specialization.js';
import { getSolutionMap } from './gameData.js';
import type { SolutionSetPickRecord } from '../domain/rooms/RoomParticipant.js';
import { applyExperience, type AvatarProgression } from '../domain/avatar/AvatarProgression.js';
import {
  formatAvatarDisplayName,
  readAvatarDisplayTitle,
} from '../domain/achievements/achievementTitles.js';
import {
  bindSnapshotToParticipant,
  buildEncounterSnapshot,
  buildLineagePreparedEncounter,
  ENCOUNTER_ACTION_ENABLE_DELAY_MS,
  prepareNextEncounter,
  preparedSystemEncounter,
  commitPreparedOutcome,
  levelUpChoicesStale,
  prepareParticipantOutcome,
  withPrecomputedSnapshotRewards,
  preparedResultFromResolve,
  replaceLegacyPercentRolls,
  recentAfter,
  resolveNextEncounterForRoom,
  resolveParticipantInRoom,
  selectEncounterInExpansion,
  selectNextEncounter,
  shouldUseEncounterFollow,
  type ParticipantSlots,
  type ResolveParticipantInRoomResult,
} from './encounterGenerator.js';
import { loadAvatarProgression } from './avatarProgressionService.js';
import {
  BASE_GAME_EXPANSION,
  encountersUntilTravel,
  TRAVEL_COOLDOWN_ENCOUNTERS,
  travelCost,
} from '@shared/travel.js';
import {
  ensureSlotEncounterSnapshots,
  seedAllSlotEncountersForRoom,
  snapshotForParticipant,
  syncActiveEncountersForRoom,
} from './roomEncounterSeeding.js';
import {
  loadAvatar,
} from './encounterPersistence.js';
import { getEncounterById, getEncounters, getExpansionById } from './gameData.js';
import {
  readYellowRedGemBalance,
  grantPlayerYellowRedGemsInTransaction,
  getPlayerUnlockedExpansions,
  loadPlayer,
  loadPlayerActiveAvatar,
  loadPlayerAvatars,
} from './playerService.js';
import {
  findActiveRoomIdForPlayer,
  findActiveRoomIdForPlayerAvatar,
  listActiveRoomIdsForPlayer,
  loadEncounterRoom,
  loadPendingInvitations,
  loadPlayerPresence,
  normalizeEncounterRoom,
  removeEncounterRoom,
  saveEncounterRoom,
  savePlayerPresence,
  saveRoomInvitation,
} from './roomPersistence.js';
import {
  recordHelpJoinedEvent,
  recordHelpRequestedEvent,
  recordRoomEncounterResolvedEvent,
  maybeRecordRoomEncounterStartedEvent,
  recordAdventureStartedEvent,
} from './roomGameEvents.js';
import { isPlayerRecentlyActive } from './playerInteractionService.js';
import {
  applyLoreGemOfferToRoom,
  ensureRoomLoreGemOffer,
  participantsEarnedRoomLoreGem,
  roomLoreGemActivatedForSnapshot,
  withEncounterLoreGemOffer,
} from './loreGemService.js';
import { grantTopRollGemInTransaction } from './topRollGem.js';
import {
  checkpointFromRoom,
  clearSoloCheckpointForAvatar,
  isSoloLeaderRoom,
  loadSoloRoomCheckpoint,
  type SoloRoomCheckpoint,
} from './soloRoomCheckpointService.js';

/**
 * Multiplayer room lifecycle (authoritative on server; clients poll GET /room/active).
 *
 * States: active_encounter → waiting_continue → advancing → active_encounter | system_event | closed
 * - choice: prepareParticipantOutcome → ready_to_continue; room may enter waiting_continue
 * - continue: continuePressed on continue targets; tickRoom commits + grantRoomLoreGemsOnCommit + advance
 * - host handoff: promoteHostAndReslot when leader leaves/dies/disconnects at encounter boundary
 */

export class RoomError extends Error {
  constructor(
    message: string,
    readonly statusCode: number = 400,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'RoomError';
  }
}

function readAvatarLifeStatus(avatar: AvatarDocument): NonNullable<AvatarDocument['status']> | 'active' {
  return avatar.status ?? 'active';
}

export function assertAvatarCanEnterRoom(avatar: AvatarDocument): void {
  const status = readAvatarLifeStatus(avatar);
  if (status === 'deceased') {
    throw new RoomError('Avatar is deceased', 403, 'AVATAR_DECEASED');
  }
  if (status === 'failed') {
    throw new RoomError('Avatar cannot enter a room while failed', 403, 'AVATAR_FAILED');
  }
  // An avatar plays only once it has chosen its skills (D-081).
  if (pendingSkillSelection(avatar)) {
    throw new RoomError('Choose your skills first', 409, 'SKILLS_NOT_CHOSEN');
  }
}

function nowMs(): number {
  return Date.now();
}

async function loadEncounterRoomFromTransaction(
  transaction: DocumentTransaction,
  roomId: string,
): Promise<EncounterRoom | null> {
  const room = await transaction.getEncounterRoom<EncounterRoom>(roomId);
  if (!room) {
    return null;
  }

  return normalizeEncounterRoom(room);
}

/** A solution set as submitted by the client: validated shape only; the resolver checks inventory. */
export interface ClientSolutionSet {
  picks: SolutionSetSlot[];
  diceFill: boolean;
}

export function parseClientSolutionSet(value: unknown, diceFillValue: unknown): ClientSolutionSet | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (
    !Array.isArray(value)
    || value.length === 0
    || value.length > SOLUTION_SET_PICKS_SANITY_LIMIT
    || !value.every(isSolutionSetSlot)
  ) {
    throw new RoomError('Invalid solution set', 400, 'INVALID_SOLUTION_SET');
  }
  return { picks: [...value], diceFill: diceFillValue === true };
}

export function clientActionToPlayerAction(
  action: EncounterAction,
  solutionSet?: ClientSolutionSet,
): PlayerEncounterAction {
  if (solutionSet && action !== 'dice') {
    if (solutionSet.picks[0] !== action) {
      throw new RoomError('Solution set does not start with the action', 400, 'INVALID_SOLUTION_SET');
    }
    return { ...clientActionToPlayerAction(action), picks: solutionSet.picks, diceFill: solutionSet.diceFill } as PlayerEncounterAction;
  }
  switch (action) {
    case 'A':
      return { type: 'primaryA' };
    case 'B':
      return { type: 'secondaryB' };
    case 'C':
      return { type: 'primaryC' };
    case 'D':
      return { type: 'secondaryD' };
    case 'dice':
      return { type: 'dice' };
    default:
      throw new RoomError('Invalid encounter action');
  }
}

function createParticipant(
  playerId: string,
  avatarId: string,
  slotIndex: number,
): RoomParticipant {
  const now = nowMs();
  return {
    playerId,
    avatarId,
    slotIndex,
    joinedAt: now,
    choiceState: 'choosing',
    focusState: 'none',
    continuePressed: false,
    lastInteractionAt: now,
  };
}

function createParticipantForRoomJoin(
  room: EncounterRoom,
  playerId: string,
  avatarId: string,
  slotIndex: number,
): RoomParticipant {
  const participant = createParticipant(playerId, avatarId, slotIndex);

  if (room.roomState !== 'system_event' || !room.systemEvent) {
    return participant;
  }

  const currentItem = room.systemEvent.queue[room.systemEvent.queueIndex];
  const actorPlayerId = currentItem?.actorPlayerId ?? room.systemEvent.lastEvent?.actorPlayerId;
  if (playerId === actorPlayerId) {
    return participant;
  }

  return {
    ...participant,
    choiceState: 'witnessing',
    preparedResult: undefined,
    preparedCommit: undefined,
    resolutionSummary: undefined,
    selectedAction: undefined,
    selectedSolutionId: undefined,
    continuePressed: false,
    focusState: 'none',
  };
}

function activeParticipants(room: EncounterRoom): RoomParticipant[] {
  return room.participants.filter((participant) => participant.choiceState !== 'disengaged');
}

/** Everyone still playing: only a fallen avatar (disengaged) is left out; nobody is set aside for being slow or away. */
function engagedParticipants(room: EncounterRoom): RoomParticipant[] {
  return activeParticipants(room);
}

function participantOutcomeSummary(
  participant: RoomParticipant,
): NonNullable<RoomParticipant['resolutionSummary']> | undefined {
  return participant.preparedResult ?? participant.resolutionSummary;
}

function canEnterWaitingContinue(room: EncounterRoom): boolean {
  const engaged = engagedParticipants(room);
  if (engaged.length === 0) {
    return false;
  }

  if (!engaged.every((participant) => participant.choiceState === 'ready_to_continue')) {
    return false;
  }

  return engaged.some((participant) => participant.preparedResult !== undefined);
}

/**
 * D-075 (Babuni, 2026-12-04): an open Lore always pauses the party, because
 * its gem goes to everyone. An open Inventory or Skillbook pauses it only
 * while that player is still choosing.
 */
const PAUSE_UNTIL_CHOSEN_FOCUS_STATES = new Set<ParticipantFocusState>([
  'inventory',
  'skillbook',
]);

export function participantBlocksAdvance(
  participant: Pick<RoomParticipant, 'focusState' | 'choiceState'>,
): boolean {
  if (participant.focusState === 'lore') {
    return true;
  }
  return PAUSE_UNTIL_CHOSEN_FOCUS_STATES.has(participant.focusState)
    // A set still being put together ('ready') is not a finished choice yet.
    && (participant.choiceState === 'choosing' || participant.choiceState === 'ready');
}

function canAdvanceRoom(room: EncounterRoom): boolean {
  const continueTargets = continueTargetsForRoom(room);
  if (continueTargets.some(participantBlocksAdvance)) {
    return false;
  }

  return continueTargets.every((participant) => participant.continuePressed);
}

function isPostSystemEventContinue(room: EncounterRoom): boolean {
  return room.systemEvent?.lastEvent !== undefined;
}

function continueTargetsForRoom(room: EncounterRoom): RoomParticipant[] {
  if (isPostSystemEventContinue(room)) {
    return engagedParticipants(room);
  }

  const awaitingContinue = engagedParticipants(room).filter(
    (participant) =>
      participant.choiceState === 'ready_to_continue' ||
      participant.choiceState === 'resolved',
  );
  return awaitingContinue.length > 0 ? awaitingContinue : engagedParticipants(room);
}

function sortParticipantsForSystemEventQueue(
  room: EncounterRoom,
  participants: RoomParticipant[],
): RoomParticipant[] {
  return [...participants].sort((left, right) => {
    const leftIsLeader = left.playerId === room.leaderPlayerId;
    const rightIsLeader = right.playerId === room.leaderPlayerId;

    if (leftIsLeader && !rightIsLeader) {
      return -1;
    }

    if (rightIsLeader && !leftIsLeader) {
      return 1;
    }

    return left.slotIndex - right.slotIndex;
  });
}

export function buildPendingSystemEventQueue(
  room: EncounterRoom,
  participants: RoomParticipant[],
  pendingLevelUpByPlayerId: ReadonlyMap<string, boolean> = new Map(),
): RoomSystemEventQueueItem[] {
  const sorted = sortParticipantsForSystemEventQueue(room, participants);
  const queue: RoomSystemEventQueueItem[] = [];

  for (const participant of sorted) {
    const summary = participantOutcomeSummary(participant);
    const pendingFromAvatar = pendingLevelUpByPlayerId.get(participant.playerId) === true;

    if (!summary && !pendingFromAvatar) {
      continue;
    }

    const leveledUp = summary?.leveledUp === true || pendingFromAvatar;
    const deathTriggered = summary?.deathTriggered === true;

    if (deathTriggered && leveledUp) {
      queue.push({
        actorPlayerId: participant.playerId,
        encounterId: DEATH_ENCOUNTER_NUMERIC_ID,
        chainedLevelUp: true,
      });
    } else if (deathTriggered) {
      queue.push({
        actorPlayerId: participant.playerId,
        encounterId: DEATH_ENCOUNTER_NUMERIC_ID,
      });
    } else if (pendingFromAvatar) {
      queue.push({
        actorPlayerId: participant.playerId,
        encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
      });
    }
  }

  return queue;
}

async function loadPendingLevelUpFlagsForParticipants(
  participants: RoomParticipant[],
  readProgression: (
    playerId: string,
    avatarId: string,
  ) => Promise<Partial<AvatarProgression> | null>,
): Promise<Map<string, boolean>> {
  const flags = new Map<string, boolean>();

  // One query at a time — readProgression may use a single transaction client.
  for (const participant of participants) {
    const progression = await readProgression(participant.playerId, participant.avatarId);
    if (progression?.pendingLevelUpRewards === true) {
      flags.set(participant.playerId, true);
    }
  }

  return flags;
}

function buildLineageFromRoomEncounter(room: EncounterRoom): RoomEncounterLineage {
  const snapshot = room.activeEncounterSnapshot;
  return {
    originEncounterId: snapshot.encounterId,
    originEncounterFollow: snapshot.encounterFollow,
    originRollOutcome: null,
    originSuccess: true,
  };
}

/**
 * D-081: a room standing on a level-up drawn before the avatar's skills
 * changed (the start-up conversion, a skill reset) offers choices that no
 * longer fit. For a participant who has not chosen yet, that slot's level-up
 * is drawn again, under the room's lock. Fitting choices stay (D-049).
 */
async function redrawStaleLevelUpChoices(room: EncounterRoom): Promise<EncounterRoom> {
  if (room.roomState !== 'system_event') {
    return room;
  }
  const stale = async (current: EncounterRoom): Promise<Map<number, EncounterSnapshot>> => {
    const redrawn = new Map<number, EncounterSnapshot>();
    for (const participant of current.participants) {
      const slot = current.slotEncounterSnapshots?.[participant.slotIndex];
      if (!slot || slot.encounterId !== LEVEL_UP_ENCOUNTER_NUMERIC_ID
        || participant.preparedResult) {
        continue;
      }
      const avatar = await loadAvatar(participant.playerId, participant.avatarId);
      if (avatar && levelUpChoicesStale(slot.levelUpChoiceIds, avatar)) {
        redrawn.set(participant.slotIndex, withPrecomputedSnapshotRewards(slot, avatar));
      }
    }
    return redrawn;
  };
  if ((await stale(room)).size === 0) {
    return room;
  }
  const updated = await withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!current || current.roomState !== 'system_event') {
      return current ?? room;
    }
    const redrawn = await stale(current);
    if (redrawn.size === 0) {
      return current;
    }
    const next: EncounterRoom = {
      ...current,
      slotEncounterSnapshots: current.slotEncounterSnapshots.map((slot, index) => redrawn.get(index) ?? slot) as EncounterRoom['slotEncounterSnapshots'],
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(next.roomId, next);
    return next;
  });
  if (updated && updated !== room) {
    await syncActiveEncountersForRoom(updated);
  }
  return updated ?? room;
}

async function reconcilePendingLevelUpForRoom(room: EncounterRoom): Promise<EncounterRoom> {
  if (room.roomState === 'system_event') {
    return redrawStaleLevelUpChoices(room);
  }
  if (room.roomState === 'closed') {
    return room;
  }

  const engaged = engagedParticipants(room);
  if (engaged.length === 0) {
    return room;
  }

  const pendingFlags = await loadPendingLevelUpFlagsForParticipants(
    engaged,
    (playerId, avatarId) => getProgression(playerId, avatarId),
  );

  const pendingQueue = buildPendingSystemEventQueue(room, room.participants, pendingFlags)
    .filter((item) => item.encounterId === LEVEL_UP_ENCOUNTER_NUMERIC_ID);

  if (pendingQueue.length === 0) {
    return room;
  }

  const reconciled = await withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!current || current.roomState === 'closed' || current.roomState === 'system_event') {
      return current ?? room;
    }

    const engagedNow = engagedParticipants(current);
    const flagsNow = await loadPendingLevelUpFlagsForParticipants(
      engagedNow,
      (playerId, avatarId) => transaction.getProgression(playerId, avatarId),
    );

    const queueNow = buildPendingSystemEventQueue(current, current.participants, flagsNow)
      .filter((item) => item.encounterId === LEVEL_UP_ENCOUNTER_NUMERIC_ID);

    if (queueNow.length === 0) {
      return current;
    }

    const lineage = current.systemEvent?.lineage ?? buildLineageFromRoomEncounter(current);
    return beginSystemEventInTransaction(transaction, current, queueNow, lineage, 0);
  });

  return reconciled ?? room;
}

function currentSystemEventQueueItem(
  room: EncounterRoom,
): RoomSystemEventQueueItem | undefined {
  return room.systemEvent?.queue[room.systemEvent.queueIndex];
}

function requireCurrentSystemEventActor(room: EncounterRoom, playerId: string): void {
  const currentItem = currentSystemEventQueueItem(room);

  if (!currentItem || currentItem.actorPlayerId !== playerId) {
    throw new RoomError('Witnesses cannot submit choices', 403, 'WITNESS_READONLY');
  }
}

function buildLineageFromResolve(
  originSnapshot: EncounterSnapshot,
  result: ResolveParticipantInRoomResult,
): RoomEncounterLineage {
  return {
    originEncounterId: originSnapshot.encounterId,
    originEncounterFollow: originSnapshot.encounterFollow,
    originRollOutcome: result.selectedRollOutcome,
    originSuccess: result.resolution.success,
    preparedEncounter: buildLineagePreparedEncounter(
      result.deathTriggered,
      result.eventContext.leveledUp,
    ),
  };
}

function systemEventKindForEncounterId(encounterId: number): 'level_up' | 'atranor' {
  return encounterId === LEVEL_UP_ENCOUNTER_NUMERIC_ID ? 'level_up' : 'atranor';
}

/** True when no other engaged adventurers are in the party (ghost/disengaged slots ignored). */
function isSoloPartyRoom(room: EncounterRoom): boolean {
  return engagedParticipants(room).length <= 1;
}

async function notifyAdventureStartedForJoin(room: EncounterRoom): Promise<void> {
  if (room.roomState === 'closed') {
    return;
  }

  await recordAdventureStartedEvent(room);
}

async function mergeExpansionsForPlayerIds(playerIds: string[]): Promise<number[]> {
  const merged = new Set<number>();

  for (const playerId of playerIds) {
    const expansions = await getPlayerUnlockedExpansions(playerId);
    for (const expansionId of expansions) {
      merged.add(expansionId);
    }
  }

  if (merged.size === 0) {
    merged.add(0);
  }

  return [...merged].sort((a, b) => a - b);
}

/** Encounter pool for a room is always the leader's unlocked expansions only. */
async function expansionsForRoomLeader(room: EncounterRoom): Promise<number[]> {
  return mergeExpansionsForPlayerIds([room.leaderPlayerId]);
}

function previousEncounterFromAvatar(avatar: AvatarDocument): EncounterData | null {
  const lastId = avatar.progression?.lastEncounterId;
  if (typeof lastId !== 'number' || lastId <= 0) {
    return null;
  }
  return getEncounterById(lastId) ?? null;
}

function resetParticipantsForNewEncounter(participants: RoomParticipant[]): RoomParticipant[] {
  const now = nowMs();
  return participants.map((participant) => ({
    ...participant,
    choiceState: participant.choiceState === 'disengaged' ? 'disengaged' as const : 'choosing' as const,
    focusState: 'none' as const,
    continuePressed: false,
    selectedAction: undefined,
    selectedSolutionId: undefined,
    resolutionSummary: undefined,
    preparedResult: undefined,
    preparedCommit: undefined,
    outcomeSnapshotId: undefined,
    loreGemCollected: undefined,
    setPicks: undefined,
    setDiceRolls: undefined,
    placedSolutions: undefined,
    lastInteractionAt: now,
  }));
}

function slotZeroParticipant(room: EncounterRoom): RoomParticipant | undefined {
  const atSlotZero = room.participants.find((participant) => participant.slotIndex === 0);
  if (atSlotZero) {
    return atSlotZero;
  }

  const sorted = [...room.participants].sort((left, right) => left.slotIndex - right.slotIndex);
  return sorted[0];
}

function getRoomNextEncounter(
  currentSnapshot: EncounterSnapshot,
  room: EncounterRoom,
  avoidEncounterIds: readonly number[] = [],
): EncounterData {
  const slotZero = slotZeroParticipant(room);
  const slotZeroSummary = slotZero ? participantOutcomeSummary(slotZero) : undefined;

  if (shouldUseEncounterFollow(currentSnapshot.encounterFollow, slotZeroSummary)) {
    const followUp = getEncounterById(currentSnapshot.encounterFollow);
    if (followUp) {
      return followUp;
    }
  }

  return selectNextEncounter({
    unlockedExpansions: room.mergedExpansions,
    currentExpansion: currentSnapshot.encounterExpansion,
    avoidEncounterIds,
  }, getEncounters());
}

async function setPresenceInRoom(playerId: string, roomId: string): Promise<void> {
  await savePlayerPresence({
    playerId,
    lastSeenAt: nowMs(),
    activeRoomId: roomId,
    state: 'in_room',
  });
}

async function clearPresenceRoom(playerId: string): Promise<void> {
  const existing = await loadPlayerPresence(playerId);
  await savePlayerPresence({
    playerId,
    lastSeenAt: nowMs(),
    activeRoomId: undefined,
    state: existing?.state === 'offline' ? 'offline' : 'online',
  });
}

async function markPlayerKickedFromParty(playerId: string, roomId: string): Promise<void> {
  await savePlayerPresence({
    playerId,
    lastSeenAt: nowMs(),
    activeRoomId: undefined,
    state: 'online',
    lastPartyEjection: {
      reason: 'kicked',
      at: nowMs(),
      roomId,
    },
  });
}

export async function consumePartyEjection(playerId: string): Promise<'kicked' | undefined> {
  const existing = await loadPlayerPresence(playerId);
  if (existing?.lastPartyEjection?.reason !== 'kicked') {
    return undefined;
  }

  await savePlayerPresence({
    ...existing,
    lastSeenAt: nowMs(),
    activeRoomId: undefined,
    lastPartyEjection: undefined,
    state: existing.state === 'offline' ? 'offline' : 'online',
  });
  return 'kicked';
}

export async function touchPlayerPresence(
  playerId: string,
  state: PlayerPresence['state'] = 'online',
): Promise<void> {
  const existing = await loadPlayerPresence(playerId);
  await savePlayerPresence({
    playerId,
    lastSeenAt: nowMs(),
    activeRoomId: existing?.activeRoomId,
    state: existing?.activeRoomId ? 'in_room' : state,
  });
}

function findParticipant(room: EncounterRoom, playerId: string): RoomParticipant | undefined {
  return room.participants.find((participant) => participant.playerId === playerId);
}

async function syncActiveEncountersInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<void> {
  for (const participant of room.participants) {
    if (participant.choiceState === 'disengaged') {
      continue;
    }

    await transaction.setActiveEncounter(
      participant.playerId,
      participant.avatarId,
      bindSnapshotToParticipant(
        room.slotEncounterSnapshots[participant.slotIndex],
        participant.playerId,
        participant.avatarId,
      ),
    );
  }
}

function promoteHostAndReslot(
  room: EncounterRoom,
  departingLeaderPlayerId: string,
): EncounterRoom {
  const remaining = room.participants
    .filter((participant) => participant.playerId !== departingLeaderPlayerId)
    .sort((left, right) => left.slotIndex - right.slotIndex);
  const nextParticipants = remaining.map((participant, slotIndex) => ({
    ...participant,
    slotIndex,
  }));
  const newLeaderId = nextParticipants[0]?.playerId ?? departingLeaderPlayerId;

  return {
    ...room,
    leaderPlayerId: newLeaderId,
    participants: nextParticipants,
    updatedAt: nowMs(),
  };
}

function ensurePromotedLeaderForAdvance(room: EncounterRoom): EncounterRoom {
  const leader = findParticipant(room, room.leaderPlayerId);
  if (leader && leader.choiceState !== 'disengaged') {
    return room;
  }

  if (engagedParticipants(room).length === 0) {
    return room;
  }

  return promoteHostAndReslot(room, room.leaderPlayerId);
}

function findOpenSlot(room: EncounterRoom): number | null {
  const usedSlots = new Set(room.participants.map((participant) => participant.slotIndex));
  for (let slotIndex = 1; slotIndex < MAX_PARTICIPANTS; slotIndex += 1) {
    if (!usedSlots.has(slotIndex) && room.slotStates[slotIndex] !== 'locked') {
      return slotIndex;
    }
  }
  return null;
}

function isEncounterActionReady(snapshot: EncounterSnapshot): boolean {
  const readyAt = snapshot.actionReadyAt
    ?? (snapshot.createdAt + ENCOUNTER_ACTION_ENABLE_DELAY_MS);
  return nowMs() >= readyAt;
}

async function findCurrentAvatarRoomId(playerId: string): Promise<string | null> {
  const activeAvatar = await loadPlayerActiveAvatar(playerId);
  const activeAvatarId = activeAvatar?.id;
  if (activeAvatarId) {
    const avatarScopedRoomId = await findActiveRoomIdForPlayerAvatar(playerId, activeAvatarId);
    if (avatarScopedRoomId) {
      return avatarScopedRoomId;
    }
  }

  return findActiveRoomIdForPlayer(playerId);
}

/** Death-disengaged participants should not block room advance. */
function withContinuePressedForDisengaged(
  participants: RoomParticipant[],
): RoomParticipant[] {
  return participants.map((participant) =>
    participant.choiceState === 'disengaged'
      ? { ...participant, continuePressed: true }
      : participant,
  );
}

/** Clears prior encounter outcome so only the actor's new system-event roll counts. */
export function participantsAtSystemEventStart(
  participants: RoomParticipant[],
  actorPlayerId: string,
): RoomParticipant[] {
  return participants.map((participant) => {
    if (participant.choiceState === 'disengaged') {
      return participant;
    }

    const clearedOutcome = {
      preparedResult: undefined,
      preparedCommit: undefined,
      resolutionSummary: undefined,
      selectedAction: undefined,
      selectedSolutionId: undefined,
      continuePressed: false,
      focusState: 'none' as const,
      // The failed encounter's hovering dice and locked picks belong to that
      // encounter. Atranor and a level-up start clean.
      setPicks: undefined,
      setDiceRolls: undefined,
      placedSolutions: undefined,
    };

    if (participant.playerId === actorPlayerId) {
      return {
        ...participant,
        ...clearedOutcome,
        choiceState: 'choosing' as const,
      };
    }

    return {
      ...participant,
      ...clearedOutcome,
      choiceState: 'witnessing' as const,
    };
  });
}

async function beginSystemEventInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  queue: RoomSystemEventQueueItem[],
  lineage: RoomEncounterLineage,
  queueIndex: number,
): Promise<EncounterRoom> {
  const item = queue[queueIndex];
  if (!item) {
    throw new RoomError('System event queue is empty', 500, 'SYSTEM_EVENT_QUEUE_EMPTY');
  }

  const actor = findParticipant(room, item.actorPlayerId);
  if (!actor) {
    throw new RoomError('System event actor not found', 404, 'SYSTEM_EVENT_ACTOR_NOT_FOUND');
  }

  const systemEncounter = getEncounterById(item.encounterId);
  if (!systemEncounter) {
    throw new RoomError('System encounter not found', 500, 'SYSTEM_ENCOUNTER_NOT_FOUND');
  }

  const prepared = preparedSystemEncounter(item.encounterId);

  const participants = participantsAtSystemEventStart(room.participants, item.actorPlayerId);

  const draftRoom: EncounterRoom = {
    ...room,
    participants,
    updatedAt: nowMs(),
  };
  let seededRoom = await seedAllSlotEncountersForRoom(
    draftRoom,
    systemEncounter,
    prepared,
    // Atranor and Level Up never appear rare (D-078).
    NORMAL_APPEARANCE,
  );
  const shellWithLore = withEncounterLoreGemOffer(seededRoom.activeEncounterSnapshot, nowMs());
  if (shellWithLore.loreGemOffer) {
    seededRoom = applyLoreGemOfferToRoom(seededRoom, shellWithLore.loreGemOffer);
  }

  const systemEventRoom: EncounterRoom = {
    ...seededRoom,
    roomState: 'system_event',
    systemEvent: {
      queue,
      queueIndex,
      lineage,
    },
    updatedAt: nowMs(),
  };

  await transaction.setEncounterRoom(room.roomId, systemEventRoom);
  await syncActiveEncountersInTransaction(transaction, systemEventRoom);

  return systemEventRoom;
}

function isActiveSystemEventActor(
  room: EncounterRoom,
  actorPlayerId: string,
): boolean {
  const actor = findParticipant(room, actorPlayerId);
  return !!actor && actor.choiceState !== 'disengaged';
}

function isSystemEventActorUnavailable(
  room: EncounterRoom,
  actorPlayerId: string,
): boolean {
  return !isActiveSystemEventActor(room, actorPlayerId);
}

function filterSystemEventQueueForActiveActors(
  room: EncounterRoom,
  queue: RoomSystemEventQueueItem[],
): RoomSystemEventQueueItem[] {
  return queue.filter((item) => isActiveSystemEventActor(room, item.actorPlayerId));
}

function isCurrentSystemEventStillValid(room: EncounterRoom): boolean {
  if (room.roomState !== 'system_event' || !room.systemEvent) {
    return false;
  }

  const currentItem = room.systemEvent.queue[room.systemEvent.queueIndex];
  if (!currentItem || !isActiveSystemEventActor(room, currentItem.actorPlayerId)) {
    return false;
  }

  return filterSystemEventQueueForActiveActors(room, room.systemEvent.queue).some(
    (item) =>
      item.actorPlayerId === currentItem.actorPlayerId &&
      item.encounterId === currentItem.encounterId &&
      item.chainedLevelUp === currentItem.chainedLevelUp,
  );
}

async function advanceSystemEventQueueInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  queue: RoomSystemEventQueueItem[],
  lineage: RoomEncounterLineage,
  queueIndex: number,
): Promise<EncounterRoom> {
  const remainingQueue = filterSystemEventQueueForActiveActors(
    room,
    queue.slice(queueIndex),
  );

  if (remainingQueue.length === 0) {
    return completeSystemEventQueueAfterActorSkipInTransaction(transaction, room, lineage);
  }

  return beginSystemEventInTransaction(
    transaction,
    room,
    remainingQueue,
    lineage,
    0,
  );
}

async function completeSystemEventQueueAfterActorSkipInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  lineage: RoomEncounterLineage,
): Promise<EncounterRoom> {
  const now = nowMs();
  const participants = withContinuePressedForDisengaged(
    room.participants.map((participant) => {
      if (participant.choiceState === 'disengaged') {
        return participant;
      }

      return {
        ...participant,
        choiceState: 'resolved' as const,
        continuePressed: true,
        focusState: 'none' as const,
      };
    }),
  );

  const completedRoom: EncounterRoom = {
    ...room,
    participants,
    roomState: 'waiting_continue',
    systemEvent: {
      queue: [],
      queueIndex: 0,
      lineage,
    },
    updatedAt: now,
  };

  await transaction.setEncounterRoom(room.roomId, completedRoom);
  return completedRoom;
}

async function reconcileWaitingContinueAfterParticipantDeparture(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<EncounterRoom> {
  if (room.roomState !== 'waiting_continue' && room.roomState !== 'advancing') {
    return room;
  }

  let working = room;
  if (working.roomState === 'advancing') {
    working = {
      ...working,
      roomState: 'waiting_continue',
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(working.roomId, working);
  }

  if (working.roomState === 'waiting_continue' && canAdvanceRoom(working)) {
    const advanced = await advanceWaitingRoomInTransaction(transaction, working);
    if (advanced) {
      return advanced;
    }
  }

  return working;
}

async function reconcileSystemEventIfActorUnavailableInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<EncounterRoom> {
  if (room.roomState !== 'system_event' || !room.systemEvent) {
    return room;
  }

  if (isCurrentSystemEventStillValid(room)) {
    return room;
  }

  const { lineage } = room.systemEvent;
  const filteredQueue = filterSystemEventQueueForActiveActors(
    room,
    room.systemEvent.queue,
  );

  let working: EncounterRoom;

  if (filteredQueue.length === 0) {
    working = await completeSystemEventQueueAfterActorSkipInTransaction(
      transaction,
      room,
      lineage,
    );
  } else {
    working = await beginSystemEventInTransaction(
      transaction,
      room,
      filteredQueue,
      lineage,
      0,
    );
  }

  if (working.roomState === 'waiting_continue' && canAdvanceRoom(working)) {
    const advanced = await advanceWaitingRoomInTransaction(transaction, working);
    if (advanced) {
      working = advanced;
    }
  }

  return working;
}

async function reconcileSystemEventForPoll(room: EncounterRoom): Promise<EncounterRoom> {
  if (room.roomState !== 'system_event' || !room.systemEvent) {
    return room;
  }

  const item = room.systemEvent.queue[room.systemEvent.queueIndex];
  if (!item || !isSystemEventActorUnavailable(room, item.actorPlayerId)) {
    return room;
  }

  const reconciled = await withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!current) {
      return null;
    }

    return reconcileSystemEventIfActorUnavailableInTransaction(transaction, current);
  });

  if (!reconciled || reconciled.roomState === 'closed') {
    return reconciled ?? room;
  }

  await syncActiveEncountersForRoom(reconciled);
  return reconciled;
}

function participantSummaryFromResolve(
  result: ResolveParticipantInRoomResult,
): NonNullable<RoomParticipant['resolutionSummary']> {
  return preparedResultFromResolve(result);
}

function withRoomLoreGemOnResolutionSummary(
  room: EncounterRoom,
  participant: RoomParticipant,
  summary: ParticipantPreparedResult,
): ParticipantPreparedResult {
  if (participant.choiceState === 'disengaged') {
    return summary;
  }

  const snapshotId = room.activeEncounterSnapshot.snapshotId;
  if (!roomLoreGemActivatedForSnapshot(room, snapshotId)
    || participant.loreGemCollected !== true) {
    return summary;
  }

  return { ...summary, loreGemGranted: true };
}

function applyRoomXpBonusToCommitBundle(
  preparedCommit: NonNullable<RoomParticipant['preparedCommit']>,
  activeParticipantCount: number,
): NonNullable<RoomParticipant['preparedCommit']> {
  const bonusExperience = Math.max(0, activeParticipantCount);
  if (bonusExperience <= 0 || preparedCommit.frozen) {
    return preparedCommit;
  }

  const adjustedProgression = applyExperience(preparedCommit.nextProgression, bonusExperience);
  const leveledUpWithBonus = adjustedProgression.level > preparedCommit.nextProgression.level
    || preparedCommit.eventContext.leveledUp;

  return {
    ...preparedCommit,
    gainedExperience: preparedCommit.gainedExperience + bonusExperience,
    eventContext: {
      ...preparedCommit.eventContext,
      leveledUp: leveledUpWithBonus,
    },
    nextProgression: adjustedProgression,
    updatedAvatar: {
      ...preparedCommit.updatedAvatar,
      level: adjustedProgression.level,
      experience: adjustedProgression.experience,
    },
  };
}

function participantHasCommittableLeaveOutcome(
  room: EncounterRoom,
  participant: RoomParticipant,
): boolean {
  if (!participant.preparedCommit || !participant.selectedAction) {
    return false;
  }

  if (participant.choiceState !== 'ready_to_continue') {
    return false;
  }

  if (room.roomState === 'system_event') {
    const currentItem = currentSystemEventQueueItem(room);
    return currentItem?.actorPlayerId === participant.playerId;
  }

  return true;
}

/**
 * `deferSystemEvent`: the player stays listed in the room (a paused solo room,
 * or only "away"), so a system event must not be committed here. Committing it
 * on this side path left the room on the event, and the player could play it
 * again on return, with its rewards granted twice. The caller resolves it
 * afterwards through the normal path instead (`resolveSystemEventLeftByActor`).
 */
interface LeaveCommitOptions {
  deferSystemEvent?: boolean;
}

async function commitParticipantOutcomeOnLeave(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  participant: RoomParticipant,
  options: LeaveCommitOptions = {},
): Promise<RoomParticipant> {
  if (!participantHasCommittableLeaveOutcome(room, participant)) {
    return participant;
  }
  if (options.deferSystemEvent && room.roomState === 'system_event') {
    return participant;
  }

  const activeParticipantCount = activeParticipants(room).length;
  const commitBundle = applyRoomXpBonusToCommitBundle(
    participant.preparedCommit!,
    activeParticipantCount,
  );
  const result = await commitPreparedOutcome(
    transaction,
    participant.playerId,
    participant.avatarId,
    commitBundle,
  );
  const summary = withRoomLoreGemOnResolutionSummary(
    room,
    participant,
    participantSummaryFromResolve(result),
  );
  await grantTopRollGemInTransaction(
    transaction,
    participant.playerId,
    summary.selectedRoll,
    room.activeEncounterSnapshot.snapshotId,
  );

  return {
    ...participant,
    choiceState: result.avatarDied ? 'disengaged' as const : 'resolved' as const,
    resolutionSummary: summary,
    preparedResult: undefined,
    preparedCommit: undefined,
    outcomeSnapshotId: undefined,
    continuePressed: true,
    loreGemCollected: summary.loreGemGranted === true ? true : participant.loreGemCollected,
  };
}

async function applyLeaveCommitToParticipantInRoom(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  playerId: string,
  options: LeaveCommitOptions = {},
): Promise<EncounterRoom> {
  const participant = findParticipant(room, playerId);
  if (!participant) {
    return room;
  }

  const committed = await commitParticipantOutcomeOnLeave(transaction, room, participant, options);
  if (committed === participant) {
    return room;
  }

  const updated: EncounterRoom = {
    ...room,
    participants: room.participants.map((entry) =>
      entry.playerId === playerId ? committed : entry,
    ),
    updatedAt: nowMs(),
  };
  await transaction.setEncounterRoom(room.roomId, updated);
  return updated;
}

async function finalizeParticipantLeaveChoiceInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  playerId: string,
  options: LeaveCommitOptions = {},
): Promise<EncounterRoom> {
  let working = await applyLeaveCommitToParticipantInRoom(transaction, room, playerId, options);
  const participant = findParticipant(working, playerId);
  if (!participant) {
    return working;
  }

  const shouldPressContinue =
    participant.choiceState === 'ready_to_continue' ||
    participant.choiceState === 'resolved' ||
    participantHasCommittableLeaveOutcome(working, participant);

  if (shouldPressContinue) {
    working = {
      ...working,
      participants: working.participants.map((entry) =>
        entry.playerId === playerId
          ? { ...entry, continuePressed: true, focusState: 'none' as const }
          : entry,
      ),
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(working.roomId, working);
  }

  if (working.roomState === 'waiting_continue' || working.roomState === 'advancing') {
    return reconcileWaitingContinueAfterParticipantDeparture(transaction, working);
  }

  return working;
}

async function reconcileRoomAfterParticipantDepartureInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<EncounterRoom> {
  let working = await reconcileSystemEventIfActorUnavailableInTransaction(transaction, room);
  working = await reconcileWaitingContinueAfterParticipantDeparture(transaction, working);
  return working;
}

async function syncRoomAfterParticipantDeparture(room: EncounterRoom): Promise<void> {
  if (room.roomState === 'closed') {
    return;
  }

  await syncActiveEncountersForRoom(room);
}

async function grantRoomLoreGemsOnCommit(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<void> {
  const snapshotId = room.activeEncounterSnapshot.snapshotId;
  const recipients = participantsEarnedRoomLoreGem(room, snapshotId);

  for (const participant of recipients) {
    const claimKey = `${snapshotId}:${participant.playerId}`;
    await grantPlayerYellowRedGemsInTransaction(transaction, participant.playerId, 1, claimKey);
  }
}

/**
 * The next encounter begins for this avatar (D-085): its waiting equipment
 * changes become active, on the locked rows. Called where the next encounter
 * is committed: after Continue, a new room, joining a room, travel.
 */
async function activatePendingEquipmentInTransaction(
  transaction: DocumentTransaction,
  playerId: string,
  avatarId: string,
): Promise<void> {
  const inventory = await transaction.getInventory<AvatarInventory>(playerId, avatarId);
  if (!inventory) {
    return;
  }
  const next = activatePendingEquipmentState(inventory);
  if (next === inventory) {
    return;
  }
  await transaction.setInventory(playerId, avatarId, next as never);
  await transaction.setAvatar(playerId, avatarId, { inventory: next } as never, { merge: true });
}

async function commitPreparedResultsForRoom(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<{
  participants: RoomParticipant[];
  commits: Map<string, ResolveParticipantInRoomResult>;
}> {
  const activeParticipantCount = activeParticipants(room).length;
  let nextParticipants = [...room.participants];
  const commits = new Map<string, ResolveParticipantInRoomResult>();

  for (const participant of room.participants) {
    if (participant.choiceState === 'disengaged') {
      continue;
    }

    if (participant.preparedCommit && participant.selectedAction) {
      const commitBundle = applyRoomXpBonusToCommitBundle(
        participant.preparedCommit,
        activeParticipantCount,
      );
      const result = await commitPreparedOutcome(
        transaction,
        participant.playerId,
        participant.avatarId,
        commitBundle,
      );
      commits.set(participant.playerId, result);

      const summary = withRoomLoreGemOnResolutionSummary(
        room,
        participant,
        participantSummaryFromResolve(result),
      );
      await grantTopRollGemInTransaction(
        transaction,
        participant.playerId,
        summary.selectedRoll,
        room.activeEncounterSnapshot.snapshotId,
      );
      nextParticipants = nextParticipants.map((entry) =>
        entry.playerId === participant.playerId
          ? {
              ...entry,
              choiceState: result.avatarDied ? 'disengaged' as const : entry.choiceState,
              resolutionSummary: summary,
              preparedResult: undefined,
              preparedCommit: undefined,
              outcomeSnapshotId: undefined,
              loreGemCollected: summary.loreGemGranted === true ? true : entry.loreGemCollected,
            }
          : entry,
      );
    }
  }

  return { participants: nextParticipants, commits };
}

async function advanceWaitingRoomInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
): Promise<EncounterRoom | null> {
  const roomId = room.roomId;
  if (room.roomState !== 'waiting_continue' || !canAdvanceRoom(room)) {
    return room;
  }

  const now = nowMs();
  const advancingRoom: EncounterRoom = {
    ...room,
    roomState: 'advancing',
    advanceStartedAt: room.advanceStartedAt ?? now,
    updatedAt: now,
  };
  await transaction.setEncounterRoom(roomId, advancingRoom);

  const commitResult = await commitPreparedResultsForRoom(transaction, advancingRoom);
  const committedRoom: EncounterRoom = {
    ...advancingRoom,
    participants: commitResult.participants,
  };

  await grantRoomLoreGemsOnCommit(transaction, committedRoom);

  return advanceRoomAfterCommit(
    transaction,
    committedRoom,
    commitResult.participants,
    commitResult.commits,
  );
}

async function advanceRoomAfterCommit(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  committedParticipants: RoomParticipant[],
  commits: Map<string, ResolveParticipantInRoomResult>,
): Promise<EncounterRoom> {
  const roomId = room.roomId;
  let roomForAdvance = ensurePromotedLeaderForAdvance({
    ...room,
    participants: committedParticipants,
  });
  const committedAfterPromotion = roomForAdvance.participants;
  const participants = engagedParticipants(roomForAdvance);
  if (participants.length === 0) {
    const closed: EncounterRoom = {
      ...roomForAdvance,
      participants: committedAfterPromotion,
      roomState: 'closed',
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(roomId, closed);
    return closed;
  }

  // The encounter is over: equipment changes made during it become active (D-085).
  for (const participant of participants) {
    await activatePendingEquipmentInTransaction(transaction, participant.playerId, participant.avatarId);
  }

  const pendingFlags = await loadPendingLevelUpFlagsForParticipants(
    committedAfterPromotion,
    (playerId, avatarId) => transaction.getProgression(playerId, avatarId),
  );
  const pendingQueue = buildPendingSystemEventQueue(
    roomForAdvance,
    committedAfterPromotion,
    pendingFlags,
  );
  if (pendingQueue.length > 0) {
    const firstItem = pendingQueue[0]!;
    const actorResult = commits.get(firstItem.actorPlayerId);
    const lineage = actorResult
      ? buildLineageFromResolve(room.activeEncounterSnapshot, actorResult)
      : buildLineageFromRoomEncounter(roomForAdvance);
    const resolvedParticipantsRoom: EncounterRoom = {
      ...roomForAdvance,
      participants: committedAfterPromotion,
      updatedAt: nowMs(),
    };

    return beginSystemEventInTransaction(
      transaction,
      resolvedParticipantsRoom,
      pendingQueue,
      lineage,
      0,
    );
  }

  const lineage = roomForAdvance.systemEvent?.lineage;
  const lastEncounterId = lineage?.originEncounterId ?? roomForAdvance.activeEncounterSnapshot.encounterId;
  // The encounter just finished joins the recent list; none of those is drawn next.
  const recentEncounterIds = recentAfter(roomForAdvance.recentEncounterIds, lastEncounterId);

  let nextEncounter: EncounterData;
  let preparedEncounter: ReturnType<typeof prepareNextEncounter>;
  if (lineage) {
    const resolved = resolveNextEncounterForRoom(lineage, roomForAdvance.mergedExpansions, recentEncounterIds);
    nextEncounter = resolved.encounter;
    preparedEncounter = resolved.prepared;
  } else {
    nextEncounter = getRoomNextEncounter(roomForAdvance.activeEncounterSnapshot, {
      ...roomForAdvance,
      participants: committedAfterPromotion,
    }, recentEncounterIds);
    preparedEncounter = prepareNextEncounter(nextEncounter, roomForAdvance.mergedExpansions);
  }

  const advanceDraft: EncounterRoom = {
    ...roomForAdvance,
    lastEncounterId,
    recentEncounterIds,
    helpCalledSnapshotId: undefined,
    systemEvent: undefined,
    loreGemActivated: undefined,
    loreGemActivatedSnapshotId: undefined,
    advanceStartedAt: undefined,
    participants: resetParticipantsForNewEncounter(committedAfterPromotion),
    roomState: 'active_encounter',
    updatedAt: nowMs(),
  };
  const advanced = await seedAllSlotEncountersForRoom(
    advanceDraft,
    nextEncounter,
    preparedEncounter,
    rollEncounterAppearance(nextEncounter.mEncounterID),
  );

  await transaction.setEncounterRoom(roomId, advanced);
  await syncActiveEncountersInTransaction(transaction, advanced);

  return advanced;
}

/**
 * A room still choosing although every engaged participant is already past
 * choosing (ready to continue, or resolved). Older releases left solo rooms in
 * this state, where Continue is refused and nothing moves again (found
 * 2026-11-18 with the bot adventurers, stuck since 12 and 16 November).
 */
export function isStrandedActiveEncounter(room: EncounterRoom): boolean {
  if (room.roomState !== 'active_encounter') {
    return false;
  }
  const engaged = engagedParticipants(room);
  return engaged.length > 0 && engaged.every(
    (participant) =>
      participant.choiceState === 'ready_to_continue' || participant.choiceState === 'resolved',
  );
}

/** Move a stranded room on to waiting_continue, where Continue works again. */
async function releaseStrandedActiveEncounter(roomId: string): Promise<EncounterRoom | null> {
  return withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!current || !isStrandedActiveEncounter(current)) {
      return current;
    }
    const released: EncounterRoom = {
      ...current,
      roomState: 'waiting_continue',
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(roomId, released);
    return released;
  });
}

export async function tickRoom(room: EncounterRoom): Promise<EncounterRoom> {
  let working = room;

  if (isStrandedActiveEncounter(working)) {
    working = (await releaseStrandedActiveEncounter(working.roomId)) ?? working;
  }

  if (working.roomState === 'waiting_continue' && !canAdvanceRoom(working)) {
    return working;
  }

  if (working.roomState !== 'waiting_continue' && working.roomState !== 'advancing') {
    return working;
  }

  const roomId = working.roomId;
  const previousSnapshotId = working.activeEncounterSnapshot.snapshotId;
  const advanced = await withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!current) {
      return null;
    }

    if (current.roomState === 'advancing') {
      const resumed: EncounterRoom = {
        ...current,
        roomState: 'waiting_continue',
        updatedAt: nowMs(),
      };
      await transaction.setEncounterRoom(roomId, resumed);
      if (!canAdvanceRoom(resumed)) {
        return resumed;
      }
      return advanceWaitingRoomInTransaction(transaction, resumed);
    }

    if (current.roomState !== 'waiting_continue' || !canAdvanceRoom(current)) {
      return current;
    }

    return advanceWaitingRoomInTransaction(transaction, current);
  });

  const result = advanced ?? working;
  if (
    advanced
    && advanced.roomState === 'active_encounter'
    && advanced.activeEncounterSnapshot.snapshotId !== previousSnapshotId
  ) {
    await maybeRecordRoomEncounterStartedEvent(advanced);
  }

  return result;
}

async function tickRoomById(roomId: string): Promise<EncounterRoom | null> {
  const room = await loadEncounterRoom(roomId);
  if (!room) {
    return null;
  }
  return tickRoom(room);
}

/**
 * After a player who stays listed in the room left or went away with a choice
 * made in their own system event: resolve it exactly like Continue does, once,
 * and move the room past it.
 */
async function resolveSystemEventLeftByActor(roomId: string, playerId: string): Promise<void> {
  const room = await loadEncounterRoom(roomId);
  if (!room || room.roomState !== 'system_event') {
    return;
  }
  const item = currentSystemEventQueueItem(room);
  const actor = findParticipant(room, playerId);
  if (
    item?.actorPlayerId !== playerId
    || actor?.choiceState !== 'ready_to_continue'
    || !actor.selectedAction
  ) {
    return;
  }
  // Level-up (D-049): stepping away (a refresh, a paused solo room) keeps an
  // open reward choice waiting for the player's return instead of taking one.
  if (levelUpChoicePending(actor)) {
    return;
  }
  const resolved = await tryResolveSystemEventIfReady(roomId);
  if (
    resolved
    && (
      resolved.roomState === 'waiting_continue'
      || resolved.roomState === 'active_encounter'
      || resolved.roomState === 'system_event'
    )
  ) {
    await recordRoomEncounterResolvedEvent(resolved);
  }
}

async function tryResolveSystemEventIfReady(roomId: string): Promise<EncounterRoom | null> {
  return withDocumentTransaction(async (transaction) => {
    const room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState !== 'system_event' || !room.systemEvent) {
      return room;
    }

    const { queue, queueIndex, lineage } = room.systemEvent;
    const item = queue[queueIndex];
    if (!item) {
      return room;
    }

    const actor = findParticipant(room, item.actorPlayerId);
    if (
      !actor ||
      !actor.selectedAction ||
      actor.choiceState !== 'ready_to_continue'
    ) {
      return room;
    }

    const storedSnapshot = snapshotForParticipant(room, actor);
    const resolutionSnapshot = actor.preparedCommit
      ? storedSnapshot
      : replaceLegacyPercentRolls(storedSnapshot);
    const roomForResolve: EncounterRoom = resolutionSnapshot === storedSnapshot
      ? room
      : {
          ...room,
          slotEncounterSnapshots: room.slotEncounterSnapshots.map((snapshot, index) => (
            index === actor.slotIndex ? resolutionSnapshot : snapshot
          )) as EncounterRoom['slotEncounterSnapshots'],
        };
    const result = actor.preparedCommit
      ? await commitPreparedOutcome(
        transaction,
        actor.playerId,
        actor.avatarId,
        actor.preparedCommit,
      )
      : await resolveParticipantInRoom(
        transaction,
        actor.playerId,
        actor.avatarId,
        resolutionSnapshot,
        actor.selectedAction,
        participantSlots(actor),
      );

    const actorSummary = participantSummaryFromResolve(result);
    await grantTopRollGemInTransaction(
      transaction,
      actor.playerId,
      actorSummary.selectedRoll,
      resolutionSnapshot.snapshotId,
      item.encounterId,
    );
    const now = nowMs();
    const deathEncounterChainedLevelUp =
      item.chainedLevelUp === true
      && room.activeEncounterSnapshot.encounterId === DEATH_ENCOUNTER_NUMERIC_ID;
    const actorDied = result.avatarDied;

    let nextParticipants = room.participants.map((entry) =>
      entry.playerId === actor.playerId
        ? {
            ...entry,
            choiceState: actorDied
              ? (isSoloPartyRoom(room) ? 'resolved' as const : 'disengaged' as const)
              : 'resolved' as const,
            resolutionSummary: actorSummary,
            preparedResult: undefined,
            preparedCommit: undefined,
            outcomeSnapshotId: undefined,
            continuePressed: actorDied && isSoloPartyRoom(room) ? true : entry.continuePressed,
          }
        : entry,
    );

    let workingRoom: EncounterRoom = {
      ...roomForResolve,
      participants: nextParticipants,
      updatedAt: now,
    };

    if (deathEncounterChainedLevelUp && !actorDied) {
      const nextQueue: RoomSystemEventQueueItem[] = [
        {
          actorPlayerId: item.actorPlayerId,
          encounterId: LEVEL_UP_ENCOUNTER_NUMERIC_ID,
        },
        ...filterSystemEventQueueForActiveActors(
          workingRoom,
          queue.slice(queueIndex + 1),
        ),
      ];
      return beginSystemEventInTransaction(
        transaction,
        workingRoom,
        nextQueue,
        lineage,
        0,
      );
    }

    const nextIndex = queueIndex + 1;
    if (nextIndex < queue.length) {
      return advanceSystemEventQueueInTransaction(
        transaction,
        workingRoom,
        queue,
        lineage,
        nextIndex,
      );
    }

    const kind = systemEventKindForEncounterId(room.activeEncounterSnapshot.encounterId);
    if (!actorSummary) {
      throw new RoomError('System event actor summary missing', 500, 'SYSTEM_EVENT_SUMMARY_MISSING');
    }

    const completedParticipants = workingRoom.participants.map((participant) => {
      if (participant.choiceState === 'disengaged') {
        return participant;
      }

      const isActor = participant.playerId === item.actorPlayerId;

      return {
        ...participant,
        choiceState: 'resolved' as const,
        continuePressed: isActor,
        focusState: 'none' as const,
      };
    });

    let completedRoom: EncounterRoom = {
      ...workingRoom,
      participants: completedParticipants,
      roomState: 'waiting_continue',
      systemEvent: {
        queue: [],
        queueIndex: 0,
        lineage,
        lastEvent: {
          kind,
          actorPlayerId: item.actorPlayerId,
          resolutionSummary: actorSummary,
        },
      },
      updatedAt: now,
    };

    if (canAdvanceRoom(completedRoom)) {
      const advanced = await advanceWaitingRoomInTransaction(transaction, completedRoom);
      if (advanced) {
        completedRoom = advanced;
      }
    }

    await transaction.setEncounterRoom(roomId, completedRoom);
    return completedRoom;
  });
}

async function applyParticipantPrepare(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  playerId: string,
  playerAction: PlayerEncounterAction,
  solutionId: number | undefined,
  now: number,
  options: { levelUpChoiceId?: number } = {},
): Promise<EncounterRoom> {
  const participant = findParticipant(room, playerId);
  if (!participant || participant.choiceState === 'disengaged') {
    throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
  }

  if (room.roomState === 'system_event') {
    requireCurrentSystemEventActor(room, playerId);
  }

  const storedSnapshot = snapshotForParticipant(room, participant);
  const resolutionSnapshot = replaceLegacyPercentRolls(storedSnapshot);
  const roomWithFaces: EncounterRoom = resolutionSnapshot === storedSnapshot
    ? room
    : {
        ...room,
        slotEncounterSnapshots: room.slotEncounterSnapshots.map((snapshot, index) => (
          index === participant.slotIndex ? resolutionSnapshot : snapshot
        )) as EncounterRoom['slotEncounterSnapshots'],
      };
  const prepared = await prepareParticipantOutcome(
    transaction,
    playerId,
    participant.avatarId,
    resolutionSnapshot,
    playerAction,
    { ...options, slots: participantSlots(participant) },
  );

  let nextParticipants = room.participants.map((entry) =>
    entry.playerId === playerId
      ? {
          ...entry,
          choiceState: 'ready_to_continue' as const,
          selectedAction: playerAction,
          selectedSolutionId: solutionId,
          preparedResult: withRoomLoreGemOnResolutionSummary(
            room,
            participant,
            prepared.preparedResult,
          ),
          preparedCommit: prepared.preparedCommit,
          outcomeSnapshotId: resolutionSnapshot.snapshotId,
          resolutionSummary: undefined,
          lastInteractionAt: now,
        }
      : entry,
  );

  const canWait = canEnterWaitingContinue({ ...roomWithFaces, participants: nextParticipants });
  const nextRoomState = canWait && roomWithFaces.roomState !== 'system_event'
    ? 'waiting_continue'
    : roomWithFaces.roomState;

  const workingRoom: EncounterRoom = {
    ...roomWithFaces,
    participants: nextParticipants,
    roomState: nextRoomState,
    updatedAt: now,
  };

  await transaction.setEncounterRoom(room.roomId, workingRoom);
  return workingRoom;
}

export type RoomLeaveMode = 'depart';

function shouldRemoveParticipantOnLeave(
  participant: RoomParticipant,
  playerId: string,
  avatarId?: string,
): boolean {
  if (participant.playerId !== playerId) {
    return false;
  }

  return !avatarId || participant.avatarId === avatarId;
}

export async function leaveRoomById(
  playerId: string,
  roomId: string,
  options: { mode?: RoomLeaveMode; avatarId?: string } = {},
): Promise<void> {
  type LeaveResult =
    | { type: 'absent' }
    | { type: 'clear_only'; playerId: string }
    | { type: 'solo_away'; playerId: string; room: EncounterRoom }
    | { type: 'leader_left'; departingPlayerId: string; room: EncounterRoom }
    | { type: 'departed'; departingPlayerId: string; room: EncounterRoom };

  const result = await withDocumentTransaction(async (transaction): Promise<LeaveResult> => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState === 'closed') {
      return { type: 'clear_only', playerId };
    }

    if (!findParticipant(room, playerId)) {
      return { type: 'absent' };
    }

    // In a solo room the player stays listed (the room only pauses).
    const staysListed = isSoloLeaderRoom(room);
    room = await finalizeParticipantLeaveChoiceInTransaction(transaction, room, playerId, {
      deferSystemEvent: staysListed,
    });

    if (isSoloLeaderRoom(room)) {
      await transaction.setEncounterRoom(roomId, room);
      return { type: 'solo_away', playerId, room };
    }

    const remaining = room.participants.filter(
      (participant) => !shouldRemoveParticipantOnLeave(participant, playerId, options.avatarId),
    );

    let working: EncounterRoom = {
      ...room,
      participants: remaining,
      updatedAt: nowMs(),
    };

    if (!remaining.some((participant) => participant.playerId === room.leaderPlayerId)) {
      working = promoteHostAndReslot(working, room.leaderPlayerId);
    }

    working = await reconcileRoomAfterParticipantDepartureInTransaction(transaction, working);
    await transaction.setEncounterRoom(roomId, working);

    if (playerId === room.leaderPlayerId && working.leaderPlayerId !== playerId) {
      return { type: 'leader_left', departingPlayerId: playerId, room: working };
    }

    return { type: 'departed', departingPlayerId: playerId, room: working };
  });

  if (result.type === 'clear_only') {
    await clearPresenceRoom(result.playerId);
    return;
  }

  if (result.type === 'absent') {
    return;
  }

  if (result.type === 'solo_away') {
    // The departing room was already persisted in the locked transaction.
    await resolveSystemEventLeftByActor(result.room.roomId, result.playerId);
    await syncActiveEncountersForRoom(result.room);
    await tickRoomById(result.room.roomId);
    await clearPresenceRoom(result.playerId);
    return;
  }

  if (result.type === 'leader_left' || result.type === 'departed') {
    const roomAfterLeave = await withDocumentTransaction(async (transaction) => {
      const current = await loadEncounterRoomFromTransaction(transaction, result.room.roomId);
      if (!current || current.roomState === 'closed') {
        return current;
      }
      // Merge only the expansion field into the latest locked room, preserving
      // any joins that completed after the participant departed.
      const mergedExpansions = await expansionsForRoomLeader(current);
      const updated = { ...current, mergedExpansions, updatedAt: nowMs() };
      await transaction.setEncounterRoom(current.roomId, updated);
      return updated;
    });
    if (roomAfterLeave) {
      await syncRoomAfterParticipantDeparture(roomAfterLeave);
    }
    await clearPresenceRoom(result.departingPlayerId);
    return;
  }
}

/** Leave every open room except an optional room the player is entering or reusing. */
export async function leaveOtherOpenRooms(
  playerId: string,
  keepRoomId?: string,
): Promise<void> {
  const roomIds = await listActiveRoomIdsForPlayer(playerId);
  for (const roomId of roomIds) {
    if (keepRoomId && roomId === keepRoomId) {
      continue;
    }
    await leaveRoomById(playerId, roomId, { mode: 'depart' });
  }
}

export async function leaveAllRoomsForPlayer(playerId: string): Promise<void> {
  const roomIds = await listActiveRoomIdsForPlayer(playerId);
  for (const roomId of roomIds) {
    await leaveRoomById(playerId, roomId, { mode: 'depart' });
  }
}

/** Commit and continue a prepared choice without leaving the room (refresh / away). */
export async function processRoomAway(
  playerId: string,
  avatarId: string,
): Promise<void> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    return;
  }

  let advancedRoomId: string | null = null;
  await withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState === 'closed' || !findParticipant(room, playerId)) {
      return;
    }

    room = await finalizeParticipantLeaveChoiceInTransaction(transaction, room, playerId, {
      deferSystemEvent: true,
    });
    await transaction.setEncounterRoom(roomId, room);
    advancedRoomId = roomId;
  });

  if (advancedRoomId) {
    await resolveSystemEventLeftByActor(advancedRoomId, playerId);
    const ticked = await tickRoomById(advancedRoomId);
    if (ticked) {
      await syncActiveEncountersForRoom(ticked);
    }
  }
}

export async function createRoom(
  playerId: string,
  avatarId: string,
  /** Travel (D-056): the new room opens on an encounter of this expansion. */
  options: { destinationExpansion?: number } = {},
): Promise<EncounterRoom> {
  const avatar = await loadAvatar(playerId, avatarId);
  if (!avatar) {
    throw new RoomError('Avatar not found', 404, 'AVATAR_NOT_FOUND');
  }
  assertAvatarCanEnterRoom(avatar);

  const existingRoomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  await leaveOtherOpenRooms(playerId, existingRoomId ?? undefined);

  if (existingRoomId) {
    const existing = await loadEncounterRoom(existingRoomId);
    if (
      existing
      && existing.roomState !== 'closed'
      && findParticipant(existing, playerId)
    ) {
      await setPresenceInRoom(playerId, existing.roomId);
      await notifyAdventureStartedForJoin(existing);
      return reconcilePendingLevelUpForRoom(existing);
    }
  }

  const roomId = randomUUID();
  const leaderExpansions = await mergeExpansionsForPlayerIds([playerId]);
  // A new room remembers the avatar's last encounter, so it does not open on it again.
  const recentEncounterIds = recentAfter([], avatar.progression?.lastEncounterId);
  const travelled = options.destinationExpansion !== undefined
    ? selectEncounterInExpansion(options.destinationExpansion, recentEncounterIds)
    : null;
  const encounter = travelled ?? selectNextEncounter({
    unlockedExpansions: leaderExpansions,
    previousEncounter: previousEncounterFromAvatar(avatar),
    avoidEncounterIds: recentEncounterIds,
  });
  const preparedEncounter = prepareNextEncounter(encounter, leaderExpansions);
  // The room's first appearance: one roll, shared by the draft and every slot (D-078).
  const appearance = rollEncounterAppearance(encounter.mEncounterID);

  const draftRoom: EncounterRoom = {
    roomId,
    leaderPlayerId: playerId,
    participants: [createParticipant(playerId, avatarId, 0)],
    slotStates: DEFAULT_SLOT_STATES,
    mergedExpansions: leaderExpansions,
    activeEncounterSnapshot: buildEncounterSnapshot(
      playerId,
      avatarId,
      encounter,
      preparedEncounter,
      avatar,
      appearance,
    ),
    slotEncounterSnapshots: [
      buildEncounterSnapshot(playerId, avatarId, encounter, preparedEncounter, avatar, appearance),
      buildEncounterSnapshot(playerId, avatarId, encounter, preparedEncounter, avatar, appearance),
      buildEncounterSnapshot(playerId, avatarId, encounter, preparedEncounter, avatar, appearance),
    ],
    roomState: 'active_encounter',
    lastEncounterId: avatar.progression?.lastEncounterId,
    recentEncounterIds,
    createdAt: nowMs(),
    updatedAt: nowMs(),
  };
  const room = await seedAllSlotEncountersForRoom(
    draftRoom,
    encounter,
    preparedEncounter,
    appearance,
  );

  // A new room is a new encounter: a waiting equipment change becomes active (D-085).
  await withDocumentTransaction((transaction) => activatePendingEquipmentInTransaction(transaction, playerId, avatarId));
  await saveEncounterRoom(room);
  await syncActiveEncountersForRoom(room);
  await setPresenceInRoom(playerId, roomId);
  await notifyAdventureStartedForJoin(room);
  return reconcilePendingLevelUpForRoom(room);
}

/**
 * Travel (D-056, Babuni, 2026-11-23): pay gems to go to an expansion the
 * player has. The room's encounter is swapped for a random one of that
 * expansion, and the one left gives no reward and no loss. Alone or as the
 * host, the whole room travels; a guest leaves the room and goes on alone.
 *
 * Only while the encounter is open and nobody has chosen in it yet: once a
 * choice is made its outcome is known, and travelling then would escape it.
 * Never from Atranor or a level-up, which are events, not places.
 */
export async function travelToExpansion(
  playerId: string,
  avatarId: string,
  expansionId: number,
): Promise<{ room: EncounterRoom; spent: number; currencies: Record<string, unknown> }> {
  if (!Number.isInteger(expansionId)) {
    throw new RoomError('Unknown destination', 400, 'UNKNOWN_DESTINATION');
  }
  const expansion = expansionId === BASE_GAME_EXPANSION ? null : getExpansionById(expansionId);
  if (expansionId !== BASE_GAME_EXPANSION && (!expansion || !expansion.mExtensioActive)) {
    throw new RoomError('Unknown destination', 400, 'UNKNOWN_DESTINATION');
  }
  const unlocked = await mergeExpansionsForPlayerIds([playerId]);
  if (expansionId !== BASE_GAME_EXPANSION && !unlocked.includes(expansionId)) {
    throw new RoomError('This region is not unlocked', 403, 'REGION_LOCKED');
  }
  const cost = travelCost(expansionId, expansion?.mExtensioCost);

  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('Travel starts from the game', 409, 'NOT_IN_GAME');
  }

  // Check, charge and (alone or as the host) swap the encounter in one
  // transaction: the room row first, then the player row.
  const outcome = await withDocumentTransaction(async (transaction) => {
    const room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState === 'closed' || !findParticipant(room, playerId)) {
      throw new RoomError('Travel starts from the game', 409, 'NOT_IN_GAME');
    }
    const currentId = room.activeEncounterSnapshot.encounterId;
    if (
      room.roomState === 'system_event'
      || currentId === DEATH_ENCOUNTER_NUMERIC_ID
      || currentId === LEVEL_UP_ENCOUNTER_NUMERIC_ID
    ) {
      throw new RoomError('Atranor and a level-up cannot be left by travelling', 409, 'TRAVEL_DURING_EVENT');
    }
    // Three encounters after a trip before the next one (Babuni, 2026-11-24).
    const progression = await transaction.getProgression<{ encountersCompleted?: number }>(playerId, avatarId);
    const encountersCompleted = progression?.encountersCompleted ?? 0;
    const player = await transaction.getPlayer<{
      currencies?: Record<string, unknown>;
      travelAllowedAt?: Record<string, number>;
    }>(playerId);
    if (encountersUntilTravel(encountersCompleted, player?.travelAllowedAt?.[avatarId]) > 0) {
      throw new RoomError('You cannot travel again yet', 409, 'TRAVEL_COOLDOWN');
    }
    if (room.roomState !== 'active_encounter') {
      throw new RoomError('Travel before anyone chooses in this encounter', 409, 'TRAVEL_AFTER_CHOICE');
    }
    const chosen = engagedParticipants(room).some((participant) => (
      participant.choiceState !== 'choosing'
      || participant.selectedAction !== undefined
      || (participant.setPicks?.length ?? 0) > 0
      || (participant.setDiceRolls?.length ?? 0) > 0
    ));
    if (chosen) {
      throw new RoomError('Travel before anyone chooses in this encounter', 409, 'TRAVEL_AFTER_CHOICE');
    }

    const currencies = player?.currencies ?? {};
    const gems = readYellowRedGemBalance(currencies as never);
    if (gems < cost) {
      throw new RoomError('Not enough gems to travel', 409, 'INSUFFICIENT_GEMS');
    }
    const nextCurrencies = { ...currencies, yellow_red_gem: gems - cost };
    const travelAllowedAt = {
      ...(player?.travelAllowedAt ?? {}),
      [avatarId]: encountersCompleted + TRAVEL_COOLDOWN_ENCOUNTERS,
    };
    await transaction.setPlayer(playerId, { currencies: nextCurrencies, travelAllowedAt, updatedAt: nowMs() }, { merge: true });

    const isGuest = room.leaderPlayerId !== playerId && room.participants.some((entry) => entry.playerId !== playerId);
    if (isGuest) {
      return { kind: 'guest' as const, currencies: nextCurrencies };
    }

    const recentEncounterIds = recentAfter(room.recentEncounterIds, currentId);
    const destination = selectEncounterInExpansion(expansionId, recentEncounterIds);
    if (!destination) {
      throw new RoomError('No encounter waits there yet', 409, 'NO_ENCOUNTER_THERE');
    }
    const preparedEncounter = prepareNextEncounter(destination, room.mergedExpansions);
    const draft: EncounterRoom = {
      ...room,
      recentEncounterIds,
      helpCalledSnapshotId: undefined,
      systemEvent: undefined,
      loreGemActivated: undefined,
      loreGemActivatedSnapshotId: undefined,
      advanceStartedAt: undefined,
      participants: resetParticipantsForNewEncounter(room.participants),
      roomState: 'active_encounter',
      updatedAt: nowMs(),
    };
    const travelled = await seedAllSlotEncountersForRoom(
      draft,
      destination,
      preparedEncounter,
      rollEncounterAppearance(destination.mEncounterID),
    );
    // Travel draws a new encounter for the whole room (D-085).
    for (const participant of engagedParticipants(travelled)) {
      await activatePendingEquipmentInTransaction(transaction, participant.playerId, participant.avatarId);
    }
    await transaction.setEncounterRoom(roomId, travelled);
    await syncActiveEncountersInTransaction(transaction, travelled);
    return { kind: 'room' as const, room: travelled, currencies: nextCurrencies };
  });

  if (outcome.kind === 'room') {
    return { room: outcome.room, spent: cost, currencies: outcome.currencies };
  }

  // A guest leaves the room and goes on alone to the destination.
  try {
    await leaveRoomById(playerId, roomId, { mode: 'depart', avatarId });
    const room = await createRoom(playerId, avatarId, { destinationExpansion: expansionId });
    return { room, spent: cost, currencies: outcome.currencies };
  } catch (error) {
    // The trip did not happen: the gems go back.
    await withDocumentTransaction(async (transaction) => {
      const player = await transaction.getPlayer<{ currencies?: Record<string, unknown> }>(playerId);
      const currencies = player?.currencies ?? {};
      const gems = readYellowRedGemBalance(currencies as never);
      await transaction.setPlayer(playerId, { currencies: { ...currencies, yellow_red_gem: gems + cost }, updatedAt: nowMs() }, { merge: true });
    });
    throw error;
  }
}

/** How many encounters the avatar still has to play before it may travel (D-056). */
export async function travelStatus(playerId: string, avatarId: string): Promise<{ encountersUntilTravel: number }> {
  const [progression, player] = await Promise.all([
    loadAvatarProgression(playerId, avatarId),
    loadPlayer(playerId),
  ]);
  const allowedAt = (player as { travelAllowedAt?: Record<string, number> } | null)?.travelAllowedAt?.[avatarId];
  return { encountersUntilTravel: encountersUntilTravel(progression.encountersCompleted, allowedAt) };
}

export async function getActiveRoomForPlayer(
  playerId: string,
  avatarId?: string,
): Promise<EncounterRoom | null> {
  const roomId = avatarId
    ? await findActiveRoomIdForPlayerAvatar(playerId, avatarId)
    : await findCurrentAvatarRoomId(playerId);
  if (!roomId) {
    return null;
  }

  let room = await loadEncounterRoom(roomId);
  if (!room || room.roomState === 'closed') {
    return null;
  }

  if (!findParticipant(room, playerId)) {
    return null;
  }
  room = await ensureSlotEncounterSnapshots(room);
  room = await ensureRoomLoreGemOffer(room);
  room = await reconcilePendingLevelUpForRoom(room);
  room = await tickRoom(room);
  room = await reconcileSystemEventForPoll(room);
  return room;
}

export async function joinRoom(
  playerId: string,
  avatarId: string,
  roomId: string,
): Promise<EncounterRoom> {
  const avatar = await loadAvatar(playerId, avatarId);
  if (!avatar) {
    throw new RoomError('Avatar not found', 404, 'AVATAR_NOT_FOUND');
  }
  assertAvatarCanEnterRoom(avatar);

  await leaveOtherOpenRooms(playerId, roomId);

  // Slot selection, membership checks and the room update must share a row
  // lock. Otherwise two simultaneous joiners can reserve the same slot and
  // overwrite one another's entire room document.
  const result = await withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState === 'closed') {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }

    if (room.participants.some((participant) => participant.playerId === playerId)) {
      return { room, rejoin: true };
    }

    const slotIndex = findOpenSlot(room);
    if (slotIndex === null) {
      throw new RoomError('Room is full', 409, 'ROOM_FULL');
    }

    const slotState = room.slotStates[slotIndex];
    if (slotState === 'locked') {
      throw new RoomError('Slot is locked', 403, 'SLOT_LOCKED');
    }
    if (slotState === 'friends_only') {
      const leader = await loadPlayer(room.leaderPlayerId);
      if (!(leader?.friendIds ?? []).includes(playerId)) {
        throw new RoomError('Friends only slot', 403, 'FRIENDS_ONLY');
      }
    }

    if (room.roomState !== 'system_event' && room.slotEncounterSnapshots?.length !== 3) {
      // Legacy rooms may not yet have per-slot rolls. Seed while holding the
      // room lock; never save a stale room snapshot outside the transaction.
      const encounter = getEncounterById(room.activeEncounterSnapshot.encounterId);
      if (!encounter) {
        throw new RoomError('Room encounter is unavailable', 409, 'ROOM_NOT_READY');
      }
      const prepared = room.activeEncounterSnapshot.preparedEncounter
        ?? prepareNextEncounter(encounter, room.mergedExpansions);
      // Same appearance, seeded again: keep its stored rarity (D-078).
      room = await seedAllSlotEncountersForRoom(
        room,
        encounter,
        prepared,
        appearanceOfSnapshot(room.activeEncounterSnapshot),
      );
    }

    const updated: EncounterRoom = {
      ...room,
      participants: [
        ...room.participants,
        createParticipantForRoomJoin(room, playerId, avatarId, slotIndex),
      ],
      updatedAt: nowMs(),
    };
    // Joining is a new encounter for the joiner: a waiting equipment change becomes active (D-085).
    await activatePendingEquipmentInTransaction(transaction, playerId, avatarId);
    await transaction.setEncounterRoom(roomId, updated);
    const snapshot = updated.slotEncounterSnapshots[slotIndex];
    if (snapshot) {
      await transaction.setActiveEncounter(
        playerId,
        avatarId,
        bindSnapshotToParticipant(snapshot, playerId, avatarId),
      );
    }
    return { room: updated, rejoin: false };
  });

  if (result.rejoin) {
    await setPresenceInRoom(playerId, roomId);
    return reconcilePendingLevelUpForRoom(result.room);
  }

  await setPresenceInRoom(playerId, roomId);
  return reconcilePendingLevelUpForRoom(result.room);
}

export async function leaveRoom(playerId: string, avatarId?: string): Promise<void> {
  const roomId = avatarId
    ? await findActiveRoomIdForPlayerAvatar(playerId, avatarId)
    : await findCurrentAvatarRoomId(playerId);
  if (!roomId) {
    await clearPresenceRoom(playerId);
    return;
  }

  await leaveRoomById(playerId, roomId, { mode: 'depart', avatarId });
}

export async function kickParticipant(
  playerId: string,
  avatarId: string,
  targetPlayerId: string,
): Promise<EncounterRoom> {
  const room = await getActiveRoomForPlayer(playerId, avatarId);
  if (!room) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  if (room.leaderPlayerId !== playerId) {
    throw new RoomError('Only the leader can kick players', 403, 'NOT_LEADER');
  }

  if (targetPlayerId === playerId) {
    throw new RoomError('Cannot kick yourself', 400, 'CANNOT_KICK_SELF');
  }

  const targetParticipant = findParticipant(room, targetPlayerId);
  if (!targetParticipant) {
    throw new RoomError('Player is not in this room', 404, 'NOT_IN_ROOM');
  }

  const result = await withDocumentTransaction(async (transaction) => {
    let working = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!working || working.roomState === 'closed') {
      return null;
    }

    working = await applyLeaveCommitToParticipantInRoom(transaction, working, targetPlayerId);

    const remaining = working.participants.filter(
      (participant) => participant.playerId !== targetPlayerId,
    );
    const now = nowMs();

    if (remaining.length === 0) {
      const closed: EncounterRoom = {
        ...working,
        participants: remaining,
        roomState: 'closed',
        updatedAt: now,
      };
      await transaction.setEncounterRoom(room.roomId, closed);
      return closed;
    }

    const updated: EncounterRoom = {
      ...working,
      participants: remaining,
      updatedAt: now,
    };
    await transaction.setEncounterRoom(room.roomId, updated);
    return reconcileRoomAfterParticipantDepartureInTransaction(transaction, updated);
  });

  if (!result) {
    throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
  }

  // The transaction already stored result. Re-saving a stale copy can
  // overwrite a participant who joined immediately after the kick.
  await markPlayerKickedFromParty(targetPlayerId, room.roomId);
  if (result.roomState !== 'closed') {
    await syncRoomAfterParticipantDeparture(result);
  }
  return result;
}

export async function setSlotState(
  playerId: string,
  avatarId: string,
  slotIndex: number,
  slotState: SlotState,
): Promise<EncounterRoom> {
  const room = await getActiveRoomForPlayer(playerId, avatarId);
  if (!room) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }
  if (slotIndex < 1 || slotIndex >= MAX_PARTICIPANTS) {
    throw new RoomError('Invalid slot index');
  }

  return withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!current || current.roomState === 'closed') {
      throw new RoomError('No active room', 404, 'NO_ROOM');
    }
    if (current.leaderPlayerId !== playerId ||
      !current.participants.some((participant) =>
        participant.playerId === playerId && participant.avatarId === avatarId)) {
      throw new RoomError('Only the leader can change slots', 403, 'NOT_LEADER');
    }
    const slotStates = [...current.slotStates] as [SlotState, SlotState, SlotState];
    slotStates[slotIndex] = slotState;
    const updated: EncounterRoom = {
      ...current, slotStates, updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(current.roomId, updated);
    return updated;
  });
}

export async function submitChoice(
  playerId: string,
  avatarId: string,
  action: EncounterAction,
  solutionId?: number,
  solutionSet?: ClientSolutionSet,
  options: { levelUpChoiceId?: number } = {},
): Promise<EncounterRoom> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  const existingRoom = await loadEncounterRoom(roomId);
  if (existingRoom) {
    await ensureSlotEncounterSnapshots(existingRoom);
  }

  let playerAction = clientActionToPlayerAction(action, solutionSet);
  const now = nowMs();

  const updated = await withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }

    // Locked set picks are what resolves (D-025); the dice finishes a short set.
    const lockedPicks = findParticipant(room, playerId)?.setPicks;
    if (lockedPicks && lockedPicks.length > 0) {
      const slots = lockedPicks.map((pick) => pick.slot);
      const setSize = solutionSetSize(room.activeEncounterSnapshot.encounterDifficulty);
      playerAction = {
        ...clientActionToPlayerAction(slots[0]!),
        picks: slots,
        diceFill: slots.length < setSize,
      } as PlayerEncounterAction;
    }
    await transaction.setEncounterRoom(roomId, room);

    if (room.roomState === 'system_event') {
      requireCurrentSystemEventActor(room, playerId);

      const participant = findParticipant(room, playerId);
      if (!participant || participant.choiceState === 'disengaged') {
        throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
      }
      if (
        participant.choiceState === 'ready_to_continue' &&
        participant.preparedResult !== undefined
      ) {
        throw new RoomError(
          'System event outcome is already prepared',
          409,
          'OUTCOME_ALREADY_PREPARED',
        );
      }
      if (!isEncounterActionReady(room.activeEncounterSnapshot)) {
        throw new RoomError('Action is not ready yet', 409, 'ACTION_NOT_READY');
      }

      return applyParticipantPrepare(
        transaction,
        room,
        playerId,
        playerAction,
        solutionId,
        now,
        options,
      );
    }

    if (room.roomState !== 'active_encounter') {
      throw new RoomError('Room is not accepting choices', 409, 'INVALID_ROOM_STATE');
    }

    if (!isEncounterActionReady(room.activeEncounterSnapshot)) {
      throw new RoomError('Action is not ready yet', 409, 'ACTION_NOT_READY');
    }

    return applyParticipantPrepare(
      transaction,
      room,
      playerId,
      playerAction,
      solutionId,
      now,
    );
  });

  if (updated.roomState === 'waiting_continue') {
    await recordRoomEncounterResolvedEvent(updated);
  }

  const ticked = await tickRoomById(roomId);
  return ticked ?? updated;
}

/**
 * Locks one more pick of a solution set and reveals its roll (D-025). Picks
 * cannot be taken back: they are stored on the participant (and in the solo
 * checkpoint), and the final choice resolves exactly these picks.
 */
export async function submitSetPick(
  playerId: string,
  avatarId: string,
  slot: SolutionSetSlot,
): Promise<{ room: EncounterRoom; picks: SolutionSetPickRecord[] }> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }
  const now = nowMs();

  return withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    if (room.roomState !== 'active_encounter') {
      throw new RoomError('Room is not accepting choices', 409, 'INVALID_ROOM_STATE');
    }
    if (!isEncounterActionReady(room.activeEncounterSnapshot)) {
      throw new RoomError('Action is not ready yet', 409, 'ACTION_NOT_READY');
    }
    const participant = findParticipant(room, playerId);
    if (!participant || participant.choiceState === 'disengaged') {
      throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
    }
    if (participant.choiceState !== 'choosing' && participant.choiceState !== 'ready') {
      throw new RoomError('Selection is locked', 409, 'SELECTION_LOCKED');
    }

    const storedSnapshot = snapshotForParticipant(room, participant);
    const setStarted = (participant.setPicks?.length ?? 0) > 0
      || (participant.setDiceRolls?.length ?? 0) > 0;
    const snapshot = setStarted
      ? storedSnapshot
      : replaceLegacyPercentRolls(storedSnapshot);
    if (snapshot !== storedSnapshot) {
      room = {
        ...room,
        slotEncounterSnapshots: room.slotEncounterSnapshots.map((entry, index) => (
          index === participant.slotIndex ? snapshot : entry
        )) as EncounterRoom['slotEncounterSnapshots'],
      };
    }
    const encounter = snapshotToEncounterData(snapshot);
    const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
    const inventoryDocument = await transaction.getInventory<AvatarInventory>(playerId, avatarId);
    const inventory = inventoryDocument ?? avatar?.inventory;
    if (!inventory) {
      throw new RoomError('Inventory not found', 409, 'INVALID_SOLUTION_SET');
    }
    const slots = [...(participant.setPicks ?? []).map((pick) => pick.slot), slot];
    const setSize = solutionSetSize(encounter.mEncounterDifficulty);
    if (slots.length + (participant.setDiceRolls?.length ?? 0) > setSize) {
      throw new RoomError('This solution cannot be added to the set', 409, 'INVALID_SOLUTION_SET');
    }
    const picks = revealSolutionSetPicks(
      encounter,
      flattenInventorySolutionIds(inventory),
      getSolutionMap(),
      snapshotToRolls(snapshot),
      slots,
      solutionChoicesFor(inventory, snapshot.snapshotId, participantSlots(participant)),
      readAvatarSpecialization(avatar),
    );
    if (!picks || encounter.mEncounterDifficulty <= 1) {
      throw new RoomError('This solution cannot be added to the set', 409, 'INVALID_SOLUTION_SET');
    }

    const first = clientActionToPlayerAction(slots[0]!);
    const updated: EncounterRoom = {
      ...room,
      slotEncounterSnapshots: room.slotEncounterSnapshots,
      participants: room.participants.map((entry) =>
        entry.playerId === playerId
          ? {
            ...entry,
            setPicks: picks,
            choiceState: 'ready' as const,
            selectedAction: first,
            selectedSolutionId: picks[0]!.solutionId,
            lastInteractionAt: now,
          }
          : entry),
      updatedAt: now,
    };
    await transaction.setEncounterRoom(roomId, updated);
    return { room: updated, picks };
  });
}

/** A participant's swaps and locked picks, as the allocation needs them. */
function participantSlots(participant: RoomParticipant): ParticipantSlots {
  return { placed: participant.placedSolutions, locked: participant.setPicks };
}

/**
 * Puts another solution in a slot (D-087). It never rerolls: the slot's stored
 * rolls stay. An alternative is remembered for its category; going back to the
 * named solution leaves the memory as it is. Room, avatar and inventory are
 * read under their row locks.
 */
export async function swapSlotSolution(
  playerId: string,
  avatarId: string,
  slot: SolutionSetSlot,
  solutionId: number,
): Promise<EncounterRoom> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  return withDocumentTransaction(async (transaction) => {
    const room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    if (room.roomState === 'system_event') {
      requireCurrentSystemEventActor(room, playerId);
    } else if (room.roomState !== 'active_encounter') {
      throw new RoomError('Room is not accepting choices', 409, 'INVALID_ROOM_STATE');
    }
    const participant = findParticipant(room, playerId);
    if (!participant || participant.choiceState === 'disengaged') {
      throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
    }
    // A set being put together is 'ready' too; its unused slots can still be swapped.
    const choosing = participant.choiceState === 'choosing'
      || (participant.choiceState === 'ready' && (participant.setPicks?.length ?? 0) > 0);
    if (!choosing) {
      throw new RoomError('Selection is locked', 409, 'SELECTION_LOCKED');
    }

    const snapshot = snapshotForParticipant(room, participant);
    const requirements = buildSlotRequirements(snapshotToEncounterData(snapshot));
    const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
    const inventory = await transaction.getInventory<AvatarInventory>(playerId, avatarId) ?? avatar?.inventory;
    const solutions = getSolutionMap();
    const placedSolutions = inventory
      ? placeSolutionInSlot(
        slot,
        solutionId,
        requirements,
        flattenInventorySolutionIds(inventory),
        (id) => solutions[String(id)]?.mSolutionType,
        solutionChoicesFor(inventory, snapshot.snapshotId, participantSlots(participant)),
      )
      : null;
    if (!inventory || !placedSolutions) {
      throw new RoomError('This solution cannot go in that slot', 409, 'INVALID_SOLUTION_SWAP');
    }

    if (solutionId !== requirements[slot].primarySolutionId) {
      const next: AvatarInventory = {
        ...inventory,
        rememberedSolutions: {
          ...inventory.rememberedSolutions,
          [String(solutionCategory(requirements[slot].secondarySolutionType))]: solutionId,
        },
      };
      await transaction.setInventory(playerId, avatarId, next as never);
      await transaction.setAvatar(playerId, avatarId, { inventory: next } as never, { merge: true });
    }

    const now = nowMs();
    const updated: EncounterRoom = {
      ...room,
      participants: room.participants.map((entry) =>
        entry.playerId === playerId ? { ...entry, placedSolutions, lastInteractionAt: now } : entry),
      updatedAt: now,
    };
    await transaction.setEncounterRoom(roomId, updated);
    return updated;
  });
}

/**
 * Reveals the next die of a solution set (D-040). The face is the one the
 * resolution will use for that gap. Dice already shown stay shown.
 */
export async function submitSetDice(
  playerId: string,
  avatarId: string,
): Promise<{ room: EncounterRoom; rolls: number[] }> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }
  const now = nowMs();

  return withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    if (room.roomState !== 'active_encounter') {
      throw new RoomError('Room is not accepting choices', 409, 'INVALID_ROOM_STATE');
    }
    if (!isEncounterActionReady(room.activeEncounterSnapshot)) {
      throw new RoomError('Action is not ready yet', 409, 'ACTION_NOT_READY');
    }
    const participant = findParticipant(room, playerId);
    if (!participant || participant.choiceState === 'disengaged') {
      throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
    }
    if (participant.choiceState !== 'choosing' && participant.choiceState !== 'ready') {
      throw new RoomError('Selection is locked', 409, 'SELECTION_LOCKED');
    }

    const storedSnapshot = snapshotForParticipant(room, participant);
    const setStarted = (participant.setPicks?.length ?? 0) > 0
      || (participant.setDiceRolls?.length ?? 0) > 0;
    const snapshot = setStarted
      ? storedSnapshot
      : replaceLegacyPercentRolls(storedSnapshot);
    if (snapshot !== storedSnapshot) {
      room = {
        ...room,
        slotEncounterSnapshots: room.slotEncounterSnapshots.map((entry, index) => (
          index === participant.slotIndex ? snapshot : entry
        )) as EncounterRoom['slotEncounterSnapshots'],
      };
    }

    const encounter = snapshotToEncounterData(snapshot);
    const rollsSnapshot = snapshotToRolls(snapshot);
    const solutionPicks = participant.setPicks?.length ?? 0;
    const revealed = participant.setDiceRolls?.length ?? 0;
    const face = nextSetDieFace(
      solutionSetSize(encounter.mEncounterDifficulty),
      solutionPicks,
      revealed,
      rollsSnapshot.rollE,
      rollsSnapshot.diceFillRolls,
    );
    if (face === null) {
      throw new RoomError('The dice cannot fill another place', 409, 'INVALID_SOLUTION_SET');
    }
    const rolls = [...(participant.setDiceRolls ?? []), face];
    const updated: EncounterRoom = {
      ...room,
      participants: room.participants.map((entry) =>
        entry.playerId === playerId
          ? {
            ...entry,
            setDiceRolls: rolls,
            lastInteractionAt: now,
          }
          : entry),
      updatedAt: now,
    };
    await transaction.setEncounterRoom(roomId, updated);
    return { room: updated, rolls };
  });
}

export async function submitSelection(
  playerId: string,
  avatarId: string,
  action: EncounterAction,
  solutionId?: number,
): Promise<EncounterRoom> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  const playerAction = clientActionToPlayerAction(action);
  const selectedSolutionId = action === 'dice' ? undefined : solutionId;
  if (action !== 'dice' && selectedSolutionId === undefined) {
    throw new RoomError('solutionId is required for solution actions', 400, 'SOLUTION_REQUIRED');
  }

  const now = nowMs();

  const updated = await withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    await transaction.setEncounterRoom(roomId, room);

    if (room.roomState === 'system_event') {
      requireCurrentSystemEventActor(room, playerId);
    } else if (room.roomState !== 'active_encounter') {
      throw new RoomError('Room is not accepting selections', 409, 'INVALID_ROOM_STATE');
    }

    if (!isEncounterActionReady(room.activeEncounterSnapshot)) {
      throw new RoomError('Action is not ready yet', 409, 'ACTION_NOT_READY');
    }

    const participant = findParticipant(room, playerId);
    if (!participant || participant.choiceState === 'disengaged') {
      throw new RoomError('Not an active participant', 403, 'NOT_PARTICIPANT');
    }

    if (
      participant.choiceState !== 'choosing' &&
      participant.choiceState !== 'ready'
    ) {
      throw new RoomError('Selection is locked', 409, 'SELECTION_LOCKED');
    }

    const nextRoom: EncounterRoom = {
      ...room,
      participants: room.participants.map((entry) =>
        entry.playerId === playerId
          ? {
              ...entry,
              choiceState: 'ready' as const,
              selectedAction: playerAction,
              selectedSolutionId,
              lastInteractionAt: now,
            }
          : entry,
      ),
      updatedAt: now,
    };

    await transaction.setEncounterRoom(roomId, nextRoom);
    return nextRoom;
  });

  return updated;
}

export async function setFocusState(
  playerId: string,
  avatarId: string,
  focusState: ParticipantFocusState,
): Promise<EncounterRoom> {
  if (focusState === 'avatar_details') {
    throw new RoomError('Invalid focusState', 400, 'INVALID_FOCUS_STATE');
  }

  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  const now = nowMs();

  const updated = await withDocumentTransaction(async (transaction) => {
    let room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    const next: EncounterRoom = {
      ...room,
      participants: room.participants.map((participant) =>
        participant.playerId === playerId
          ? {
              ...participant,
              focusState,
              lastInteractionAt: focusState === 'none' ? participant.lastInteractionAt : now,
            }
          : participant,
      ),
      updatedAt: now,
    };
    await transaction.setEncounterRoom(roomId, next);
    return next;
  });

  // Closing a pause menu can unblock advance after everyone already pressed Continue.
  // Mirror submitContinue: tick outside the focus write so the room does not stay stuck.
  if (
    canAdvanceRoom(updated)
    && (updated.roomState === 'waiting_continue' || updated.roomState === 'advancing')
  ) {
    const ticked = await tickRoomById(roomId);
    if (ticked) {
      return ticked;
    }
  }

  return updated;
}

async function applyContinuePressInTransaction(
  transaction: DocumentTransaction,
  room: EncounterRoom,
  playerId: string,
  now: number,
): Promise<EncounterRoom> {
  let working: EncounterRoom = {
    ...room,
    participants: room.participants.map((participant) =>
      participant.playerId === playerId
        ? {
            ...participant,
            continuePressed: true,
            lastInteractionAt: now,
          }
        : participant,
    ),
    updatedAt: now,
  };

  if (working.roomState === 'advancing') {
    working = {
      ...working,
      roomState: 'waiting_continue',
      updatedAt: now,
    };
  }

  await transaction.setEncounterRoom(working.roomId, working);

  if (canAdvanceRoom(working)) {
    const advanced = await advanceWaitingRoomInTransaction(transaction, working);
    if (advanced) {
      return advanced;
    }
  }

  return working;
}

/** Level-up (D-049): the result is prepared and offers a choice the player has not made yet. */
function levelUpChoicePending(participant: RoomParticipant): boolean {
  const result = participant.preparedResult;
  return !!result?.levelUpChoiceIds?.length && result.levelUpChosenId === undefined;
}

/**
 * Level-up (D-049): the acting player picks one of the three offered rewards.
 * The prepared result is prepared again with that reward added; the roll and
 * the rolled rewards stay, because they are fixed in the encounter snapshot.
 */
export async function chooseLevelUpReward(
  playerId: string,
  avatarId: string,
  rewardId: number,
): Promise<EncounterRoom> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  // D-049 (Babuni, 2026-11-18): the choices show before the roll; picking one
  // is the level-up's action and rolls, like using a solution.
  const current = await loadEncounterRoom(roomId);
  const chooser = current ? findParticipant(current, playerId) : undefined;
  if (current?.roomState === 'system_event' && chooser?.choiceState === 'choosing') {
    const offered = snapshotForParticipant(current, chooser).levelUpChoiceIds ?? [];
    if (!offered.includes(rewardId)) {
      throw new RoomError('Not one of the offered rewards', 400, 'INVALID_LEVEL_UP_CHOICE');
    }
    return submitChoice(playerId, avatarId, 'dice', undefined, undefined, { levelUpChoiceId: rewardId });
  }

  return withDocumentTransaction(async (transaction) => {
    const room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState !== 'system_event') {
      throw new RoomError('No level-up to choose for', 409, 'INVALID_ROOM_STATE');
    }
    requireCurrentSystemEventActor(room, playerId);
    const participant = findParticipant(room, playerId);
    if (!participant || participant.choiceState !== 'ready_to_continue' || !participant.selectedAction) {
      throw new RoomError('Roll first', 409, 'NOT_READY_TO_CHOOSE');
    }
    if (!levelUpChoicePending(participant)) {
      throw new RoomError('The level-up reward is already chosen', 409, 'LEVEL_UP_ALREADY_CHOSEN');
    }
    if (!participant.preparedResult!.levelUpChoiceIds!.includes(rewardId)) {
      throw new RoomError('Not one of the offered rewards', 400, 'INVALID_LEVEL_UP_CHOICE');
    }

    const prepared = await prepareParticipantOutcome(
      transaction,
      playerId,
      participant.avatarId,
      snapshotForParticipant(room, participant),
      participant.selectedAction,
      { levelUpChoiceId: rewardId, slots: participantSlots(participant) },
    );
    const updated: EncounterRoom = {
      ...room,
      participants: room.participants.map((entry) =>
        entry.playerId === playerId
          ? {
              ...entry,
              preparedResult: withRoomLoreGemOnResolutionSummary(room, entry, prepared.preparedResult),
              preparedCommit: prepared.preparedCommit,
              lastInteractionAt: nowMs(),
            }
          : entry,
      ),
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(roomId, updated);
    return updated;
  });
}

export async function submitContinue(playerId: string, avatarId: string): Promise<EncounterRoom> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  if (!roomId) {
    throw new RoomError('No active room', 404, 'NO_ROOM');
  }

  const now = nowMs();
  let room = await loadEncounterRoom(roomId);
  if (!room) {
    throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
  }

  if (room.roomState === 'system_event') {
    requireCurrentSystemEventActor(room, playerId);

    const actor = findParticipant(room, playerId);
    if (
      !actor ||
      actor.choiceState !== 'ready_to_continue' ||
      !actor.preparedResult
    ) {
      throw new RoomError('Room is not waiting to continue', 409, 'INVALID_ROOM_STATE');
    }
    if (levelUpChoicePending(actor)) {
      throw new RoomError('Choose a level-up reward first', 409, 'LEVEL_UP_CHOICE_REQUIRED');
    }

    const resolved = await tryResolveSystemEventIfReady(roomId);
    if (!resolved) {
      throw new RoomError('System event not ready to resolve', 409, 'SYSTEM_EVENT_NOT_READY');
    }

    if (
      resolved.roomState === 'waiting_continue'
      || resolved.roomState === 'active_encounter'
      || resolved.roomState === 'system_event'
    ) {
      await recordRoomEncounterResolvedEvent(resolved);
    }

    return resolved;
  }

  if (room.roomState !== 'waiting_continue' && room.roomState !== 'advancing') {
    throw new RoomError('Room is not waiting to continue', 409, 'INVALID_ROOM_STATE');
  }

  room = await ensureSlotEncounterSnapshots(room);

  const continueTargets = continueTargetsForRoom(room);
  const localParticipant = findParticipant(room, playerId);
  if (
    localParticipant &&
    continueTargets.some((target) => target.playerId === playerId) &&
    localParticipant.choiceState !== 'ready_to_continue' &&
    localParticipant.choiceState !== 'resolved'
  ) {
    throw new RoomError('Outcome not ready to continue', 409, 'NOT_READY_TO_CONTINUE');
  }

  const previousSnapshotId = room.activeEncounterSnapshot.snapshotId;

  const result = await withDocumentTransaction(async (transaction) => {
    let current = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!current) {
      throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
    }
    if (current.roomState !== 'waiting_continue' && current.roomState !== 'advancing') {
      throw new RoomError('Room is not waiting to continue', 409, 'INVALID_ROOM_STATE');
    }

    const participant = findParticipant(current, playerId);
    const targets = continueTargetsForRoom(current);
    if (
      participant &&
      targets.some((target) => target.playerId === playerId) &&
      participant.choiceState !== 'ready_to_continue' &&
      participant.choiceState !== 'resolved'
    ) {
      throw new RoomError('Outcome not ready to continue', 409, 'NOT_READY_TO_CONTINUE');
    }

    return applyContinuePressInTransaction(transaction, current, playerId, now);
  });

  let finalRoom = result;
  const refreshed = await loadEncounterRoom(roomId);
  if (
    refreshed
    && canAdvanceRoom(refreshed)
    && (refreshed.roomState === 'waiting_continue' || refreshed.roomState === 'advancing')
  ) {
    const ticked = await tickRoomById(roomId);
    if (ticked) {
      finalRoom = ticked;
    }
  }

  if (
    finalRoom.roomState === 'active_encounter'
    && finalRoom.activeEncounterSnapshot.snapshotId !== previousSnapshotId
  ) {
    await maybeRecordRoomEncounterStartedEvent(finalRoom);
  }

  return finalRoom;
}

function isPlayerOnlineAndActive(
  player: PlayerDocument,
  liveSessionPlayerIds: Set<string>,
  now: number,
): boolean {
  if (player.moderation?.banned === true) {
    return false;
  }

  const timeoutUntil = player.moderation?.timeoutUntil;
  if (typeof timeoutUntil === 'number' && timeoutUntil > now) {
    return false;
  }

  if (!liveSessionPlayerIds.has(player.playerId)) {
    return false;
  }

  return isPlayerRecentlyActive(player, now);
}

/**
 * Whether a player is actually taking part in a room right now, for Call for
 * help. Leaving a solo adventure only pauses its room (so it can be resumed),
 * and the player stays listed as its participant; such a paused solo room must
 * not make a player on the welcome screen unreachable. A room counts when the
 * player's presence points at it, or when it is a party with someone else engaged.
 */
async function isPlayerBusyInRoom(playerId: string): Promise<boolean> {
  const roomIds = await listActiveRoomIdsForPlayer(playerId);
  if (roomIds.length === 0) {
    return false;
  }

  const presence = await loadPlayerPresence(playerId);
  for (const roomId of roomIds) {
    if (presence?.activeRoomId === roomId) {
      return true;
    }
    const room = await loadEncounterRoom(roomId);
    if (!room || room.roomState === 'closed') {
      continue;
    }
    const othersEngaged = room.participants.some(
      (participant) => participant.playerId !== playerId && participant.choiceState !== 'disengaged',
    );
    if (othersEngaged) {
      return true;
    }
  }
  return false;
}

async function canReceiveHelpInvite(
  fromPlayerId: string,
  toPlayerId: string,
  roomId: string,
): Promise<boolean> {
  if (toPlayerId === fromPlayerId) {
    return false;
  }

  if (await isPlayerBusyInRoom(toPlayerId)) {
    return false;
  }

  const pending = await loadPendingInvitations(toPlayerId);
  return !pending.some(
    (invite) => invite.fromPlayerId === fromPlayerId && invite.roomId === roomId,
  );
}

async function sendHelpInvitation(
  fromPlayerId: string,
  toPlayerId: string,
  room: EncounterRoom,
  fromPlayerName: string,
  fromAvatarName: string,
  avatarVisual?: { portrait?: string; frame?: string },
): Promise<RoomInvitation> {
  const invitation: RoomInvitation = {
    inviteId: randomUUID(),
    roomId: room.roomId,
    fromPlayerId,
    toPlayerId,
    createdAt: nowMs(),
    expiresAt: nowMs() + ROOM_INVITE_TTL_MS,
    status: 'pending',
  };

  await saveRoomInvitation(invitation);
  await recordHelpRequestedEvent(
    fromPlayerId,
    toPlayerId,
    room.roomId,
    invitation.inviteId,
    {
      encounterId: room.activeEncounterSnapshot.encounterId,
      encounterTitle: room.activeEncounterSnapshot.encounterTitle,
      fromPlayerName,
      avatarName: fromAvatarName,
      avatarPortrait: avatarVisual?.portrait,
      avatarFrame: avatarVisual?.frame,
    },
  );
  return invitation;
}

export interface BroadcastCallForHelpResult {
  invitedCount: number;
  targetMode: 'friends' | 'random';
  helpCalled: boolean;
}

async function resolveHelpJoinAvatarId(
  playerId: string,
  avatarId?: string,
): Promise<string> {
  if (avatarId) {
    return avatarId;
  }

  const activeAvatar = await loadPlayerActiveAvatar(playerId);
  if (activeAvatar?.id) {
    return activeAvatar.id;
  }

  const avatars = await loadPlayerAvatars(playerId);
  if (avatars.length === 0) {
    throw new RoomError('No avatar available to join', 404, 'NO_AVATAR');
  }

  const lastPlayed = avatars.reduce((best, current) => {
    const currentLastPlayed = current.lastPlayedAt ?? current.createdAt ?? 0;
    const bestLastPlayed = best.lastPlayedAt ?? best.createdAt ?? 0;
    return currentLastPlayed >= bestLastPlayed ? current : best;
  });

  if (!lastPlayed.id) {
    throw new RoomError('No avatar available to join', 404, 'NO_AVATAR');
  }

  return lastPlayed.id;
}

export async function broadcastCallForHelp(
  fromPlayerId: string,
  avatarId?: string,
): Promise<BroadcastCallForHelpResult> {
  let room = await getActiveRoomForPlayer(fromPlayerId, avatarId);
  if (!room) {
    if (!avatarId) {
      throw new RoomError('No active room', 404, 'NO_ROOM');
    }
    room = await createRoom(fromPlayerId, avatarId);
  }

  const snapshotId = room.activeEncounterSnapshot.snapshotId;
  // Reserve this room's help flag BEFORE sending invitations. The locked
  // update preserves simultaneous joins and stops duplicate help requests.
  await withDocumentTransaction(async (transaction) => {
    const current = await loadEncounterRoomFromTransaction(transaction, room.roomId);
    if (!current || current.roomState === 'closed'
      || current.activeEncounterSnapshot.snapshotId !== snapshotId) {
      throw new RoomError('Encounter changed while requesting help', 409, 'INVALID_ROOM_STATE');
    }
    if (current.helpCalledSnapshotId === snapshotId) {
      throw new RoomError('Help already called for this encounter', 409, 'HELP_ALREADY_USED');
    }
    await transaction.setEncounterRoom(current.roomId, {
      ...current,
      helpCalledSnapshotId: snapshotId,
      updatedAt: nowMs(),
    });
  });

  const now = nowMs();
  const liveSessionPlayerIds = await listPlayerIdsWithLiveSessions(now);
  const fromPlayer = await loadPlayer(fromPlayerId);
  const friendIds = fromPlayer?.friendIds ?? [];

  const callerAvatar = avatarId ? await loadAvatar(fromPlayerId, avatarId) : null;
  const avatarVisual = callerAvatar?.portrait && callerAvatar.frame
    ? { portrait: callerAvatar.portrait, frame: callerAvatar.frame }
    : undefined;
  const fromPlayerName = fromPlayer?.playerName?.trim() || fromPlayerId;
  const fromAvatarName = callerAvatar
    ? formatAvatarDisplayName(
      callerAvatar.name?.trim() || 'Adventurer',
      readAvatarDisplayTitle(callerAvatar),
    )
    : fromPlayerName;

  const eligibleFriendIds: string[] = [];
  for (const friendId of friendIds) {
    const friendPlayer = await loadPlayer(friendId);
    if (!friendPlayer || !isPlayerOnlineAndActive(friendPlayer, liveSessionPlayerIds, now)) {
      continue;
    }
    if (!(await canReceiveHelpInvite(fromPlayerId, friendId, room.roomId))) {
      continue;
    }
    eligibleFriendIds.push(friendId);
  }

  const randomCandidates: string[] = [];
  for (const candidateId of liveSessionPlayerIds) {
    if (candidateId === fromPlayerId || friendIds.includes(candidateId)) {
      continue;
    }

    const candidate = await loadPlayer(candidateId);
    if (!candidate || !isPlayerOnlineAndActive(candidate, liveSessionPlayerIds, now)) {
      continue;
    }

    if (!(await canReceiveHelpInvite(fromPlayerId, candidateId, room.roomId))) {
      continue;
    }

    randomCandidates.push(candidateId);
  }

  const chosen = chooseHelpRecipientIds(eligibleFriendIds, randomCandidates);
  for (const targetId of [...chosen.friendIds, ...chosen.strangerIds]) {
    await sendHelpInvitation(
      fromPlayerId,
      targetId,
      room,
      fromPlayerName,
      fromAvatarName,
      avatarVisual,
    );
  }

  const invitedCount = chosen.friendIds.length + chosen.strangerIds.length;
  const targetMode: BroadcastCallForHelpResult['targetMode'] = chosen.friendIds.length > 0
    ? 'friends'
    : 'random';

  return {
    invitedCount,
    targetMode,
    helpCalled: true,
  };
}

export interface FriendJoinableRoom {
  roomId: string;
  encounterTitle: string;
  participantCount: number;
  maxParticipants: number;
  inviteId?: string;
}

async function assertPlayersAreFriends(playerId: string, friendPlayerId: string): Promise<void> {
  const fromPlayer = await loadPlayer(playerId);
  const friendIds = fromPlayer?.friendIds ?? [];
  if (!friendIds.includes(friendPlayerId)) {
    throw new RoomError('Target is not a friend', 403, 'NOT_FRIEND');
  }
}

/** Pending help invite only when it targets the friend's current active room. */
async function findValidHelpInviteFromFriend(
  viewerPlayerId: string,
  friendPlayerId: string,
): Promise<RoomInvitation | undefined> {
  const now = nowMs();
  const pendingInvites = await loadPendingInvitations(viewerPlayerId);
  const helpInvite = pendingInvites.find(
    (invite) => invite.fromPlayerId === friendPlayerId && invite.expiresAt > now,
  );
  if (!helpInvite) {
    return undefined;
  }

  const friendRoomId = await findActiveRoomIdForPlayer(friendPlayerId);
  if (!friendRoomId || helpInvite.roomId !== friendRoomId) {
    return undefined;
  }

  const room = await loadEncounterRoom(friendRoomId);
  if (!room || room.roomState === 'closed') {
    return undefined;
  }

  return helpInvite;
}

export function canViewerJoinRoom(
  room: EncounterRoom,
  viewerPlayerId: string,
  leaderFriendIds: string[],
): boolean {
  if (room.roomState === 'closed') {
    return false;
  }

  if (engagedParticipants(room).length >= MAX_PARTICIPANTS) {
    return false;
  }

  const openSlot = findOpenSlot(room);
  if (openSlot === null) {
    return false;
  }

  const slotState = room.slotStates[openSlot];
  if (slotState === 'locked') {
    return false;
  }

  if (slotState === 'friends_only' && !leaderFriendIds.includes(viewerPlayerId)) {
    return false;
  }

  return true;
}

export async function describeJoinableRoomForFriend(
  viewerPlayerId: string,
  friendPlayerId: string,
): Promise<FriendJoinableRoom | null> {
  await assertPlayersAreFriends(viewerPlayerId, friendPlayerId);

  const helpInvite = await findValidHelpInviteFromFriend(viewerPlayerId, friendPlayerId);
  const roomId = helpInvite?.roomId ?? await findActiveRoomIdForPlayer(friendPlayerId);
  if (!roomId) {
    return null;
  }

  const room = await loadEncounterRoom(roomId);
  if (!room || room.roomState === 'closed') {
    return null;
  }

  const friendPlayer = await loadPlayer(friendPlayerId);
  const leaderFriendIds = friendPlayer?.friendIds ?? [];
  if (!canViewerJoinRoom(room, viewerPlayerId, leaderFriendIds)) {
    if (!helpInvite) {
      return null;
    }
  }

  const participantCount = engagedParticipants(room).length;

  if (participantCount >= MAX_PARTICIPANTS && !helpInvite) {
    return null;
  }

  return {
    roomId: room.roomId,
    encounterTitle: room.activeEncounterSnapshot.encounterTitle ?? 'Encounter',
    participantCount,
    maxParticipants: MAX_PARTICIPANTS,
    ...(helpInvite ? { inviteId: helpInvite.inviteId } : {}),
  };
}

export async function joinFriendRoom(
  playerId: string,
  friendPlayerId: string,
  avatarId?: string,
): Promise<EncounterRoom> {
  await assertPlayersAreFriends(playerId, friendPlayerId);

  const helpInvite = await findValidHelpInviteFromFriend(playerId, friendPlayerId);

  if (helpInvite) {
    const joined = await respondHelp(playerId, helpInvite.inviteId, true, avatarId);
    if (!joined) {
      throw new RoomError('Invitation was declined', 409, 'INVITE_DECLINED');
    }
    return joined;
  }

  const roomId = await findActiveRoomIdForPlayer(friendPlayerId);
  if (!roomId) {
    throw new RoomError('Friend is not in a room', 404, 'FRIEND_NOT_IN_ROOM');
  }

  const room = await loadEncounterRoom(roomId);
  if (!room || room.roomState === 'closed') {
    throw new RoomError('Room not found', 404, 'ROOM_NOT_FOUND');
  }

  const friendPlayer = await loadPlayer(friendPlayerId);
  const leaderFriendIds = friendPlayer?.friendIds ?? [];
  if (!canViewerJoinRoom(room, playerId, leaderFriendIds)) {
    throw new RoomError('You cannot join this room right now', 409, 'ROOM_NOT_JOINABLE');
  }

  await leaveOtherOpenRooms(playerId, roomId);

  const joinAvatarId = await resolveHelpJoinAvatarId(playerId, avatarId);
  const joined = await joinRoom(playerId, joinAvatarId, roomId);
  await recordHelpJoinedEvent(playerId, joinAvatarId, joined.roomId);
  return joined;
}

export async function respondHelp(
  playerId: string,
  inviteId: string,
  accept: boolean,
  avatarId?: string,
): Promise<EncounterRoom | null> {
  const { getRoomInvitation } = await import('../db/postgresDocumentStore.js');
  const invitation = await getRoomInvitation<RoomInvitation>(inviteId);
  if (!invitation || invitation.toPlayerId !== playerId) {
    throw new RoomError('Invitation not found', 404, 'INVITE_NOT_FOUND');
  }

  if (invitation.status !== 'pending' || invitation.expiresAt <= nowMs()) {
    throw new RoomError('Invitation expired', 409, 'INVITE_EXPIRED');
  }

  invitation.status = accept ? 'accepted' : 'declined';
  await saveRoomInvitation(invitation);

  if (!accept) {
    return null;
  }

  const callerRoomId = await findActiveRoomIdForPlayer(invitation.fromPlayerId);
  const targetRoomId = callerRoomId ?? invitation.roomId;
  if (targetRoomId !== invitation.roomId) {
    const targetRoom = await loadEncounterRoom(targetRoomId);
    if (!targetRoom || targetRoom.roomState === 'closed') {
      throw new RoomError('Invitation expired', 409, 'INVITE_EXPIRED');
    }
  }

  await leaveOtherOpenRooms(playerId, targetRoomId);

  const joinAvatarId = await resolveHelpJoinAvatarId(playerId, avatarId);
  const room = await joinRoom(playerId, joinAvatarId, targetRoomId);
  await recordHelpJoinedEvent(playerId, joinAvatarId, room.roomId);
  return room;
}

export async function listPendingHelpInvitations(playerId: string): Promise<RoomInvitation[]> {
  return loadPendingInvitations(playerId);
}

export async function resolveRoomJoinActionForViewer(
  viewingPlayerId: string,
  roomId: string,
): Promise<{ roomId: string; fromPlayerId: string } | null> {
  const room = await loadEncounterRoom(roomId);
  if (!room || room.roomState === 'closed') {
    return null;
  }

  const viewerRoomId = await findActiveRoomIdForPlayer(viewingPlayerId);
  if (viewerRoomId) {
    return null;
  }

  const leader = await loadPlayer(room.leaderPlayerId);
  const leaderFriendIds = leader?.friendIds ?? [];
  if (!canViewerJoinRoom(room, viewingPlayerId, leaderFriendIds)) {
    return null;
  }

  return {
    roomId: room.roomId,
    fromPlayerId: room.leaderPlayerId,
  };
}

/** Scribes/toast join targets the friend's current room, not a historical event room id. */
export async function resolveActivityFeedJoinAction(
  viewingPlayerId: string,
  friendPlayerId: string,
): Promise<{ roomId: string; fromPlayerId: string; inviteId?: string } | null> {
  const friendRoomId = await findActiveRoomIdForPlayer(friendPlayerId);
  if (!friendRoomId) {
    return null;
  }

  const joinable = await resolveRoomJoinActionForViewer(viewingPlayerId, friendRoomId);
  if (!joinable) {
    return null;
  }

  const helpInvite = await findValidHelpInviteFromFriend(viewingPlayerId, friendPlayerId);
  return {
    ...joinable,
    ...(helpInvite ? { inviteId: helpInvite.inviteId } : {}),
  };
}

function buildRoomFromCheckpoint(
  playerId: string,
  avatarId: string,
  checkpoint: SoloRoomCheckpoint,
): EncounterRoom {
  const baseParticipant = createParticipant(playerId, avatarId, 0);
  const mergedParticipant: RoomParticipant = {
    ...baseParticipant,
    ...checkpoint.participant,
    playerId,
    avatarId,
    slotIndex: 0,
  };

  return {
    roomId: checkpoint.roomId,
    leaderPlayerId: playerId,
    participants: [mergedParticipant],
    slotStates: checkpoint.slotStates,
    mergedExpansions: checkpoint.mergedExpansions,
    activeEncounterSnapshot: checkpoint.activeEncounterSnapshot,
    slotEncounterSnapshots: checkpoint.slotEncounterSnapshots,
    roomState: checkpoint.roomState,
    systemEvent: checkpoint.systemEvent,
    lastEncounterId: checkpoint.lastEncounterId,
    recentEncounterIds: checkpoint.recentEncounterIds,
    helpCalledSnapshotId: checkpoint.helpCalledSnapshotId,
    loreGemActivated: checkpoint.loreGemActivated,
    loreGemActivatedSnapshotId: checkpoint.loreGemActivatedSnapshotId,
    createdAt: checkpoint.createdAt,
    updatedAt: nowMs(),
  };
}

function prepareParticipantForSacrificeResume(participant: RoomParticipant): RoomParticipant {
  return {
    ...participant,
    choiceState: 'resolved',
    continuePressed: true,
    focusState: 'none',
    preparedResult: undefined,
    preparedCommit: undefined,
    outcomeSnapshotId: undefined,
  };
}

function roomNeedsAdvanceAfterSacrifice(room: EncounterRoom): boolean {
  if (room.roomState === 'waiting_continue' || room.roomState === 'system_event') {
    return true;
  }

  return room.activeEncounterSnapshot.encounterId === DEATH_ENCOUNTER_NUMERIC_ID;
}

function roomParticipantsForAvatar(
  room: EncounterRoom,
  playerId: string,
  avatarId: string,
): RoomParticipant[] {
  return room.participants.filter(
    (participant) => participant.playerId === playerId && participant.avatarId === avatarId,
  );
}

function isSoloRoomForAvatar(
  room: EncounterRoom,
  playerId: string,
  avatarId: string,
): boolean {
  if (roomParticipantsForAvatar(room, playerId, avatarId).length === 0) {
    return false;
  }

  return room.participants.every(
    (participant) => participant.playerId === playerId && participant.avatarId === avatarId,
  );
}

async function purgeAvatarFromRoom(
  playerId: string,
  avatarId: string,
  roomId: string,
): Promise<void> {
  const result = await withDocumentTransaction(async (transaction) => {
    const room = await loadEncounterRoomFromTransaction(transaction, roomId);
    if (!room || room.roomState === 'closed') {
      return { type: 'noop' as const };
    }

    if (roomParticipantsForAvatar(room, playerId, avatarId).length === 0) {
      return { type: 'noop' as const };
    }

    if (isSoloRoomForAvatar(room, playerId, avatarId)) {
      return { type: 'solo_purge' as const, roomId };
    }

    const remaining = room.participants.filter(
      (participant) => !(participant.playerId === playerId && participant.avatarId === avatarId),
    );
    const now = nowMs();

    if (remaining.length === 0) {
      return { type: 'solo_purge' as const, roomId };
    }

    let working: EncounterRoom = {
      ...room,
      participants: remaining,
      updatedAt: now,
    };

    if (!remaining.some((participant) => participant.playerId === room.leaderPlayerId)) {
      working = promoteHostAndReslot(working, room.leaderPlayerId);
    }

    working = await reconcileRoomAfterParticipantDepartureInTransaction(transaction, working);
    await transaction.setEncounterRoom(roomId, working);
    return { type: 'party_updated' as const, room: working };
  });

  if (result.type === 'solo_purge') {
    await removeEncounterRoom(result.roomId);
    await clearPresenceRoom(playerId);
    return;
  }

  if (result.type === 'party_updated') {
    // Room was already saved inside the locked removal transaction.
    await syncRoomAfterParticipantDeparture(result.room);
    await clearPresenceRoom(playerId);
  }
}

/** Remove a deceased or retired avatar from all rooms without parking solo checkpoints. */
export async function leaveAllRoomsForAvatar(playerId: string, avatarId: string): Promise<void> {
  await clearSoloCheckpointForAvatar(playerId, avatarId);

  const visited = new Set<string>();
  let roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  while (roomId && !visited.has(roomId)) {
    visited.add(roomId);
    await purgeAvatarFromRoom(playerId, avatarId, roomId);
    roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  }

  for (const openRoomId of await listActiveRoomIdsForPlayer(playerId)) {
    if (visited.has(openRoomId)) {
      continue;
    }

    const room = await loadEncounterRoom(openRoomId);
    if (
      room
      && room.roomState !== 'closed'
      && roomParticipantsForAvatar(room, playerId, avatarId).length > 0
    ) {
      await purgeAvatarFromRoom(playerId, avatarId, openRoomId);
    }
  }

  await deleteActiveEncounter(playerId, avatarId);
  await clearPresenceRoom(playerId);
}

export async function resumeRoomAfterSacrifice(
  playerId: string,
  avatarId: string,
): Promise<EncounterRoom | null> {
  const checkpoint = await loadSoloRoomCheckpoint(playerId, avatarId);
  const existingRoomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);

  const resumed = await withDocumentTransaction(async (transaction) => {
    let room: EncounterRoom | null = null;

    if (existingRoomId) {
      room = await loadEncounterRoomFromTransaction(transaction, existingRoomId);
    }

    if ((!room || room.roomState === 'closed') && checkpoint) {
      room = buildRoomFromCheckpoint(playerId, avatarId, checkpoint);
    }

    if (!room || room.roomState === 'closed') {
      return null;
    }

    let working: EncounterRoom = {
      ...room,
      participants: room.participants.map((participant) =>
        participant.playerId === playerId && participant.avatarId === avatarId
          ? prepareParticipantForSacrificeResume(participant)
          : participant,
      ),
      updatedAt: nowMs(),
    };
    await transaction.setEncounterRoom(working.roomId, working);

    if (roomNeedsAdvanceAfterSacrifice(working)) {
      working = {
        ...working,
        participants: withContinuePressedForDisengaged(
          working.participants.map((participant) => ({
            ...participant,
            continuePressed: true,
            focusState: 'none' as const,
          })),
        ),
        updatedAt: nowMs(),
      };
      await transaction.setEncounterRoom(working.roomId, working);

      if (canAdvanceRoom(working)) {
        const advanced = await advanceWaitingRoomInTransaction(transaction, working);
        if (advanced) {
          working = advanced;
        }
      }
    }

    const nextCheckpoint = checkpointFromRoom(working);
    if (nextCheckpoint) {
      nextCheckpoint.lockedChoice = undefined;
      await setSoloRoomCheckpoint(playerId, avatarId, nextCheckpoint);
    } else {
      await clearSoloCheckpointForAvatar(playerId, avatarId);
    }

    return working.roomState === 'closed' ? null : working;
  });

  if (!resumed) {
    return null;
  }

  await syncActiveEncountersForRoom(resumed);
  await setPresenceInRoom(playerId, resumed.roomId);
  await notifyAdventureStartedForJoin(resumed);

  return resumed;
}

function patchPreparedCommitInventory(
  bundle: NonNullable<RoomParticipant['preparedCommit']>,
  transform: (inventory: AvatarInventory) => AvatarInventory,
): NonNullable<RoomParticipant['preparedCommit']> {
  const nextInventory = transform(bundle.nextInventory);
  return {
    ...bundle,
    nextInventory,
    updatedAvatar: { ...bundle.updatedAvatar, inventory: nextInventory },
  };
}

export type OpenOutcomePatch =
  | { kind: 'none' }
  | { kind: 'patched'; inventory: AvatarInventory };

/**
 * A room or a paused solo run that already holds the prepared outcome of the
 * current encounter writes its inventory on Continue. An inventory change made
 * meanwhile (equipping, D-056) goes into that outcome too, or Continue would
 * undo it.
 */
export async function patchOpenOutcomeInventory(
  transaction: DocumentTransaction,
  playerId: string,
  avatarId: string,
  transform: (inventory: AvatarInventory) => AvatarInventory,
): Promise<OpenOutcomePatch> {
  const roomId = await findActiveRoomIdForPlayerAvatar(playerId, avatarId);
  const room = roomId ? await loadEncounterRoomFromTransaction(transaction, roomId) : null;
  const participant = room?.participants.find(
    (entry) => entry.playerId === playerId && entry.avatarId === avatarId,
  );

  if (room && participant) {
    if (!participant.preparedCommit) {
      return { kind: 'none' };
    }
    const preparedCommit = patchPreparedCommitInventory(participant.preparedCommit, transform);
    await transaction.setEncounterRoom(room.roomId, {
      ...room,
      participants: room.participants.map((entry) =>
        entry === participant ? { ...entry, preparedCommit } : entry,
      ),
      updatedAt: nowMs(),
    });
    return { kind: 'patched', inventory: preparedCommit.nextInventory };
  }

  const checkpointRow = await transaction.query<{ data: SoloRoomCheckpoint }>(
    'SELECT data FROM solo_room_checkpoints WHERE player_id = $1 AND avatar_id = $2 FOR UPDATE',
    [playerId, avatarId],
  );
  const checkpoint = checkpointRow.rows[0]?.data;
  if (!checkpoint?.participant.preparedCommit) {
    return { kind: 'none' };
  }
  const preparedCommit = patchPreparedCommitInventory(checkpoint.participant.preparedCommit, transform);
  await transaction.query(
    'UPDATE solo_room_checkpoints SET data = $3::jsonb WHERE player_id = $1 AND avatar_id = $2',
    [playerId, avatarId, JSON.stringify({
      ...checkpoint,
      participant: { ...checkpoint.participant, preparedCommit },
      updatedAt: nowMs(),
    })],
  );
  return { kind: 'patched', inventory: preparedCommit.nextInventory };
}
