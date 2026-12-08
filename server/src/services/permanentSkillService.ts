import { randomInt as cryptoRandomInt } from 'node:crypto';

import {
  PERMANENT_ITEM_IDS,
  RACE_SKILL_REWARD_TYPE,
  isPermanentItemId,
  learnedContainerOf,
  ROLE_SKILL_REWARD_TYPE,
  isPermanentSkillRecord,
  learnedSkillCountForLevel,
  skillMaxCharges,
  skillPoolFor,
  skillRestoreDay,
  skillSelectionError,
  skillSelectionRule,
  type SkillPool,
  type SkillSelectionError,
  type SkillSelectionKind,
  type SkillSelectionRule,
} from '@shared/permanentSkills.js';
import { isEquippableSolution, normalizeEquipmentSlots } from '@shared/equipment.js';
import { solutionCategory } from '@shared/solutionCategory.js';
import { pool, withDocumentTransaction, getPlayer, type DocumentTransaction } from '../db/postgresDocumentStore.js';
import type { AvatarDocument, AvatarInventory, InventoryItem } from '../types/avatar.js';
import { getSolutionMap } from './gameData.js';
import { avatarHeldSpecializationTypes } from './avatarPresentation.js';
import { equipItemInInventoryState } from './inventoryService.js';

/**
 * Permanent skills (D-081, Babuni 2026-12-04): learning, daily restoration,
 * level-up growth, the skill selection of a new or converted avatar, and the
 * conversion of avatars from before. The rules themselves are shared
 * (`shared/src/permanentSkills.ts`).
 */

/**
 * The Warrior's Improvised Weapon: a Combat item in the data, chosen as one of
 * the Warrior's four role skills and kept in the items as a permanent item
 * (D-081, Babuni 2026-12-04; `PERMANENT_ITEM_IDS`).
 */
export const WARRIOR_IMPROVISED_WEAPON_ID = 10062;
/** The containers learned solutions live in: skills in the skillbook, permanent items in the items. */
const LEARNED_CONTAINERS = ['spellbook', 'items'] as const;
type LearnedContainer = typeof LEARNED_CONTAINERS[number];
/** Avatars converted to permanent skills carry this version (D-081). */
export const PERMANENT_SKILLS_VERSION = 1;

type RandomIntFn = (min: number, max: number) => number;
const defaultRandomInt: RandomIntFn = (min, max) => min + cryptoRandomInt(max - min + 1);

function solutionRecord(solutionId: number) {
  return getSolutionMap()[String(solutionId)];
}

export function isPermanentSkillId(solutionId: number): boolean {
  return isPermanentSkillRecord(solutionRecord(solutionId));
}

/** The avatar's sixteen skills: its race's twelve and its role's four. */
export function skillPoolForAvatar(avatar: Pick<AvatarDocument, 'profile' | 'race' | 'role'>): SkillPool {
  return skillPoolFor(
    avatar.profile?.raceRewardType ?? (avatar.race ? RACE_SKILL_REWARD_TYPE[avatar.race] : undefined),
    avatar.profile?.roleRewardType ?? (avatar.role ? ROLE_SKILL_REWARD_TYPE[avatar.role] : undefined),
    Object.values(getSolutionMap()),
  );
}

/** Every learned solution, permanent items included. */
export function learnedSkillIds(inventory: AvatarInventory | undefined): number[] {
  return LEARNED_CONTAINERS.flatMap((container) => (inventory?.[container] ?? [])
    .filter((entry) => entry.permanent === true)
    .map((entry) => entry.solutionId));
}

/** The learned entries of both containers. */
function learnedEntries(inventory: AvatarInventory): InventoryItem[] {
  return LEARNED_CONTAINERS.flatMap((container) => inventory[container].filter((entry) => entry.permanent === true));
}

/** Applies `update` to every learned entry, in the skillbook and the items. */
function mapLearned(inventory: AvatarInventory, update: (entry: InventoryItem) => InventoryItem): void {
  for (const container of LEARNED_CONTAINERS) {
    inventory[container] = inventory[container].map((entry) => (entry.permanent ? update(entry) : entry));
  }
}

function avatarLevel(avatar: Pick<AvatarDocument, 'level'>): number {
  return typeof avatar.level === 'number' ? avatar.level : 1;
}

