import type { SolutionChoices } from '@shared/solutionSet.js';
import { failureLossKind } from '@shared/diceInterpreter.js';
import { randomInt as cryptoRandomInt } from 'node:crypto';
import type {
  AvatarInventory,
  AvatarProfile,
  InventoryItem,
} from '../types/avatar.js';
import type { SolutionData } from '../engine/types.js';
import { getSolutionMap } from './gameData.js';
import {
  RACE_REWARD_TYPE_ELEMENTS,
  essenceElementOf,
  type EssenceElement,
} from '@shared/essenceElements.js';
import {
  EQUIPMENT_SLOT_CHARGE,
  EQUIPMENT_SLOT_COUNT,
  equipmentRegainCharges,
  equippedSolutionIds,
  hasPendingEquipment,
  isEquippableSolution,
  normalizeEquipmentSlots,
  normalizePendingEquipment,
} from '@shared/equipment.js';
import { STARTING_ESSENCE_CHARGES } from '@shared/deathEncounter.js';
import { getInventory, setAvatar, setInventory } from '../db/postgresDocumentStore.js';


export type RandomIntFn = (min: number, max: number) => number;

function defaultRandomInt(min: number, max: number): number {
  return min + cryptoRandomInt(max - min + 1);
}

export type InventoryContainerName = 'spellbook' | 'items' | 'essences';
export type InventoryPenaltyOutcome =
  | 'Misery'
  | 'Hardship'
  | 'Disengage'
  | 'Fortune'
  | 'Prosperity';

export function resolveInventoryContainer(
  solutionInventoryType: number,
): InventoryContainerName {
  switch (solutionInventoryType) {
    case 1:
      return 'spellbook';
    case 2:
      return 'items';
    case 3:
      return 'essences';
    default:
      throw new Error(
        `Invalid mSolutionInventoryType for inventory routing: ${solutionInventoryType}`,
      );
  }
}

export function createEmptyInventory(): AvatarInventory {
  return {
    spellbook: [],
    items: [],
    essences: [],
  };
}

function normalizeInventory(value: Partial<AvatarInventory> | undefined): AvatarInventory {
  return {
    spellbook: (value?.spellbook ?? []).map((item) => ({ ...item })),
    items: (value?.items ?? []).map((item) => ({ ...item })),
    essences: (value?.essences ?? []).map((item) => ({ ...item })),
    ...(value?.equipped !== undefined ? { equipped: normalizeEquipmentSlots(value.equipped) } : {}),
    // A change waiting for the next encounter and the slots' extra charges travel with the inventory (D-085).
    ...(hasPendingEquipment(value?.pendingEquipped) ? { pendingEquipped: normalizePendingEquipment(value?.pendingEquipped) } : {}),
    // The remembered choice per solution category (D-087).
    ...(value?.rememberedSolutions !== undefined ? { rememberedSolutions: { ...value.rememberedSolutions } } : {}),
    // The restoration day must travel with the charges, or they would be restored again (D-081).
    ...(typeof value?.skillsRestoredOn === 'string' ? { skillsRestoredOn: value.skillsRestoredOn } : {}),
  };
}

function chargesOf(inventory: AvatarInventory, solutionId: number): number {
  return [...inventory.items, ...inventory.essences, ...inventory.spellbook]
    .filter((item) => item.solutionId === solutionId)
    .reduce((sum, item) => sum + Math.max(0, item.uses), 0);
}

/** Whether the inventory holds this item as a permanent item (D-081, Improvised Weapon). */
function holdsPermanent(inventory: AvatarInventory, solutionId: number): boolean {
  return inventory.items.some((item) => item.solutionId === solutionId && item.permanent === true);
}

/** Whether the item can be in a slot: it has a charge, or it is a permanent item (kept at 0). */
function canStayEquipped(inventory: AvatarInventory, solutionId: number): boolean {
  return chargesOf(inventory, solutionId) > 0 || holdsPermanent(inventory, solutionId);
}

/**
 * An equipped item with no charge left has broken: its slot is empty again
 * (D-056). A permanent item stays equipped at 0, unusable until restored (D-085).
 */
export function pruneBrokenEquipment(inventory: AvatarInventory): AvatarInventory {
  if (inventory.equipped === undefined) {
    return inventory;
  }
  return {
    ...inventory,
    equipped: normalizeEquipmentSlots(inventory.equipped).map((id) =>
      id !== null && canStayEquipped(inventory, id) ? id : null,
    ),
  };
}

