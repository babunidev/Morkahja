import { sameSolutionCategory, solutionCategory } from './solutionCategory.js';
/**
 * Solution sets (Babuni's design, 2026-11-13): an encounter of difficulty N
 * needs N solutions. The player taps them one at a time (the same slot again
 * for another copy); each chosen solution rolls on its own. Each press of the
 * dice fills one missing place: the die spins, then rises and hovers, and the
 * next press pushes that die up. The set resolves when the places are full.
 * The rolls are averaged into one roll that decides the outcome. Each gap the
 * dice fills is its own roll and its own spin.
 *
 * Shared by the server (authoritative) and the client (which slots can still
 * be tapped), so both allocate inventory the same way.
 */

export type SolutionSetSlot = 'A' | 'B' | 'C' | 'D';

export const SOLUTION_SET_SLOTS: readonly SolutionSetSlot[] = ['A', 'B', 'C', 'D'];

/**
 * There is no upper bound: difficulty N needs N actions, without limit (D-078,
 * Babuni 2026-12-04). Slots refill or spend further charges, and the dice fill
 * any number of gaps. This only guards a request against absurd lengths.
 */
export const SOLUTION_SET_PICKS_SANITY_LIMIT = 1000;

export interface SolutionSetSlotRequirement {
  primarySolutionId: number;
  secondarySolutionType: number;
}

export type SolutionSetRequirements = Record<SolutionSetSlot, SolutionSetSlotRequirement>;

export interface SolutionSetPickAllocation {
  slot: SolutionSetSlot;
  lane: 'primary' | 'secondary';
  solutionId: number;
  /** Which copy of this slot's lane this is (0 = first): selects its roll. */
  copyIndex: number;
}

/** How many actions an encounter needs: its difficulty, at least 1, no upper limit (D-078). */
export function solutionSetSize(encounterDifficulty: number | undefined): number {
  const difficulty = Math.floor(encounterDifficulty ?? 1);
  return Number.isFinite(difficulty) ? Math.max(1, difficulty) : 1;
}

export function isSolutionSetSlot(value: unknown): value is SolutionSetSlot {
  return value === 'A' || value === 'B' || value === 'C' || value === 'D';
}

export interface SolutionSlotFace {
  solutionId: number;
  lane: 'primary' | 'secondary';
}

/**
 * What decides between several solutions that fit a slot (D-087). The server
 * and the client build the same one, so the icon shows what will be spent.
 */
export interface SolutionChoices {
  /** Equipped items (D-056): suggested before the remembered choice. */
  equipped?: readonly number[];
  /** The avatar's remembered choice per solution category (`solutionCategory`). */
  remembered?: Readonly<Record<string, number>>;
  /** The encounter's snapshot id: the random order is the same for the whole encounter. Without it, the lowest id. */
  seed?: string;
  /** Solutions put in slots by the player in this encounter; the other slots' solutions are kept with them. */
  placed?: Partial<Record<SolutionSetSlot, number>>;
  /** Picks already locked (D-025), in order: they keep their item. */
  locked?: readonly { slot: SolutionSetSlot; solutionId: number }[];
}

type SolutionTypeOf = (solutionId: number) => number | undefined;