/** The skill choice this avatar must make before it plays, or null. */
export function pendingSkillSelection(avatar: AvatarDocument): SkillSelectionRule | null {
  if ((avatar.status ?? 'active') !== 'active') {
    return null;
  }
  const kind: SkillSelectionKind | undefined = avatar.skillSelection?.kind;
  if (kind === undefined) {
    return null;
  }
  const skillPool = skillPoolForAvatar(avatar);
  const rule = skillSelectionRule(kind, avatarLevel(avatar), skillPool);
  return rule.count > 0 ? rule : null;
}

function cloneInventory(inventory: AvatarInventory): AvatarInventory {
  return {
    ...inventory,
    spellbook: inventory.spellbook.map((entry) => ({ ...entry })),
    items: inventory.items.map((entry) => ({ ...entry })),
    essences: inventory.essences.map((entry) => ({ ...entry })),
    ...(inventory.equipped ? { equipped: [...inventory.equipped] } : {}),
  };
}

function permanentEntry(solutionId: number, uses: number): InventoryItem {
  const record = solutionRecord(solutionId);
  return { solutionId, solutionType: record?.mSolutionType ?? 0, uses, permanent: true };
}

/**
 * Daily restoration: on a new restoration day every learned skill is filled to
 * the level. Unused charges do not add up. Applying it twice on one day
 * changes nothing (the day is stamped on the inventory).
 */
export function restoreSkillChargesState(
  inventory: AvatarInventory,
  level: number,
  day: string = skillRestoreDay(),
): AvatarInventory {
  if (inventory.skillsRestoredOn === day) {
    return inventory;
  }
  const next = cloneInventory(inventory);
  const max = skillMaxCharges(level);
  // Up to the level, never down: a level-up can leave more than the level (D-081).
  mapLearned(next, (entry) => ({ ...entry, uses: Math.max(entry.uses, max) }));
  next.skillsRestoredOn = day;
  return next;
}

/** Whether the inventory has skills to restore today. */
export function skillRestoreDue(inventory: AvatarInventory | undefined, day: string = skillRestoreDay()): boolean {
  return !!inventory && inventory.skillsRestoredOn !== day && learnedSkillIds(inventory).length > 0;
}

/**
 * Level-up growth (D-081, revised by Babuni 2026-12-04): every skill learned
 * before gets the new level's charges added to what it has left, with no cap
 * (level 2 → 3 with 2 left: 5). The chosen skill is learned with the new
 * level's charges. When the chosen skill is learned already the level-up was
 * applied before, and nothing changes, so a repeated commit adds nothing.
 */
export function applyLevelUpSkillGrowth(
  inventory: AvatarInventory,
  newLevel: number,
  chosenSkillId: number | undefined,
): AvatarInventory {
  if (chosenSkillId !== undefined && learnedSkillIds(inventory).includes(chosenSkillId)) {
    return inventory;
  }
  const next = cloneInventory(inventory);
  const max = skillMaxCharges(newLevel);
  mapLearned(next, (entry) => ({ ...entry, uses: Math.max(0, entry.uses) + max }));
  if (chosenSkillId !== undefined && isPermanentSkillId(chosenSkillId)) {
    // A neutral copy of the same solution is folded into the learned one.
    const container: LearnedContainer = learnedContainerOf(chosenSkillId);
    next[container] = next[container].filter((entry) => entry.solutionId !== chosenSkillId);
    next[container].push(permanentEntry(chosenSkillId, max));
  }
  return next;
}

/** The skills a level-up offers: every skill of the pool not learned yet. */
export function unlearnedSkillIds(avatar: AvatarDocument, inventory: AvatarInventory | undefined = avatar.inventory): number[] {
  const learned = new Set(learnedSkillIds(inventory));
  const skillPool = skillPoolForAvatar(avatar);
  return [...skillPool.racial, ...skillPool.role].filter((id) => !learned.has(id));
}