export class EquipmentError extends Error {
  constructor(
    message: string,
    readonly code:
      | 'INVALID_EQUIPMENT_SLOT'
      | 'NOT_EQUIPPABLE'
      | 'NOT_IN_INVENTORY'
      | 'ALREADY_EQUIPPED',
  ) {
    super(message);
  }
}

/**
 * The item leaving a slot loses one charge (D-056's swap rule, back with
 * D-085): on its last charge it is gone, a permanent item stays at 0.
 */
function takeOneCharge(inventory: AvatarInventory, solutionId: number): AvatarInventory {
  const items = inventory.items.map((item) => ({ ...item }));
  const index = items.findIndex((item) => item.solutionId === solutionId && item.uses > 0);
  if (index === -1) {
    return inventory;
  }
  items[index]!.uses -= 1;
  return {
    ...inventory,
    items: items.filter((item) => item.uses > 0 || item.permanent === true),
  };
}

/**
 * A change of equipment (D-085, Babuni 2026-12-04): free, at any time, as
 * often as wanted, but it applies from the next encounter. The request is
 * stored per slot in `pendingEquipped`; `solutionId` null cancels the slot's
 * change, and choosing the item already active there cancels it too. The
 * current encounter keeps using `equipped`.
 */
export function requestEquipmentChangeState(
  inventory: AvatarInventory,
  slot: number,
  solutionId: number | null,
): AvatarInventory {
  if (!Number.isInteger(slot) || slot < 0 || slot >= EQUIPMENT_SLOT_COUNT) {
    throw new EquipmentError(`Invalid equipment slot: ${slot}`, 'INVALID_EQUIPMENT_SLOT');
  }
  const next = pruneBrokenEquipment({
    ...normalizeInventory(inventory),
    equipped: normalizeEquipmentSlots(inventory.equipped),
  });
  const active = normalizeEquipmentSlots(next.equipped);
  const pending = normalizePendingEquipment(next.pendingEquipped);

  if (solutionId === null || active[slot] === solutionId) {
    pending[slot] = null;
  } else {
    const solution = getSolutionMap()[String(solutionId)];
    if (!isEquippableSolution(solution)) {
      throw new EquipmentError(`Solution ${solutionId} cannot be equipped`, 'NOT_EQUIPPABLE');
    }
    if (!canStayEquipped(next, solutionId)) {
      throw new EquipmentError(`Solution ${solutionId} is not in the inventory`, 'NOT_IN_INVENTORY');
    }
    const other = slot === 0 ? 1 : 0;
    // The other slot will hold it: as its pending item, or as its active one with no change waiting.
    if (pending[other] === solutionId || (active[other] === solutionId && pending[other] === null)) {
      throw new EquipmentError(`Solution ${solutionId} is already equipped`, 'ALREADY_EQUIPPED');
    }
    pending[slot] = solutionId;
  }

  const { pendingEquipped: _dropped, ...rest } = next;
  return pending.some((id) => id !== null) ? { ...rest, pendingEquipped: pending } : rest;
}

/**
 * The next encounter begins (D-085): every pending change becomes active.
 * The item arriving gets one charge, the item leaving loses one (Babuni,
 * 2026-12-04: D-056's swap rule), so swapping back and forth gains nothing,
 * and taking a waiting change back costs nothing. A pending item no longer
 * held is dropped. Without pending changes the inventory is returned as it is.
 */
export function activatePendingEquipmentState(inventory: AvatarInventory): AvatarInventory {
  if (!hasPendingEquipment(inventory.pendingEquipped)) {
    return inventory;
  }
  let next: AvatarInventory = normalizeInventory(inventory);
  const pending = normalizePendingEquipment(inventory.pendingEquipped);
  const slots = normalizeEquipmentSlots(inventory.equipped);
  const finalSlots = slots.map((id, slot) => pending[slot] ?? id);

  for (let slot = 0; slot < EQUIPMENT_SLOT_COUNT; slot += 1) {
    const arriving = pending[slot];
    if (arriving === null || arriving === slots[slot]) {
      continue;
    }
    const duplicate = finalSlots.some((id, other) => other !== slot && id === arriving);
    if (!canStayEquipped(next, arriving) || duplicate) {
      finalSlots[slot] = slots[slot];
      continue;
    }
    const leaving = slots[slot];
    if (leaving !== null) {
      next = takeOneCharge(next, leaving);
    }
    next = addRewardToInventoryState(next, arriving, EQUIPMENT_SLOT_CHARGE);
  }

  const { pendingEquipped: _done, ...rest } = next;
  return pruneBrokenEquipment({ ...rest, equipped: finalSlots });
}

