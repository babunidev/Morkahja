import { createHash } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { roomChangeVersion, waitForRoomChange } from '../db/roomChanges.js';
import { isSolutionSetSlot } from '../../../shared/src/solutionSet.js';
import type { EncounterAction, ParticipantFocusStateDto } from '../../../shared/src/contracts.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { toEncounterRoomSnapshotDto } from '../services/roomDtoMapper.js';
import {
  broadcastCallForHelp,
  consumePartyEjection,
  createRoom,
  getActiveRoomForPlayer,
  joinFriendRoom,
  joinRoom,
  kickParticipant,
  leaveAllRoomsForPlayer,
  leaveRoom,
  listPendingHelpInvitations,
  respondHelp,
  RoomError,
  setFocusState,
  setSlotState,
  processRoomAway,
  parseClientSolutionSet,
  submitChoice,
  submitSetDice,
  submitSetPick,
  swapSlotSolution,
  submitContinue,
  travelToExpansion,
  travelStatus,
  chooseLevelUpReward,
  submitSelection,
} from '../services/roomService.js';
import { activateRoomLoreGem, LoreGemError } from '../services/loreGemService.js';
import {
  ActiveAvatarConflictError,
  assertActiveAvatarForRequest,
  touchPlayerInteraction,
} from '../services/playerInteractionService.js';
import { getPlayer } from '../db/postgresDocumentStore.js';
import {
  formatAvatarDisplayName,
  readAvatarDisplayTitle,
} from '../domain/achievements/achievementTitles.js';
import { loadAvatar } from '../services/encounterPersistence.js';
import { loadPlayerActiveAvatar } from '../services/playerService.js';
import type { PlayerDocument } from '../types/player.js';

class RequestError extends Error {
  constructor(
    message: string,
    readonly statusCode: number = 400,
  ) {
    super(message);
  }
}