/** Learns exactly these skills, with full charges, replacing any learned before. */
export function learnSelectedSkillsState(
  inventory: AvatarInventory,
  picks: readonly number[],
  level: number,
  day: string = skillRestoreDay(),
): AvatarInventory {
  const next = cloneInventory(inventory);
  const picked = new Set(picks);
  for (const container of LEARNED_CONTAINERS) {
    next[container] = next[container].filter((entry) => !entry.permanent && !picked.has(entry.solutionId));
  }
  for (const id of picks) {
    next[learnedContainerOf(id)].push(permanentEntry(id, skillMaxCharges(level)));
  }
  next.skillsRestoredOn = day;
  return next;
}

export class SkillSelectionRequestError extends Error {
  constructor(readonly code: SkillSelectionError | 'NO_SELECTION_PENDING' | 'AVATAR_NOT_FOUND', readonly status = 400) {
    super(code);
  }
}

/**
 * The player's (or a bot's) skill selection. Checked against the pending rule
 * on the locked rows; afterwards no choice is pending. A specialization no
 * longer held is cleared, so the avatar chooses again (D-067).
 */
/** The type most of the picked skills have, or the first pick's (D-092). */
function fittingSpecialization(picks: readonly number[], held: readonly number[]): number | null {
  const types = picks
    .map((id) => solutionCategory(solutionRecord(id)?.mSolutionType ?? 0))
    .filter((type) => held.includes(type));
  const count = (type: number): number => types.filter((entry) => entry === type).length;
  return types.reduce<number | null>((best, type) => (best === null || count(type) > count(best) ? type : best), null);
}

/** Fills the empty equipment slots with different starting items (D-092). */
function equipStartingItems(inventory: AvatarInventory): AvatarInventory {
  let next = inventory;
  normalizeEquipmentSlots(inventory.equipped).forEach((equipped, slot) => {
    const item = equipped === null
      ? next.items.find((entry) => entry.uses > 0
        && !entry.permanent
        && !normalizeEquipmentSlots(next.equipped).includes(entry.solutionId)
        && isEquippableSolution(solutionRecord(entry.solutionId)))
      : undefined;
    if (item) {
      next = equipItemInInventoryState(next, slot, item.solutionId);
    }
  });
  return next;
}

/**
 * A new avatar also gets a fitting specialization and two equipped items, so
 * the player only has to accept them (D-092). Bots choose as a reset and are
 * not affected.
 */
export async function chooseAvatarSkillsInTransaction(
  transaction: DocumentTransaction,
  playerId: string,
  avatarId: string,
  picks: readonly number[],
): Promise<AvatarDocument> {
  const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
  if (!avatar) {
    throw new SkillSelectionRequestError('AVATAR_NOT_FOUND', 404);
  }
  const inventory = (await transaction.getInventory<AvatarInventory>(playerId, avatarId))
    ?? avatar.inventory
    ?? { spellbook: [], items: [], essences: [] };
  const rule = pendingSkillSelection(avatar);
  if (!rule) {
    throw new SkillSelectionRequestError('NO_SELECTION_PENDING', 409);
  }
  const error = skillSelectionError(rule, skillPoolForAvatar(avatar), picks);
  if (error) {
    throw new SkillSelectionRequestError(error);
  }
  const isNew = avatar.skillSelection?.kind === 'creation';
  const learned = learnSelectedSkillsState(inventory, picks, avatarLevel(avatar));
  const nextInventory = isNew ? equipStartingItems(learned) : learned;
  const held = avatarHeldSpecializationTypes(nextInventory);
  const kept = typeof avatar.specialization === 'number' && !held.includes(avatar.specialization)
    ? null
    : avatar.specialization ?? null;
  const preselected = isNew && kept === null ? fittingSpecialization(picks, held) : null;
  const specialization = kept ?? preselected;
  const specializationPreselected = preselected !== null
    || (kept !== null && avatar.specializationPreselected === true);
  const updated: AvatarDocument = {
    ...avatar,
    inventory: nextInventory,
    skillSelection: null,
    specialization,
    specializationPreselected,
  };
  await transaction.setInventory(playerId, avatarId, nextInventory as never);
  await transaction.setAvatar(playerId, avatarId, {
    inventory: nextInventory,
    skillSelection: null,
    specialization,
    specializationPreselected,
  } as never, { merge: true });
  return updated;
}