/** Request and activate at once: for an avatar that is in no encounter (D-085). */
export function equipItemInInventoryState(
  inventory: AvatarInventory,
  slot: number,
  solutionId: number,
): AvatarInventory {
  return activatePendingEquipmentState(requestEquipmentChangeState(inventory, slot, solutionId));
}

function getSolution(solutionId: number): SolutionData {
  const solution = getSolutionMap()[String(solutionId)];

  if (!solution) {
    throw new Error(`Solution not found: ${solutionId}`);
  }

  return solution;
}

function createInventoryItem(solution: SolutionData, uses?: number): InventoryItem {
  return {
    solutionId: solution.mSolutionID,
    solutionType: solution.mSolutionType,
    uses: Math.max(uses ?? solution.mSolutionUses ?? 1, 1),
  };
}

export function scaledUses(baseUse: number, encounterDifficulty: number): number {
  if (encounterDifficulty < 1) {
    return 0;
  }

  return Math.max(1, baseUse * encounterDifficulty);
}

export async function persistInventory(
  playerId: string,
  avatarId: string,
  inventory: AvatarInventory,
): Promise<void> {
  await setInventory(playerId, avatarId, inventory);
  await setAvatar(playerId, avatarId, { inventory }, { merge: true });
}

export async function loadInventory(
  playerId: string,
  avatarId: string,
): Promise<AvatarInventory> {
  const inventory = await getInventory<Partial<AvatarInventory>>(playerId, avatarId);

  if (!inventory) {
    return createEmptyInventory();
  }

  return normalizeInventory(inventory);
}

export async function inventoryExists(
  playerId: string,
  avatarId: string,
): Promise<boolean> {
  return (await getInventory(playerId, avatarId)) !== null;
}

/** Inclusive [min, max] integer sampler for starter-pack randomization. */
export function randomSampleSolutionIds(
  predicate: (solution: SolutionData) => boolean,
  count: number,
  options: {
    randomInt?: RandomIntFn;
    reservedIds?: number[];
  } = {},
): number[] {
  const randomInt = options.randomInt ?? defaultRandomInt;
  const reservedIds = options.reservedIds ?? [];
  const pool = Object.values(getSolutionMap())
    .filter(predicate)
    .sort((left, right) => left.mSolutionID - right.mSolutionID);
  const picks: number[] = [];

  for (const solutionId of reservedIds) {
    if (picks.length >= count) {
      break;
    }

    if (pool.some((solution) => solution.mSolutionID === solutionId)) {
      picks.push(solutionId);
    }
  }

  const available = pool.filter((solution) => !picks.includes(solution.mSolutionID));

  while (picks.length < count && available.length > 0) {
    const index = randomInt(0, available.length - 1);
    const [picked] = available.splice(index, 1);
    picks.push(picked.mSolutionID);
  }

  return picks;
}

/** The avatar's own element, from its race's reward type. */
export function elementForRaceRewardType(raceRewardType: number | undefined): EssenceElement | null {
  return raceRewardType === undefined ? null : RACE_REWARD_TYPE_ELEMENTS[raceRewardType] ?? null;
}

/**
 * A new avatar's starting inventory: five random items and its own gods'
 * essences. Its skills are no longer random: the player chooses two racial
 * and one role skill after creation (D-081), and the Warrior's Improvised
 * Weapon is a role skill among them, no longer a starting item.
 */
export function buildInitialAvatarSeedIds(
  profile: AvatarProfile,
  options: { randomInt?: RandomIntFn } = {},
): number[] {
  const raceRewardType = profile.raceRewardType ?? 40;
  const itemIds = randomSampleSolutionIds(
    (solution) =>
      solution.mSolutionRewardType === 2 &&
      solution.mSolutionInventoryType === 2,
    5,
    options,
  );
  // An avatar starts with the essences of its own race's gods (Babuni, 2026-11-21).
  const ownElement = elementForRaceRewardType(raceRewardType);
  const essenceIds = randomSampleSolutionIds(
    (solution) =>
      solution.mSolutionType === 15 &&
      solution.mSolutionInventoryType === 3 &&
      (ownElement === null || essenceElementOf(solution.mSolutionID) === ownElement),
    3,
    options,
  );
  return [...itemIds, ...essenceIds];
}

