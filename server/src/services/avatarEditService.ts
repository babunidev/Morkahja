import {
  avatarEditCost,
  frameIdFromFile,
  normalizeAvatarName,
  PORTRAIT_RACE_IDS,
  PORTRAIT_ROLE_IDS,
  portraitIdFromFile,
} from '@shared/avatarEdit.js';
import { frameEquipGems, mayUseFrame } from '@shared/avatarFrames.js';
import type { AvatarDocument } from '../types/avatar.js';
import type { PlayerDocument } from '../types/player.js';
import { withDocumentTransaction } from '../db/postgresDocumentStore.js';
import { readAvatarLifeStatus } from './avatarDeathService.js';
import { getFramesData, getPortraitsData, type FrameData, type PortraitData } from './gameData.js';
import { readYellowRedGemBalance } from './playerService.js';

export class AvatarEditRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
  }
}

export interface AvatarEditRequest {
  /** The new portrait's id, or the current one. */
  portraitId: number;
  /** The new frame's id, or the current one. */
  frameId: number;
  name: string;
  /** The price the player saw; a higher one is refused instead of charged. */
  expectedCost?: number;
}

function findPortrait(id: number | null): PortraitData | null {
  return id === null ? null : getPortraitsData().Avatar.find((entry) => entry?.avatarID === id) ?? null;
}

function findFrame(id: number | null): FrameData | null {
  return id === null ? null : getFramesData().Frames.find((entry) => entry?.frameID === id) ?? null;
}

/**
 * Edit an avatar's portrait, frame and name (D-056). The new portrait keeps
 * the avatar's race, role and gender. The server prices the change itself
 * from the game data, and the avatar and the player rows are locked in one
 * transaction, so the gems and the change go together.
 */
export async function editAvatarLook(
  playerId: string,
  avatarId: string,
  request: AvatarEditRequest,
): Promise<{ avatar: AvatarDocument; spent: number; currencies: PlayerDocument['currencies'] }> {
  const name = normalizeAvatarName(request.name);
  if (!name) {
    throw new AvatarEditRequestError('The avatar needs a name', 400, 'NAME_REQUIRED');
  }

  return withDocumentTransaction(async (transaction) => {
    // Avatar first, then player: the same lock order as an encounter's Continue.
    const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
    if (!avatar) {
      throw new AvatarEditRequestError('Avatar not found', 404, 'AVATAR_NOT_FOUND');
    }
    if (readAvatarLifeStatus(avatar) !== 'active') {
      throw new AvatarEditRequestError('This avatar cannot be edited', 409, 'AVATAR_NOT_ACTIVE');
    }

    const currentPortrait = findPortrait(portraitIdFromFile(avatar.portrait));
    const nextPortrait = findPortrait(request.portraitId);
    if (!nextPortrait) {
      throw new AvatarEditRequestError('Unknown portrait', 400, 'UNKNOWN_PORTRAIT');
    }
    // Same race, role and gender as the current portrait; an avatar whose
    // portrait is not in the data keeps at least its own race and role.
    const keepsLook = currentPortrait
      ? nextPortrait.avatarRace === currentPortrait.avatarRace
        && nextPortrait.avatarRole === currentPortrait.avatarRole
        && nextPortrait.avatarGenderID === currentPortrait.avatarGenderID
      : nextPortrait.avatarRace === PORTRAIT_RACE_IDS[avatar.race ?? '']
        && nextPortrait.avatarRole === PORTRAIT_ROLE_IDS[avatar.role ?? ''];
    if (!keepsLook) {
      throw new AvatarEditRequestError('The portrait must keep the race, role and gender', 400, 'PORTRAIT_MISMATCH');
    }
    const nextFrame = findFrame(request.frameId);
    if (!nextFrame) {
      throw new AvatarEditRequestError('Unknown frame', 400, 'UNKNOWN_FRAME');
    }

    const portraitChanged = nextPortrait.avatarID !== currentPortrait?.avatarID;
    const frameChanged = nextFrame.frameID !== frameIdFromFile(avatar.frame);
    // A stored name from before the length limit counts as unchanged when only the limit differs.
    const nameChanged = name !== normalizeAvatarName(avatar.name ?? '');
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    if (!player) {
      throw new AvatarEditRequestError('Player not found', 404, 'PLAYER_NOT_FOUND');
    }
    // The avatar keeps the frame it has; a new one must be open to the account and fit race and role.
    const wearer = { race: avatar.race ?? '', role: avatar.role ?? '' };
    if (frameChanged && !mayUseFrame(nextFrame, player, wearer)) {
      throw new AvatarEditRequestError('This avatar cannot use this frame', 403, 'FRAME_NOT_ALLOWED');
    }
    const cost = avatarEditCost({
      portraitGems: portraitChanged ? nextPortrait.avatarGems : null,
      frameGems: frameChanged ? frameEquipGems(nextFrame, player) : null,
      nameChanged,
    });
    const currencies = player.currencies ?? {};
    if (!portraitChanged && !frameChanged && !nameChanged) {
      return { avatar, spent: 0, currencies };
    }
    if (request.expectedCost !== undefined && cost > request.expectedCost) {
      throw new AvatarEditRequestError('The price has changed. Please look again.', 409, 'PRICE_CHANGED');
    }
    const gems = readYellowRedGemBalance(currencies);
    if (gems < cost) {
      throw new AvatarEditRequestError('Not enough gems for this change', 409, 'INSUFFICIENT_GEMS');
    }

    const nextCurrencies = cost > 0 ? { ...currencies, yellow_red_gem: gems - cost } : currencies;
    // The first equip of an achievement frame is free, once per account (D-091), and answers its unlock screen.
    const without = (ids: number[] | undefined): number[] => (ids ?? []).filter((id) => id !== nextFrame.frameID);
    const freeEquip = frameChanged && player.freeFrameEquips?.includes(nextFrame.frameID) === true;
    if (cost > 0 || freeEquip) {
      await transaction.setPlayer(playerId, {
        ...(cost > 0 ? { currencies: nextCurrencies } : {}),
        ...(freeEquip ? {
          freeFrameEquips: without(player.freeFrameEquips),
          pendingFrameReveals: without(player.pendingFrameReveals),
        } : {}),
        updatedAt: Date.now(),
      }, { merge: true });
    }
    const changes = {
      portrait: `avatar_${nextPortrait.avatarID}.webp`,
      frame: `frame_${nextFrame.frameID}.webp`,
      ...(nameChanged ? { name } : {}),
    };
    await transaction.setAvatar(playerId, avatarId, changes as never, { merge: true });
    return { avatar: { ...avatar, ...changes }, spent: cost, currencies: nextCurrencies };
  });
}