export async function chooseAvatarSkills(
  playerId: string,
  avatarId: string,
  picks: unknown,
): Promise<AvatarDocument> {
  if (!Array.isArray(picks) || picks.some((id) => !Number.isInteger(id)) || picks.length > 64) {
    throw new SkillSelectionRequestError('WRONG_COUNT');
  }
  return withDocumentTransaction((transaction) =>
    chooseAvatarSkillsInTransaction(transaction, playerId, avatarId, picks as number[]));
}

/** A random valid selection, for the bots (D-081: they choose without the screen). */
export function randomSkillPicks(rule: SkillSelectionRule, skillPool: SkillPool, randomInt: RandomIntFn = defaultRandomInt): number[] {
  const take = (ids: number[], count: number): number[] => {
    const left = [...ids];
    const picked: number[] = [];
    while (picked.length < count && left.length > 0) {
      picked.push(left.splice(randomInt(0, left.length - 1), 1)[0]!);
    }
    return picked;
  };
  return take([...skillPool.racial, ...skillPool.role], rule.count);
}

/**
 * Restores the avatar's skills for today on the locked rows, if due. Cheap
 * when not due: callers may call it on every read.
 */
export async function restoreDueSkillCharges(playerId: string, avatarId: string): Promise<AvatarInventory | null> {
  const day = skillRestoreDay();
  return withDocumentTransaction(async (transaction) => {
    const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
    const inventory = await transaction.getInventory<AvatarInventory>(playerId, avatarId);
    if (!avatar || !inventory || !skillRestoreDue(inventory, day)) {
      return null;
    }
    const restored = restoreSkillChargesState(inventory, avatarLevel(avatar), day);
    await transaction.setInventory(playerId, avatarId, restored as never);
    await transaction.setAvatar(playerId, avatarId, { inventory: restored } as never, { merge: true });
    return restored;
  });
}

/**
 * Conversion of an inventory from before D-081: the racial and role skills it
 * holds (old random starts and level-up rewards, of any race or role) and the
 * Warrior's Improvised Weapon item are removed; items, essences and neutral
 * skills stay.
 */
export function stripRacialAndRoleSkills(inventory: AvatarInventory): AvatarInventory {
  const next = cloneInventory(inventory);
  next.spellbook = next.spellbook.filter((entry) => !isPermanentSkillId(entry.solutionId));
  // The old random Improvised Weapon goes; one chosen in the reset comes back as a permanent item.
  next.items = next.items.filter((entry) => entry.permanent === true || entry.solutionId !== WARRIOR_IMPROVISED_WEAPON_ID);
  if (next.equipped) {
    next.equipped = next.equipped.map((id) => (id === WARRIOR_IMPROVISED_WEAPON_ID ? null : id));
  }
  delete next.skillsRestoredOn;
  return next;
}

/** Whether the avatar's account is a bot (D-080); bots choose their skills at random. */
async function isBotPlayer(playerId: string): Promise<boolean> {
  const player = await getPlayer<{ bot?: { fixedLevel?: number } }>(playerId);
  return typeof player?.bot?.fixedLevel === 'number';
}

/**
 * The D-081 conversion of avatars from before: one transaction per avatar,
 * marked with `skillsVersion`, so running it again changes nothing. Each keeps
 * level, experience, items, essences and looks; it loses its racial and role
 * skills and gets one free skill reset. A bot picks its skills at random at
 * once. Returns how many avatars were converted.
 */