export function addRewardToInventoryState(
  inventory: AvatarInventory,
  solutionId: number,
  uses?: number,
): AvatarInventory {
  const next = normalizeInventory(inventory);
  const solution = getSolution(solutionId);
  const container = resolveInventoryContainer(solution.mSolutionInventoryType);
  const existing = next[container].find((item) => item.solutionId === solutionId);

  if (existing) {
    existing.uses += Math.max(uses ?? solution.mSolutionUses ?? 1, 1);
  } else {
    next[container].push(createInventoryItem(solution, uses));
  }

  return next;
}

export function consumeSolutionFromInventoryState(
  inventory: AvatarInventory,
  solutionId: number,
  amount = 1,
): AvatarInventory {
  let next = normalizeInventory(inventory);
  const solution = getSolution(solutionId);
  const container = resolveInventoryContainer(solution.mSolutionInventoryType);

  for (let chargeIndex = 0; chargeIndex < amount; chargeIndex += 1) {
    const entries = next[container];
    const index = entries.findIndex((item) => item.solutionId === solutionId && item.uses > 0);

    if (index === -1) {
      throw new Error(
        `Solution ${solutionId} is missing ${amount - chargeIndex} charge(s) in ${container}`,
      );
    }

    entries[index].uses -= 1;

    // A learned skill stays in the skillbook at zero charges (D-081).
    if (entries[index].uses <= 0 && entries[index].permanent !== true) {
      entries.splice(index, 1);
    }
  }

  return next;
}

/** Solution type of a real essence (a life). */
export const ESSENCE_SOLUTION_TYPE = 15;

/**
 * Only real essences are lost on Hardship or Misery. The essences container
 * also holds the Atranor items (solution type 77), which are used in Atranor
 * to revive or secure the passage, never lost as lives (Babuni, 2026-11-13).
 */
const isEssence = (item: InventoryItem): boolean => item.solutionType === ESSENCE_SOLUTION_TYPE;

function flattenContainerChargeSolutionIds(
  inventory: AvatarInventory,
  container: InventoryContainerName,
  include: (item: InventoryItem) => boolean = () => true,
): number[] {
  return inventory[container].flatMap((item) =>
    item.uses > 0 && include(item) ? Array.from({ length: item.uses }, () => item.solutionId) : [],
  );
}

function consumeRandomChargesFromContainerState(
  inventory: AvatarInventory,
  container: InventoryContainerName,
  amount: number,
  randomInt: RandomIntFn = defaultRandomInt,
  include?: (item: InventoryItem) => boolean,
): { inventory: AvatarInventory; lostSolutionIds: number[] } {
  let next = normalizeInventory(inventory);
  const lostSolutionIds: number[] = [];

  for (let index = 0; index < amount; index += 1) {
    const charges = flattenContainerChargeSolutionIds(next, container, include);
    if (charges.length === 0) {
      break;
    }

    const pickIndex = randomInt(0, charges.length - 1);
    const solutionId = charges[pickIndex]!;
    lostSolutionIds.push(solutionId);
    next = consumeSolutionFromInventoryState(next, solutionId, 1);
  }

  return { inventory: next, lostSolutionIds };
}

/**
 * Essence losses for an avatar with an element (Babuni, 2026-11-21). Essences
 * of other elements go first, and each loss takes two of them; when only one
 * is left, a loss takes just that one. Once none are left, each loss takes one
 * essence of the avatar's own element. Essences with no element count as the
 * avatar's own.
 */