function handleRoomError(error: unknown, res: Response, next: NextFunction): void {
  if (error instanceof RoomError) {
    res.status(error.statusCode).json({ error: error.code ?? error.message });
    return;
  }
  if (error instanceof ActiveAvatarConflictError) {
    res.status(409).json({ error: 'ACTIVE_AVATAR_CHANGED' });
    return;
  }
  if (error instanceof LoreGemError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  next(error);
}

async function requireActiveAvatar(req: Request): Promise<{ playerId: string; avatarId: string }> {
  const { playerId } = requireAuth(req);
  const avatarId = requireAvatarId(req);
  await assertActiveAvatarForRequest(playerId, avatarId);
  await touchPlayerInteraction(playerId);
  return { playerId, avatarId };
}

function requireAvatarId(req: Request): string {
  const body = req.body as Record<string, unknown> | undefined;
  const avatarId = typeof body?.avatarId === 'string'
    ? body.avatarId
    : typeof req.query.avatarId === 'string'
      ? req.query.avatarId
      : undefined;

  if (!avatarId) {
    throw new RequestError('avatarId is required');
  }

  return avatarId;
}

/** How long a waiting `GET /room/active` holds before answering unchanged. */
const ROOM_WAIT_MS = 25_000;

async function activeRoomAnswer(playerId: string, avatarId: string): Promise<{
  body: { room: unknown; partyEjection?: { reason: 'kicked' }; version?: string };
  roomId?: string;
  version?: string;
}> {
  const room = await getActiveRoomForPlayer(playerId, avatarId);
  const partyEjection = room
    ? undefined
    : (await consumePartyEjection(playerId)) === 'kicked'
      ? { reason: 'kicked' as const }
      : undefined;
  if (!room) {
    return { body: { room: null, partyEjection } };
  }
  const dto = await toEncounterRoomSnapshotDto(room, playerId);
  const version = createHash('sha1').update(JSON.stringify(dto)).digest('base64url').slice(0, 20);
  return { body: { room: dto, partyEjection, version }, roomId: room.roomId, version };
}

export async function getActiveRoomController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    // Waiting request (2026-11-19): the client sends the version it already
    // shows; while the room still looks the same, answer only once it changes
    // or after ROOM_WAIT_MS, so updates arrive at once without fast polling.
    const shownVersion = typeof req.query.wait === 'string' ? req.query.wait : undefined;
    const shownRoomId = typeof req.query.room === 'string' ? req.query.room : undefined;
    const changeVersion = shownRoomId ? roomChangeVersion(shownRoomId) : 0;

    let answer = await activeRoomAnswer(playerId, avatarId);
    if (
      shownVersion !== undefined
      && answer.version === shownVersion
      && answer.roomId !== undefined
      && answer.roomId === shownRoomId
    ) {
      const closed = new AbortController();
      res.on('close', () => closed.abort());
      await waitForRoomChange(shownRoomId, changeVersion, ROOM_WAIT_MS, closed.signal);
      if (closed.signal.aborted && !res.writableEnded) {
        return;
      }
      answer = await activeRoomAnswer(playerId, avatarId);
    }
    res.json(answer.body);
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function createRoomController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const room = await createRoom(playerId, avatarId);
    res.status(201).json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function joinRoomController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    const roomId = typeof body.roomId === 'string' ? body.roomId : '';

    if (!roomId) {
      throw new RequestError('roomId is required');
    }

    const room = await joinRoom(playerId, avatarId, roomId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function leaveRoomController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    await leaveRoom(playerId, avatarId);
    res.json({ ok: true });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function leaveAllRoomsController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    await leaveAllRoomsForPlayer(playerId);
    res.json({ ok: true });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function processRoomAwayController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    await processRoomAway(playerId, avatarId);
    res.json({ ok: true });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function setSlotStateController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const body = req.body as Record<string, unknown>;
    const slotIndex = Number(body.slotIndex);
    const slotState = body.slotState;

    if (!Number.isInteger(slotIndex)) {
      throw new RequestError('slotIndex is required');
    }

    if (slotState !== 'open' && slotState !== 'friends_only' && slotState !== 'locked') {
      throw new RequestError('Invalid slotState');
    }

    const room = await setSlotState(playerId, avatarId, slotIndex, slotState);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomChoiceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    const action = body.action as EncounterAction;
    const solutionId = typeof body.solutionId === 'number' ? body.solutionId : undefined;

    const solutionSet = parseClientSolutionSet(body.picks, body.diceFill);

    const room = await submitChoice(playerId, avatarId, action, solutionId, solutionSet);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomSetPickController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    if (!isSolutionSetSlot(body.slot)) {
      throw new RoomError('Invalid slot', 400, 'INVALID_SOLUTION_SET');
    }
    const { room, picks } = await submitSetPick(playerId, avatarId, body.slot);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
      picks,
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function swapRoomSolutionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    if (!isSolutionSetSlot(body.slot) || !Number.isInteger(body.solutionId)) {
      throw new RoomError('Invalid solution swap', 400, 'INVALID_SOLUTION_SWAP');
    }
    const room = await swapSlotSolution(playerId, avatarId, body.slot, body.solutionId as number);
    res.json({ room: await toEncounterRoomSnapshotDto(room, playerId) });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomSetDiceController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const { room, rolls } = await submitSetDice(playerId, avatarId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
      rolls,
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomSelectionController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    const action = body.action as EncounterAction;
    const solutionId = typeof body.solutionId === 'number' ? body.solutionId : undefined;

    const room = await submitSelection(playerId, avatarId, action, solutionId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomFocusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    const focusState = body.focusState as ParticipantFocusStateDto;

    if (
      focusState !== 'none' &&
      focusState !== 'lore' &&
      focusState !== 'inventory' &&
      focusState !== 'skillbook'
    ) {
      throw new RequestError('Invalid focusState');
    }

    const room = await setFocusState(playerId, avatarId, focusState);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function activateRoomLoreGemController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = requireAvatarId(req);
    const encounterKey = typeof body.encounterKey === 'string' ? body.encounterKey : '';
    const result = await activateRoomLoreGem(playerId, avatarId, encounterKey);
    res.json({
      ...result,
      room: await toEncounterRoomSnapshotDto(result.room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function submitRoomContinueController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const room = await submitContinue(playerId, avatarId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

/** Travel (D-056): how many encounters until the avatar may travel again. */
export async function travelStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    res.json(await travelStatus(playerId, avatarId));
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

/** Travel (D-056): swap the room's encounter for one of another expansion. */
export async function travelController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const expansionId = (req.body as Record<string, unknown>).expansionId;
    if (typeof expansionId !== 'number' || !Number.isInteger(expansionId)) {
      res.status(400).json({ error: 'INVALID_DESTINATION' });
      return;
    }
    const result = await travelToExpansion(playerId, avatarId, expansionId);
    res.json({
      room: await toEncounterRoomSnapshotDto(result.room, playerId),
      spent: result.spent,
      currencies: result.currencies,
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function chooseLevelUpRewardController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const avatarId = requireAvatarId(req);
    const rewardId = (req.body as Record<string, unknown>).rewardId;
    if (typeof rewardId !== 'number' || !Number.isInteger(rewardId)) {
      res.status(400).json({ error: 'INVALID_LEVEL_UP_CHOICE' });
      return;
    }
    const room = await chooseLevelUpReward(playerId, avatarId, rewardId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function requestHelpController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const avatarId = typeof body.avatarId === 'string' ? body.avatarId : undefined;
    const result = await broadcastCallForHelp(playerId, avatarId);
    res.status(201).json(result);
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function respondHelpController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const inviteId = typeof body.inviteId === 'string' ? body.inviteId : '';
    const accept = body.accept === true;
    const avatarId = typeof body.avatarId === 'string' ? body.avatarId : undefined;

    if (!inviteId) {
      throw new RequestError('inviteId is required');
    }

    const room = await respondHelp(playerId, inviteId, accept, avatarId);
    res.json({
      room: room ? await toEncounterRoomSnapshotDto(room, playerId) : null,
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function joinFriendRoomController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const body = req.body as Record<string, unknown>;
    const friendPlayerId = typeof body.friendPlayerId === 'string' ? body.friendPlayerId : '';
    const avatarId = typeof body.avatarId === 'string' ? body.avatarId : undefined;

    if (!friendPlayerId) {
      throw new RequestError('friendPlayerId is required');
    }

    const room = await joinFriendRoom(playerId, friendPlayerId, avatarId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function kickRoomParticipantController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId, avatarId } = await requireActiveAvatar(req);
    const body = req.body as Record<string, unknown>;
    const targetPlayerId = typeof body.targetPlayerId === 'string' ? body.targetPlayerId : '';

    if (!targetPlayerId) {
      throw new RequestError('targetPlayerId is required');
    }

    const room = await kickParticipant(playerId, avatarId, targetPlayerId);
    res.json({
      room: await toEncounterRoomSnapshotDto(room, playerId),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}

export async function listPendingHelpController(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { playerId } = requireAuth(req);
    const invitations = await listPendingHelpInvitations(playerId);
    const playerIds = [...new Set(invitations.map((invite) => invite.fromPlayerId))];
    const names = new Map<string, string>();
    const avatarNames = new Map<string, string>();

    await Promise.all(playerIds.map(async (id) => {
      const player = await getPlayer<Partial<PlayerDocument>>(id);
      const fromPlayerName = player?.playerName?.trim() || id;
      names.set(id, fromPlayerName);

      const activeAvatar = await loadPlayerActiveAvatar(id);
      const avatar = activeAvatar?.id
        ? await loadAvatar(id, activeAvatar.id)
        : null;
      avatarNames.set(
        id,
        avatar
          ? formatAvatarDisplayName(
            avatar.name?.trim() || 'Adventurer',
            readAvatarDisplayTitle(avatar),
          )
          : fromPlayerName,
      );
    }));

    res.json({
      invitations: invitations.map((invite) => ({
        inviteId: invite.inviteId,
        roomId: invite.roomId,
        fromPlayerId: invite.fromPlayerId,
        fromPlayerName: names.get(invite.fromPlayerId) ?? invite.fromPlayerId,
        fromAvatarName: avatarNames.get(invite.fromPlayerId)
          ?? names.get(invite.fromPlayerId)
          ?? invite.fromPlayerId,
        expiresAt: invite.expiresAt,
      })),
    });
  } catch (error) {
    handleRoomError(error, res, next);
  }
}