export async function convertAvatarsToPermanentSkills(randomInt: RandomIntFn = defaultRandomInt): Promise<number> {
  // Any store read creates missing tables first.
  await getPlayer('permanent-skills-schema-check');
  const result = await pool.query<{ player_id: string; id: string }>(
    `SELECT player_id, id FROM avatars WHERE COALESCE((data->>'skillsVersion')::int, 0) < $1`,
    [PERMANENT_SKILLS_VERSION],
  );
  let converted = 0;
  for (const row of result.rows) {
    const bot = await isBotPlayer(row.player_id);
    const done = await withDocumentTransaction(async (transaction) => {
      const avatar = await transaction.getAvatar<AvatarDocument & { skillsVersion?: number }>(row.player_id, row.id);
      if (!avatar || (avatar.skillsVersion ?? 0) >= PERMANENT_SKILLS_VERSION) {
        return false;
      }
      const stored = (await transaction.getInventory<AvatarInventory>(row.player_id, row.id)) ?? avatar.inventory;
      const inventory = stored ? stripRacialAndRoleSkills(stored) : undefined;
      const patch: Record<string, unknown> = {
        skillsVersion: PERMANENT_SKILLS_VERSION,
        skillSelection: { kind: 'reset' },
      };
      if (inventory) {
        await transaction.setInventory(row.player_id, row.id, inventory as never);
        patch.inventory = inventory;
      }
      if (avatar.preDeathSnapshot?.inventory) {
        patch.preDeathSnapshot = {
          ...avatar.preDeathSnapshot,
          inventory: stripRacialAndRoleSkills(avatar.preDeathSnapshot.inventory),
        };
      }
      await transaction.setAvatar(row.player_id, row.id, patch as never, { merge: true });
      if (bot && inventory && (avatar.status ?? 'active') === 'active') {
        const pending = pendingSkillSelection({ ...avatar, skillSelection: { kind: 'reset' } });
        if (pending) {
          await chooseAvatarSkillsInTransaction(
            transaction, row.player_id, row.id, randomSkillPicks(pending, skillPoolForAvatar(avatar), randomInt),
          );
        }
      }
      return true;
    });
    if (done) {
      converted += 1;
    }
  }
  return converted;
}

/** A bot (D-080/D-081) with a choice pending picks at random, on the locked rows. */
export async function chooseBotSkillsIfPending(
  transaction: DocumentTransaction,
  playerId: string,
  avatarId: string,
  randomInt: RandomIntFn = defaultRandomInt,
): Promise<boolean> {
  const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
  if (!avatar) {
    return false;
  }
  if (!pendingSkillSelection(avatar)) {
    return false;
  }
  // A bot takes the N of its (fixed) level, also for a new avatar: as a reset.
  const asReset: AvatarDocument = { ...avatar, skillSelection: { kind: 'reset' } };
  const pending = pendingSkillSelection(asReset)!;
  await transaction.setAvatar(playerId, avatarId, { skillSelection: { kind: 'reset' } } as never, { merge: true });
  await chooseAvatarSkillsInTransaction(
    transaction, playerId, avatarId, randomSkillPicks(pending, skillPoolForAvatar(avatar), randomInt),
  );
  return true;
}

/** Learned skills an avatar of this level should have; used by checks and the overview. */
export { learnedSkillCountForLevel };

export interface AdminSkillRestoreResult {
  playerId: string;
  avatarId: string;
  /** False when nothing could be restored; `reason` says why. */
  restored: boolean;
  reason?: 'AVATAR_NOT_FOUND' | 'SKILL_CHOICE_PENDING' | 'NO_LEARNED_SKILLS';
  level?: number;
  skills?: Array<{ solutionId: number; name: string; charges: number; maxCharges: number }>;
}

/**
 * Restores an avatar's learned skills now, by hand (admin tool, D-081): every
 * learned skill to the level, neutral skills untouched. The day is stamped as
 * today's restoration, so 03:00 restores as usual tomorrow. Repeating it
 * changes nothing more. An avatar whose choice is still pending is left alone.
 * The transaction signals the player's change to an open game (D-069).
 */
export async function restoreSkillChargesNow(playerId: string, avatarId: string): Promise<AdminSkillRestoreResult> {
  const day = skillRestoreDay();
  return withDocumentTransaction(async (transaction) => {
    const avatar = await transaction.getAvatar<AvatarDocument>(playerId, avatarId);
    if (!avatar) {
      return { playerId, avatarId, restored: false, reason: 'AVATAR_NOT_FOUND' };
    }
    const inventory = (await transaction.getInventory<AvatarInventory>(playerId, avatarId)) ?? avatar.inventory;
    const level = avatarLevel(avatar);
    if (pendingSkillSelection(avatar)) {
      return { playerId, avatarId, restored: false, reason: 'SKILL_CHOICE_PENDING', level };
    }
    if (!inventory || learnedSkillIds(inventory).length === 0) {
      return { playerId, avatarId, restored: false, reason: 'NO_LEARNED_SKILLS', level };
    }
    // Forced: any stamp is replaced by today's.
    const restored = restoreSkillChargesState({ ...inventory, skillsRestoredOn: undefined }, level, day);
    await transaction.setInventory(playerId, avatarId, restored as never);
    await transaction.setAvatar(playerId, avatarId, { inventory: restored } as never, { merge: true });
    const names = getSolutionMap();
    return {
      playerId,
      avatarId,
      restored: true,
      level,
      skills: learnedEntries(restored).map((entry) => ({
        solutionId: entry.solutionId,
        name: names[String(entry.solutionId)]?.mSolutionName ?? `#${entry.solutionId}`,
        charges: entry.uses,
        maxCharges: skillMaxCharges(level),
      })),
    };
  });
}