export function consumeEssenceLossesState(
  inventory: AvatarInventory,
  losses: number,
  ownElement: EssenceElement,
  randomInt: RandomIntFn = defaultRandomInt,
): { inventory: AvatarInventory; lostSolutionIds: number[] } {
  let next = normalizeInventory(inventory);
  const lostSolutionIds: number[] = [];
  const isForeign = (item: InventoryItem): boolean => {
    if (!isEssence(item)) {
      return false;
    }
    const element = essenceElementOf(item.solutionId);
    return element !== null && element !== ownElement;
  };
  const isOwn = (item: InventoryItem): boolean => isEssence(item) && !isForeign(item);

  for (let loss = 0; loss < losses; loss += 1) {
    const foreignCharges = flattenContainerChargeSolutionIds(next, 'essences', isForeign).length;
    const taken = foreignCharges > 0
      ? consumeRandomChargesFromContainerState(next, 'essences', Math.min(2, foreignCharges), randomInt, isForeign)
      : consumeRandomChargesFromContainerState(next, 'essences', 1, randomInt, isOwn);

    if (taken.lostSolutionIds.length === 0) {
      break;
    }
    next = taken.inventory;
    lostSolutionIds.push(...taken.lostSolutionIds);
  }

  return { inventory: next, lostSolutionIds };
}

function consumeEssences(
  inventory: AvatarInventory,
  amount: number,
  randomInt: RandomIntFn,
  ownElement: EssenceElement | null | undefined,
): { inventory: AvatarInventory; lostSolutionIds: number[] } {
  return ownElement
    ? consumeEssenceLossesState(inventory, amount, ownElement, randomInt)
    : consumeRandomChargesFromContainerState(inventory, 'essences', amount, randomInt, isEssence);
}

export interface FailurePenaltyApplyResult {
  inventory: AvatarInventory;
  lostSolutionIds: number[];
}

export function applyFailurePenaltyToInventoryState(
  inventory: AvatarInventory,
  outcome: InventoryPenaltyOutcome,
  encounterDifficulty = 1,
  options: {
    randomInt?: RandomIntFn;
    ownElement?: EssenceElement | null;
    /** The finished total: on 7–8 Hardship takes items, not essences (D-079). */
    selectedRoll?: number;
  } = {},
): FailurePenaltyApplyResult {
  const randomInt = options.randomInt ?? defaultRandomInt;
  const amount = scaledUses(1, encounterDifficulty);

  if (amount <= 0) {
    return { inventory: normalizeInventory(inventory), lostSolutionIds: [] };
  }

  if (outcome === 'Hardship' && failureLossKind(options.selectedRoll) === 'items') {
    // Equipped items are protected from failure losses (D-056).
    const equipped = equippedSolutionIds(inventory.equipped);
    const itemLoss = consumeRandomChargesFromContainerState(
      normalizeInventory(inventory),
      'items',
      amount,
      randomInt,
      // A permanent item (D-081, Improvised Weapon) is never lost either.
      (item) => !equipped.includes(item.solutionId) && item.permanent !== true,
    );
    return { inventory: itemLoss.inventory, lostSolutionIds: itemLoss.lostSolutionIds };
  }

  if (outcome === 'Hardship') {
    return consumeEssences(inventory, amount, randomInt, options.ownElement);
  }

  if (outcome === 'Misery') {
    const essenceLoss = consumeEssences(inventory, amount, randomInt, options.ownElement);
    // Equipped items are protected from failure losses (D-056).
    const equipped = equippedSolutionIds(inventory.equipped);
    const itemLoss = consumeRandomChargesFromContainerState(
      essenceLoss.inventory,
      'items',
      amount,
      randomInt,
      // A permanent item (D-081, Improvised Weapon) is never lost either.
      (item) => !equipped.includes(item.solutionId) && item.permanent !== true,
    );

    return {
      inventory: itemLoss.inventory,
      lostSolutionIds: [...essenceLoss.lostSolutionIds, ...itemLoss.lostSolutionIds],
    };
  }

  return { inventory: normalizeInventory(inventory), lostSolutionIds: [] };
}

export interface EquipmentRegain {
  solutionId: number;
  charges: number;
}

export interface EncounterInventoryApplyResult {
  inventory: AvatarInventory;
  lostInventorySolutions: number[];
  /** Charges equipped items got back, one entry per use that earned any (D-056). */
  equipmentRegain: EquipmentRegain[];
}

/**
 * Spend one charge per used solution. An equipped item then gets one charge
 * back for a total of 12 or higher and two for 20 or higher, judged by each
 * use's own roll (D-056).
 */
