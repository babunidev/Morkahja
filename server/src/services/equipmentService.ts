import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { withDocumentTransaction } from '../db/postgresDocumentStore.js';
import { readAvatarLifeStatus } from './avatarDeathService.js';
import {
  activatePendingEquipmentState,
  createInitialAvatarInventory,
  EquipmentError,
  requestEquipmentChangeState,
} from './inventoryService.js';
import { findActiveRoomIdForPlayerAvatar } from './roomPersistence.js';
import { patchOpenOutcomeInventory } from './roomService.js';

export class EquipmentRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message);
  }
}

/**
 * Change equipment (D-085, Babuni 2026-12-04, replacing D-057's "only into an
 * empty slot"): free, at any time, as often as wanted, in the avatar overview
 * and in the game. In an open room the change waits for the next encounter
 * (`pendingEquipped`); the current encounter keeps the active equipment. When
 * the encounter's outcome is already prepared, the outcome decides what the
 * inventory will be, so the change goes into it as well. An avatar in no room
 * has no current encounter: the change applies at once. `solutionId` null
 * cancels the slot's waiting change.
 */
export async function equipAvatarItem(
  playerId: string,
  avatarId: string,
  slot: number,
  solutionId: number | null,
): Promise<AvatarInventory> {
  const inRoom = (await findActiveRoomIdForPlayerAvatar(playerId, avatarId)) !== null;
  try {
    return await withDocumentTransaction(async (transaction) => {
      const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
      if (!avatar) {
        throw new EquipmentRequestError('Avatar not found', 404, 'AVATAR_NOT_FOUND');
      }
      if (readAvatarLifeStatus(avatar) !== 'active') {
        throw new EquipmentRequestError('This avatar cannot change equipment', 409, 'AVATAR_NOT_ACTIVE');
      }

      const transform = (inventory: AvatarInventory) => {
        const requested = requestEquipmentChangeState(inventory, slot, solutionId);
        return inRoom ? requested : activatePendingEquipmentState(requested);
      };
      const outcome = await patchOpenOutcomeInventory(transaction, playerId, avatarId, transform);

      const current = await transaction.getInventory<AvatarInventory>(playerId, avatarId)
        ?? avatar.inventory
        ?? createInitialAvatarInventory(avatar.profile);

      let next: AvatarInventory;
      if (outcome.kind === 'patched') {
        // The item may only exist after the prepared outcome (a reward not yet
        // collected); the outcome then carries the change on Continue.
        try {
          next = transform(current);
        } catch (error) {
          if (!(error instanceof EquipmentError)) {
            throw error;
          }
          next = { ...current, pendingEquipped: outcome.inventory.pendingEquipped };
        }
      } else {
        next = transform(current);
      }

      await transaction.setInventory(playerId, avatarId, next as never);
      await transaction.setAvatar(playerId, avatarId, { inventory: next } as never, { merge: true });
      return next;
    });
  } catch (error) {
    if (error instanceof EquipmentError) {
      const conflict = error.code === 'ALREADY_EQUIPPED';
      throw new EquipmentRequestError(error.message, conflict ? 409 : 400, error.code);
    }
    throw error;
  }
}

