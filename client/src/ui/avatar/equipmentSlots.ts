import { isEquippableSolution, normalizeEquipmentSlots, normalizePendingEquipment, type EquippableRecord } from '@shared/equipment.js';
import type { AvatarInventory } from '../../api/http.js';

function chargesOf(inventory: AvatarInventory | undefined, solutionId: number): number {
  return [...(inventory?.items ?? []), ...(inventory?.essences ?? [])]
    .filter((item) => item.solutionId === solutionId)
    .reduce((sum, item) => sum + Math.max(0, item.uses), 0);
}

function holdsPermanent(inventory: AvatarInventory | undefined, solutionId: number): boolean {
  return (inventory?.items ?? []).some((item) => item.solutionId === solutionId && item.permanent === true);
}

/**
 * The active slots as shown (D-056): an item with no charge left has broken and
 * leaves its slot empty. A permanent item stays at 0 (D-085).
 */
export function shownEquipmentSlots(inventory: AvatarInventory | undefined): (number | null)[] {
  return normalizeEquipmentSlots(inventory?.equipped).map((id) =>
    id !== null && (chargesOf(inventory, id) > 0 || holdsPermanent(inventory, id)) ? id : null,
  );
}

/** Per slot, the item that becomes active at the next encounter, or null (D-085). */
export function pendingEquipmentSlots(inventory: AvatarInventory | undefined): (number | null)[] {
  return normalizePendingEquipment(inventory?.pendingEquipped);
}

/**
 * Whether the picker for `slot` offers this item (D-085, the server's rule):
 * not the item the other slot holds or will hold. The slot's own active item
 * is offered only while a change waits, to take it back.
 */
export function canPickForSlot(inventory: AvatarInventory | undefined, slot: number, solutionId: number): boolean {
  const active = shownEquipmentSlots(inventory);
  const pending = pendingEquipmentSlots(inventory);
  const other = slot === 0 ? 1 : 0;
  if (pending[other] === solutionId || (active[other] === solutionId && pending[other] === null)) {
    return false;
  }
  return active[slot] !== solutionId || pending[slot] !== null;
}

/**
 * The first empty equipment slot an item in the inventory could fill, or
 * null when every slot is filled or nothing can be equipped (Babuni,
 * 2026-11-26: before entering the world, and whenever an item breaks, the
 * game asks for an item for each empty slot).
 */
export function nextEmptyEquipSlot(
  inventory: AvatarInventory | undefined,
  solutions: Record<string, EquippableRecord | undefined>,
): number | null {
  const slots = shownEquipmentSlots(inventory);
  const pending = pendingEquipmentSlots(inventory);
  // A slot with an item waiting for the next encounter is not free (D-085).
  const empty = slots.findIndex((id, slot) => id === null && pending[slot] === null);
  if (empty < 0) {
    return null;
  }
  const available = (inventory?.items ?? []).some((item) =>
    item.uses > 0
    && !slots.includes(item.solutionId)
    && !pending.includes(item.solutionId)
    && isEquippableSolution(solutions[String(item.solutionId)]));
  return available ? empty : null;
}