/** A place in a random but repeatable order: FNV-1a, then mixed so close ids spread. */
function seededRank(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * The order in which a slot's alternatives are suggested (D-087): an equipped
 * item, the remembered choice, then random. Each solution's random place
 * depends only on itself, so changing charges never reshuffles the others.
 */
export function alternativeOrder(
  slot: SolutionSetSlot,
  secondarySolutionType: number,
  choices: SolutionChoices,
): (left: number, right: number) => number {
  const remembered = choices.remembered?.[String(solutionCategory(secondarySolutionType))];
  const group = (id: number): number => (choices.equipped?.includes(id) ? 0 : id === remembered ? 1 : 2);
  const rank = (id: number): number => (choices.seed ? seededRank(`${choices.seed}:${slot}:${id}`) : 0);
  return (left, right) => group(left) - group(right) || rank(left) - rank(right) || left - right;
}

function fitsSlot(requirement: SolutionSetSlotRequirement, solutionId: number, solutionTypeOf: SolutionTypeOf): boolean {
  return solutionId === requirement.primarySolutionId
    || (requirement.secondarySolutionType > 0
      && sameSolutionCategory(solutionTypeOf(solutionId), requirement.secondarySolutionType));
}

/**
 * The one solution shown in each slot: what the player placed there, else the
 * named (primary) solution, else an alternative in `alternativeOrder`. A named
 * solution is claimed before any alternative, and a solution already claimed
 * is not the face of a second slot. Types come from the catalog, not from the
 * type stored on the inventory row.
 */
export function slotFaces(
  requirements: SolutionSetRequirements,
  inventory: readonly number[],
  solutionTypeOf: SolutionTypeOf,
  choices: SolutionChoices = {},
): Partial<Record<SolutionSetSlot, SolutionSlotFace>> {
  const owned = new Set(inventory);
  const faces: Partial<Record<SolutionSetSlot, SolutionSlotFace>> = {};
  /** Claimed as an alternative: no other slot may show it, not even as its named solution. */
  const placedAlternatives = new Set<number>();
  const claimed = new Set<number>();

  for (const slot of SOLUTION_SET_SLOTS) {
    const placed = choices.placed?.[slot];
    if (placed == null || !owned.has(placed) || !fitsSlot(requirements[slot], placed, solutionTypeOf)) {
      continue;
    }
    const lane = placed === requirements[slot].primarySolutionId ? 'primary' : 'secondary';
    // Two slots may name the same solution; otherwise one solution fills one slot.
    if (lane === 'secondary' ? claimed.has(placed) : placedAlternatives.has(placed)) {
      continue;
    }
    faces[slot] = { solutionId: placed, lane };
    claimed.add(placed);
    if (lane === 'secondary') {
      placedAlternatives.add(placed);
    }
  }

  for (const slot of SOLUTION_SET_SLOTS) {
    const { primarySolutionId } = requirements[slot];
    if (!faces[slot] && primarySolutionId > 0 && owned.has(primarySolutionId) && !placedAlternatives.has(primarySolutionId)) {
      faces[slot] = { solutionId: primarySolutionId, lane: 'primary' };
      claimed.add(primarySolutionId);
    }
  }

  for (const slot of SOLUTION_SET_SLOTS) {
    const { secondarySolutionType } = requirements[slot];
    if (faces[slot] || secondarySolutionType <= 0) {
      continue;
    }
    const [candidate] = [...owned]
      .filter((solutionId) => !claimed.has(solutionId) && sameSolutionCategory(solutionTypeOf(solutionId), secondarySolutionType))
      .sort(alternativeOrder(slot, secondarySolutionType, choices));
    if (candidate === undefined) {
      continue;
    }
    faces[slot] = { solutionId: candidate, lane: 'secondary' };
    claimed.add(candidate);
  }

  return faces;
}

/**
 * Assigns one inventory charge to every pick, or returns null when the
 * inventory cannot cover the picks. Locked picks keep their item. Every other
 * pick spends the solution shown in its slot, and another copy of the same
 * slot spends another charge of it. When it has no charge left, the slot
 * refills from another solution of its alternative type (Babuni, 2026-11-17),
 * never one shown in another slot. `inventory` holds one entry per charge.
 *
 * Picks are only ever added at the end, and earlier picks are assigned first,
 * so a pick already locked keeps its item when the next one is added.
 */
export function allocateSolutionSet(
  picks: readonly SolutionSetSlot[],
  requirements: SolutionSetRequirements,
  inventory: readonly number[],
  solutionTypeOf: SolutionTypeOf,
  choices: SolutionChoices = {},
): SolutionSetPickAllocation[] | null {
  const faces = slotFaces(requirements, inventory, solutionTypeOf, choices);
  const remaining = [...inventory];
  const copies = new Map<string, number>();
  const allocation: SolutionSetPickAllocation[] = [];

  const take = (solutionId: number | null | undefined): solutionId is number => {
    const index = solutionId == null ? -1 : remaining.indexOf(solutionId);
    if (index < 0) {
      return false;
    }
    remaining.splice(index, 1);
    return true;
  };

  for (const [index, slot] of picks.entries()) {
    const locked = choices.locked?.[index];
    const options = [
      () => (locked?.slot === slot ? locked.solutionId : null),
      () => faces[slot]?.solutionId,
      () => refillFor(slot, requirements, faces, remaining, solutionTypeOf, choices),
    ];
    let solutionId: number | null = null;
    for (const option of options) {
      const candidate = option();
      if (take(candidate)) {
        solutionId = candidate;
        break;
      }
    }
    if (solutionId === null) {
      return null;
    }
    const lane = solutionId === requirements[slot].primarySolutionId ? 'primary' : 'secondary';
    const key = `${slot}:${lane}`;
    const copyIndex = copies.get(key) ?? 0;
    copies.set(key, copyIndex + 1);
    allocation.push({ slot, lane, solutionId, copyIndex });
  }

  return allocation;
}

/**
 * Another solution of `slot`'s alternative type still in `remaining`, for when
 * the slot's own is spent. Solutions shown in other slots stay theirs. A named
 * solution the player swapped out comes last (D-087).
 */
function refillFor(
  slot: SolutionSetSlot,
  requirements: SolutionSetRequirements,
  faces: Partial<Record<SolutionSetSlot, SolutionSlotFace>>,
  remaining: readonly number[],
  solutionTypeOf: SolutionTypeOf,
  choices: SolutionChoices,
): number | null {
  const { primarySolutionId, secondarySolutionType } = requirements[slot];
  if (secondarySolutionType <= 0 || !faces[slot]) {
    return null;
  }
  const otherFaces = new Set(
    SOLUTION_SET_SLOTS.filter((other) => other !== slot).map((other) => faces[other]?.solutionId),
  );
  const free = [...new Set(remaining)].filter((solutionId) => !otherFaces.has(solutionId));
  const [alternative] = free
    .filter((solutionId) => solutionId !== primarySolutionId
      && sameSolutionCategory(solutionTypeOf(solutionId), secondarySolutionType))
    .sort(alternativeOrder(slot, secondarySolutionType, choices));
  return alternative ?? (primarySolutionId > 0 && free.includes(primarySolutionId) ? primarySolutionId : null);
}

/**
 * The solutions the player can put in `slot` instead of the one shown (D-087):
 * owned, with a charge not taken by a locked pick, fitting the slot, and not
 * shown in another slot. Empty for a used slot and for a slot without an
 * alternative type.
 */
export function swapOptionsForSlot(
  slot: SolutionSetSlot,
  requirements: SolutionSetRequirements,
  inventory: readonly number[],
  solutionTypeOf: SolutionTypeOf,
  choices: SolutionChoices = {},
): number[] {
  const locked = choices.locked ?? [];
  const faces = slotFaces(requirements, inventory, solutionTypeOf, choices);
  const face = faces[slot];
  if (!face || requirements[slot].secondarySolutionType <= 0 || locked.some((pick) => pick.slot === slot)) {
    return [];
  }
  const excluded = new Set<number>([
    ...SOLUTION_SET_SLOTS.flatMap((other) => faces[other]?.solutionId ?? []),
    ...locked.map((pick) => pick.solutionId),
  ]);
  // A used slot shows the solution it would take next.
  const lockedSlots = locked.map((pick) => pick.slot);
  for (const used of new Set(lockedSlots)) {
    const next = allocateSolutionSet([...lockedSlots, used], requirements, inventory, solutionTypeOf, choices)?.at(-1);
    if (next) {
      excluded.add(next.solutionId);
    }
  }
  return [...new Set(inventory)]
    .filter((solutionId) => !excluded.has(solutionId) && fitsSlot(requirements[slot], solutionId, solutionTypeOf))
    .sort((left, right) => left - right);
}

/**
 * The slots after putting `solutionId` in `slot`, or null when it is not one
 * of the slot's options. Every other slot keeps the solution it shows now, so
 * a swap never changes a second slot.
 */
export function placeSolutionInSlot(
  slot: SolutionSetSlot,
  solutionId: number,
  requirements: SolutionSetRequirements,
  inventory: readonly number[],
  solutionTypeOf: SolutionTypeOf,
  choices: SolutionChoices = {},
): Partial<Record<SolutionSetSlot, number>> | null {
  if (!swapOptionsForSlot(slot, requirements, inventory, solutionTypeOf, choices).includes(solutionId)) {
    return null;
  }
  const faces = slotFaces(requirements, inventory, solutionTypeOf, choices);
  const placed: Partial<Record<SolutionSetSlot, number>> = {};
  for (const other of SOLUTION_SET_SLOTS) {
    const shown = other === slot ? solutionId : faces[other]?.solutionId;
    if (shown !== undefined) {
      placed[other] = shown;
    }
  }
  return placed;
}

/**
 * What one more press of the dice does in a set.
 * A set of one is not this path. A full set ignores the press.
 * Otherwise the die hovers and the set waits, until the press fills the last place.
 */
export function nextSetDiceRoll(
  setSize: number,
  solutionPicks: number,
  hoveredDice: number,
): 'ignore' | 'hover' | 'commit-dice' | 'commit-mixed' {
  if (setSize <= 1 || solutionPicks < 0 || hoveredDice < 0) {
    return 'ignore';
  }
  const filled = solutionPicks + hoveredDice;
  if (filled >= setSize) {
    return 'ignore';
  }
  if (filled + 1 < setSize) {
    return 'hover';
  }
  return solutionPicks > 0 ? 'commit-mixed' : 'commit-dice';
}

/**
 * The face the next die in a set shows. The same face fills that gap when the
 * set resolves. Null when that press does not add a die.
 */
export function nextSetDieFace(
  setSize: number,
  solutionPicks: number,
  revealedDice: number,
  first: number,
  further: readonly number[] | undefined,
): number | null {
  if (nextSetDiceRoll(setSize, solutionPicks, revealedDice) === 'ignore') {
    return null;
  }
  const faces = diceFacesForGaps(setSize - solutionPicks, first, further);
  return faces[revealedDice] ?? null;
}

/**
 * One die face for each gap in a set. Snapshots from before each gap had its
 * own face only stored the first die, and that face fills every gap.
 */
export function diceFacesForGaps(
  gaps: number,
  first: number,
  further: readonly number[] | undefined,
): number[] {
  if (gaps <= 0) {
    return [];
  }
  if (!further) {
    return Array.from({ length: gaps }, () => first);
  }
  const faces = [first, ...further];
  return Array.from({ length: gaps }, (_, index) => faces[index] ?? first);
}

/**
 * The one roll of a set: the average of every chosen solution's roll and
 * every die that filled a gap. Rounded to the nearest whole total, which
 * can sit past 20.
 */
export function combineSolutionSetRolls(
  pickRolls: readonly number[],
  diceRolls: readonly number[] = [],
): number {
  const rolls = [...pickRolls, ...diceRolls];
  if (rolls.length === 0) {
    return 1;
  }
  const total = rolls.reduce((sum, roll) => sum + roll, 0);
  return Math.round(total / rolls.length);
}