export function spendUsedSolutionsState(
  inventory: AvatarInventory,
  usedSolutionIds: readonly number[],
  usedSolutionRolls: readonly number[] | undefined,
): { inventory: AvatarInventory; equipmentRegain: EquipmentRegain[] } {
  let next = normalizeInventory(inventory);
  const equipped = equippedSolutionIds(next.equipped);
  const equipmentRegain: EquipmentRegain[] = [];

  usedSolutionIds.forEach((solutionId, index) => {
    next = consumeSolutionFromInventoryState(next, solutionId, 1);
    const roll = usedSolutionRolls?.[index];
    if (!equipped.includes(solutionId) || roll === undefined) {
      return;
    }
    const charges = equipmentRegainCharges(roll);
    if (charges > 0) {
      next = addRewardToInventoryState(next, solutionId, charges);
      equipmentRegain.push({ solutionId, charges });
    }
  });

  return { inventory: next, equipmentRegain };
}

export function applyEncounterInventoryChanges(
  inventory: AvatarInventory,
  usedSolutionIds: number[],
  rewards: number[],
  success: boolean,
  selectedRollOutcome: InventoryPenaltyOutcome | null,
  encounterDifficulty: number,
  rewardAmount: number,
  options: {
    randomInt?: RandomIntFn;
    chargeBonus?: { solutionId: number; charges: number } | null;
    /** The avatar's own element: other elements' essences are lost first and faster. */
    ownElement?: EssenceElement | null;
    /** Each used solution's own roll total, in the order of `usedSolutionIds`. */
    usedSolutionRolls?: readonly number[];
    /** The finished total of the choice (D-079: 7–8 take items). */
    selectedRoll?: number;
  } = {},
): EncounterInventoryApplyResult {
  const spent = spendUsedSolutionsState(inventory, usedSolutionIds, options.usedSolutionRolls);
  let next = spent.inventory;
  const { equipmentRegain } = spent;

  if (success) {
    let bonus = options.chargeBonus ?? null;
    for (const reward of rewards) {
      const solution = getSolution(reward);
      const extra = bonus?.solutionId === reward ? bonus.charges : 0;
      if (extra > 0) {
        bonus = null;
      }
      next = addRewardToInventoryState(
        next,
        reward,
        Math.max(1, (solution.mSolutionUses ?? 1) + extra),
      );
    }
    return { inventory: pruneBrokenEquipment(next), lostInventorySolutions: [], equipmentRegain };
  }

  if (!selectedRollOutcome) {
    return { inventory: pruneBrokenEquipment(next), lostInventorySolutions: [], equipmentRegain };
  }

  const penalty = applyFailurePenaltyToInventoryState(
    next,
    selectedRollOutcome,
    encounterDifficulty,
    options,
  );

  return {
    inventory: pruneBrokenEquipment(penalty.inventory),
    lostInventorySolutions: penalty.lostSolutionIds,
    equipmentRegain,
  };
}

export function createInitialAvatarInventory(
  profile: AvatarProfile,
  options: { randomInt?: RandomIntFn } = {},
): AvatarInventory {
  const seedIds = buildInitialAvatarSeedIds(profile, options);

  // Own-god essences start with two charges each, six in all (Babuni, 2026-11-26, D-068).
  return seedIds.reduce(
    (inventory, solutionId) => addRewardToInventoryState(
      inventory,
      solutionId,
      getSolution(solutionId).mSolutionType === ESSENCE_SOLUTION_TYPE ? STARTING_ESSENCE_CHARGES : undefined,
    ),
    createEmptyInventory(),
  );
}

/** What decides between several solutions that fit a slot (D-087), for one avatar in one encounter. */
export function solutionChoicesFor(
  inventory: AvatarInventory,
  snapshotId: string,
  participant: Pick<SolutionChoices, 'placed' | 'locked'> = {},
): SolutionChoices {
  return {
    equipped: equippedSolutionIds(inventory.equipped),
    remembered: inventory.rememberedSolutions,
    seed: snapshotId,
    ...participant,
  };
}

export function flattenInventorySolutionIds(inventory: AvatarInventory): number[] {
  return [
    ...inventory.spellbook,
    ...inventory.items,
    ...inventory.essences,
  ].flatMap((item) => {
    if (item.uses <= 0) {
      return [];
    }

    return Array.from({ length: item.uses }, () => item.solutionId);
  });
}

export async function initializeAvatarInventory(
  playerId: string,
  avatarId: string,
  profile: AvatarProfile,
): Promise<AvatarInventory> {
  const inventory = createInitialAvatarInventory(profile);
  await persistInventory(playerId, avatarId, inventory);
  return inventory;
}