/** Restores every living avatar's learned skills now (admin tool, D-081). */
export async function restoreAllSkillChargesNow(): Promise<{ restored: number; pending: number; withoutSkills: number }> {
  await getPlayer('permanent-skills-schema-check');
  const rows = await pool.query<{ player_id: string; id: string }>(
    `SELECT player_id, id FROM avatars WHERE COALESCE(data->>'status', 'active') = 'active'`,
  );
  const totals = { restored: 0, pending: 0, withoutSkills: 0 };
  for (const row of rows.rows) {
    const result = await restoreSkillChargesNow(row.player_id, row.id);
    if (result.restored) {
      totals.restored += 1;
    } else if (result.reason === 'SKILL_CHOICE_PENDING') {
      totals.pending += 1;
    } else {
      totals.withoutSkills += 1;
    }
  }
  return totals;
}

/**
 * A permanent item learned into the skillbook (before Babuni's correction,
 * 2026-12-04, Improvised Weapon was a skill) moves to the items, with its
 * charges and its stored type taken from the data. Idempotent: nothing to
 * move, nothing changes.
 */
export function movePermanentItemsToItemsState(inventory: AvatarInventory): AvatarInventory {
  const misplaced = inventory.spellbook.filter((entry) => isPermanentItemId(entry.solutionId));
  if (misplaced.length === 0) {
    return inventory;
  }
  const next = cloneInventory(inventory);
  next.spellbook = next.spellbook.filter((entry) => !isPermanentItemId(entry.solutionId));
  for (const entry of misplaced) {
    if (!entry.permanent) {
      continue;
    }
    const existing = next.items.find((item) => item.solutionId === entry.solutionId && item.permanent);
    if (existing) {
      existing.uses = Math.max(existing.uses, entry.uses);
    } else {
      // A random (non-permanent) copy in the items is folded into the learned one.
      next.items = next.items.filter((item) => item.solutionId !== entry.solutionId);
      next.items.push(permanentEntry(entry.solutionId, entry.uses));
    }
  }
  return next;
}

/** At start-up: every avatar with a permanent item in its skillbook gets it moved to its items. */
export async function movePermanentItemsForAllAvatars(): Promise<number> {
  await getPlayer('permanent-skills-schema-check');
  const ids = JSON.stringify(PERMANENT_ITEM_IDS.map((solutionId) => ({ solutionId })));
  const result = await pool.query<{ player_id: string; id: string }>(
    `SELECT DISTINCT a.player_id, a.id FROM avatars a
       LEFT JOIN inventories i ON i.player_id = a.player_id AND i.avatar_id = a.id
      WHERE EXISTS (SELECT 1 FROM jsonb_array_elements($1::jsonb) want
                     WHERE COALESCE(i.data->'spellbook', '[]'::jsonb) @> jsonb_build_array(want)
                        OR COALESCE(a.data->'inventory'->'spellbook', '[]'::jsonb) @> jsonb_build_array(want))`,
    [ids],
  );
  let moved = 0;
  for (const row of result.rows) {
    const done = await withDocumentTransaction(async (transaction) => {
      const avatar = await transaction.getAvatar<AvatarDocument>(row.player_id, row.id);
      const stored = (await transaction.getInventory<AvatarInventory>(row.player_id, row.id)) ?? avatar?.inventory;
      if (!avatar || !stored) {
        return false;
      }
      const inventory = movePermanentItemsToItemsState(stored);
      if (inventory === stored) {
        return false;
      }
      await transaction.setInventory(row.player_id, row.id, inventory as never);
      await transaction.setAvatar(row.player_id, row.id, { inventory } as never, { merge: true });
      return true;
    });
    if (done) {
      moved += 1;
    }
  }
  return moved;
}
