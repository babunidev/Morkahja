import { PORTRAIT_RACE_IDS, PORTRAIT_ROLE_IDS, frameIdFromFile, normalizeAvatarName, portraitIdFromFile } from '@shared/avatarEdit.js';
import { ANY_ACCOUNT, mayUseFrame } from '@shared/avatarFrames.js';
import { PERMANENT_SKILLS_VERSION, restoreDueSkillCharges, skillRestoreDue } from './permanentSkillService.js';
import type { AvatarDocument, AvatarInventory } from '../types/avatar.js';
import { avatarHeldSpecializationTypes } from './avatarPresentation.js';
import { readAvatarLifeStatus } from './avatarDeathService.js';
import type { PlayerDocument } from '../types/player.js';
import { loadAvatar } from './encounterPersistence.js';
import {
  createInitialAvatarInventory,
  loadInventory,
} from './inventoryService.js';
import {
  deleteActiveEncounter,
  deleteAvatar,
  deleteInventory,
  deleteProgression,
  getPlayer,
  listAvatars,
  pool,
  setPlayer,
  withDocumentTransaction,
  type DocumentTransaction,
} from '../db/postgresDocumentStore.js';
import { getExpansionById, getExpansions, getFramesData, getPortraitsData } from './gameData.js';
import { readAvatarDisplayTitle } from '../domain/achievements/achievementTitles.js';
import {
  recordAvatarCreatedEvent,
  recordGemsDonatedEvent,
  recordGemsReceivedEvent,
} from './gameEventService.js';

export class InsufficientGemsForDonationError extends Error {
  constructor() {
    super('Insufficient yellow red gems for donation');
    this.name = 'InsufficientGemsForDonationError';
  }
}

export class ExpansionNotFoundError extends Error {
  constructor() {
    super('Expansion not found');
    this.name = 'ExpansionNotFoundError';
  }
}

/** A homeland is earned through Homecoming, never bought with gems (D-065). */
export class HomelandNotForSaleError extends Error {
  constructor() {
    super('A homeland is earned by playing its people');
    this.name = 'HomelandNotForSaleError';
  }
}

export class ExpansionInactiveError extends Error {
  constructor() {
    super('Expansion is not available');
    this.name = 'ExpansionInactiveError';
  }
}

export class ExpansionAlreadyUnlockedError extends Error {
  constructor() {
    super('Expansion already unlocked');
    this.name = 'ExpansionAlreadyUnlockedError';
  }
}

export class InsufficientGemsForExpansionError extends Error {
  constructor() {
    super('Insufficient yellow red gems for expansion unlock');
    this.name = 'InsufficientGemsForExpansionError';
  }
}

const DEFAULT_UNLOCKED_EXPANSIONS = [0];
export const MAX_PLAYER_AVATARS = 3;

export class AvatarLimitReachedError extends Error {
  constructor() {
    super(`Players may have at most ${MAX_PLAYER_AVATARS} avatars`);
    this.name = 'AvatarLimitReachedError';
  }
}

/** Selecting an avatar this player does not have. */
export class AvatarNotFoundError extends Error {
  constructor() {
    super('Avatar not found');
    this.name = 'AvatarNotFoundError';
  }
}

export type AvatarRace = 'Rokur' | 'Verdani' | 'Aevis' | 'Grimnir';
export type AvatarRole = 'Mage' | 'Warrior' | 'Rogue';

export interface PersistedAvatarPayload {
  id: string;
  name: string;
  race: AvatarRace;
  role: AvatarRole;
  portrait: string;
  frame: string;
  createdAt?: number;
  lastPlayedAt?: number;
  displayTitle?: string | null;
}

export function uniqueSortedExpansionIds(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

export function readYellowRedGemBalance(
  currencies: PlayerDocument['currencies'] | undefined,
): number {
  const gems = currencies?.yellow_red_gem;

  if (typeof gems === 'number' && Number.isFinite(gems)) {
    return Math.max(0, Math.floor(gems));
  }

  if (typeof gems === 'string') {
    const parsed = Number(gems);

    if (Number.isFinite(parsed)) {
      return Math.max(0, Math.floor(parsed));
    }
  }

  return 0;
}

function uniqueSorted(values: number[]): number[] {
  return uniqueSortedExpansionIds(values);
}

function normalizeUnlockedExpansions(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return uniqueSorted(
    value.filter((entry): entry is number => Number.isInteger(entry)),
  );
}

export async function loadPlayer(
  playerId: string,
): Promise<PlayerDocument | null> {
  const data = await getPlayer<Partial<PlayerDocument>>(playerId);

  if (!data) {
    return null;
  }

  const now = Date.now();

  return {
    ...data,
    playerId: typeof data.playerId === 'string' ? data.playerId : playerId,
    playerName: typeof data.playerName === 'string' ? data.playerName : playerId,
    identityPublicKey: typeof data.identityPublicKey === 'string' ? data.identityPublicKey : '',
    activeSessionId: typeof data.activeSessionId === 'string' ? data.activeSessionId : null,
    activeSessionExpiresAt: typeof data.activeSessionExpiresAt === 'number' ? data.activeSessionExpiresAt : null,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : now,
    lastPlayedAt: typeof data.lastPlayedAt === 'number' ? data.lastPlayedAt : now,
    unlockedExpansions: normalizeUnlockedExpansions(data.unlockedExpansions),
    currencies: {
      ...(typeof data.currencies === 'object' && data.currencies !== null ? data.currencies : {}),
      yellow_red_gem: readYellowRedGemBalance(data.currencies),
    },
  };
}

export async function ensurePlayerUnlockedExpansions(
  playerId: string,
  unlockedExpansions = DEFAULT_UNLOCKED_EXPANSIONS,
): Promise<number[]> {
  // Merge unlocked expansions while holding the player row lock so purchases cannot be lost.
  return withDocumentTransaction(async (transaction) => {
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    const merged = uniqueSorted([
      ...normalizeUnlockedExpansions(player?.unlockedExpansions),
      ...unlockedExpansions,
    ]);
    const next = merged.length > 0 ? merged : DEFAULT_UNLOCKED_EXPANSIONS;
    await transaction.setPlayer(playerId, { unlockedExpansions: next }, { merge: true });
    return next;
  });
}

export async function getPlayerUnlockedExpansions(
  playerId: string,
): Promise<number[]> {
  const player = await loadPlayer(playerId);
  const base = player?.unlockedExpansions && player.unlockedExpansions.length > 0
    ? player.unlockedExpansions
    : DEFAULT_UNLOCKED_EXPANSIONS;

  return base;
}

/**
 * A lore-gem claim key is unique per player and encounter. Uses the caller's
 * transaction and row lock, so a room commit and its gem grant cannot diverge.
 */
export async function grantPlayerYellowRedGemsInTransaction(
  transaction: DocumentTransaction,
  playerId: string,
  amount: number,
  loreGemClaimKey?: string,
  source: 'lore_gem' | 'top_roll' = 'lore_gem',
): Promise<{ currencies: NonNullable<PlayerDocument['currencies']>; granted: boolean }> {
  if (amount > 0 && !loreGemClaimKey?.trim()) {
    throw new Error('loreGemClaimKey is required when granting yellow_red_gem');
  }
  const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
  const currentCurrencies = player?.currencies ?? {};
  const claims = player?.loreGemClaims ?? {};
  const alreadyClaimed = Boolean(loreGemClaimKey && claims[loreGemClaimKey] === true);
  const currentAmount = readYellowRedGemBalance(currentCurrencies);
  const granted = amount > 0 && !alreadyClaimed;
  const currencies = {
    ...currentCurrencies,
    yellow_red_gem: currentAmount + (alreadyClaimed ? 0 : amount),
  };

  if (!alreadyClaimed || amount !== 0) {
    await transaction.setPlayer(playerId, {
      currencies,
      ...(loreGemClaimKey ? { loreGemClaims: { ...claims, [loreGemClaimKey]: true } } : {}),
      updatedAt: Date.now(),
    }, { merge: true });
  }

  if (granted) {
    transaction.onCommit(() => recordGemsReceivedEvent(playerId, amount, {
      encounterKey: loreGemClaimKey,
      source: loreGemClaimKey ? source : 'general',
    }));
  }

  return { currencies, granted };
}

export async function addPlayerYellowRedGems(
  playerId: string,
  amount: number,
  loreGemClaimKey?: string,
): Promise<{ currencies: NonNullable<PlayerDocument['currencies']>; granted: boolean }> {
  return withDocumentTransaction((transaction) =>
    grantPlayerYellowRedGemsInTransaction(transaction, playerId, amount, loreGemClaimKey));
}

export async function donatePlayerYellowRedGems(
  playerId: string,
  amount: number,
): Promise<{
  currencies: NonNullable<PlayerDocument['currencies']>;
  donated: number;
}> {
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new Error(`Invalid donation amount: ${amount}`);
  }

  const { currencies, donated } = await withDocumentTransaction(async (transaction) => {
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    const currentCurrencies = player?.currencies ?? {};
    const currentAmount = typeof currentCurrencies.yellow_red_gem === 'number'
      ? currentCurrencies.yellow_red_gem
      : 0;
    const donatedAmount = Math.min(amount, currentAmount);

    if (donatedAmount <= 0) {
      throw new InsufficientGemsForDonationError();
    }

    const nextCurrencies = {
      ...currentCurrencies,
      yellow_red_gem: currentAmount - donatedAmount,
    };

    await transaction.setPlayer(
      playerId,
      {
        currencies: nextCurrencies,
        updatedAt: Date.now(),
      },
      { merge: true },
    );

    return { currencies: nextCurrencies, donated: donatedAmount };
  });

  await recordGemsDonatedEvent(playerId, donated);

  return { currencies, donated };
}

export async function unlockPlayerExpansion(
  playerId: string,
  expansionId: number,
): Promise<{
  currencies: NonNullable<PlayerDocument['currencies']>;
  unlockedExpansions: number[];
  expansionId: number;
  spent: number;
}> {
  if (!Number.isInteger(expansionId) || expansionId <= 0) {
    throw new Error(`Invalid expansion id: ${expansionId}`);
  }

  const expansion = getExpansionById(expansionId);

  if (!expansion) {
    throw new ExpansionNotFoundError();
  }

  if (expansion.mExtensioHomelandOf?.length) {
    throw new HomelandNotForSaleError();
  }
  if (!expansion.mExtensioActive) {
    throw new ExpansionInactiveError();
  }
  // A price that is missing or not a whole number of 0 or more (a data
  // mistake, or a future region without a price) would add gems or set the
  // balance to NaN: such an expansion cannot be bought.
  const price = expansion.mExtensioCost;
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 0) {
    throw new ExpansionInactiveError();
  }

  const { currencies, nextUnlockedExpansions } = await withDocumentTransaction(async (transaction) => {
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    if (!player) {
      throw new Error(`Player not found: ${playerId}`);
    }

    const baseUnlocked = normalizeUnlockedExpansions(player.unlockedExpansions);
    const unlockedExpansions = baseUnlocked.length > 0 ? baseUnlocked : DEFAULT_UNLOCKED_EXPANSIONS;
    if (unlockedExpansions.includes(expansionId)) {
      throw new ExpansionAlreadyUnlockedError();
    }

    const cost = price;
    const currentCurrencies = player.currencies ?? {};
    const currentGems = typeof currentCurrencies.yellow_red_gem === 'number'
      ? currentCurrencies.yellow_red_gem
      : 0;
    if (currentGems < cost) {
      throw new InsufficientGemsForExpansionError();
    }

    const nextCurrencies = {
      ...currentCurrencies,
      yellow_red_gem: currentGems - cost,
    };
    const nextUnlocked = uniqueSorted([...baseUnlocked, expansionId]);

    await transaction.setPlayer(
      playerId,
      {
        currencies: nextCurrencies,
        unlockedExpansions: nextUnlocked,
        pendingExpansionReveals: withExpansionReveal(player, expansionId),
        updatedAt: Date.now(),
      },
      { merge: true },
    );

    return { currencies: nextCurrencies, nextUnlockedExpansions: nextUnlocked };
  });

  return {
    currencies,
    unlockedExpansions: nextUnlockedExpansions,
    expansionId,
    spent: price,
  };
}

function normalizeExpansionReveals(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is number => Number.isInteger(entry) && entry > 0)
    : [];
}

/** The reveal queue with one more expansion whose unlock card is due (D-068). */
function withExpansionReveal(player: Partial<PlayerDocument>, expansionId: number): number[] {
  return uniqueSorted([...normalizeExpansionReveals(player.pendingExpansionReveals), expansionId]);
}

/** Expansions whose unlock card the player has not seen yet (D-068). */
export async function getPendingExpansionReveals(playerId: string): Promise<number[]> {
  const player = await getPlayer<Partial<PlayerDocument>>(playerId);
  return normalizeExpansionReveals(player?.pendingExpansionReveals);
}

/** Achievement frames whose unlock screen the player has not answered yet (D-091). */
export async function getPendingFrameReveals(playerId: string): Promise<number[]> {
  return (await getPlayer<Partial<PlayerDocument>>(playerId))?.pendingFrameReveals ?? [];
}

/** The player closed a frame's unlock screen with Continue; its free equip stays. */
export async function acknowledgeFrameReveal(playerId: string, frameId: number): Promise<void> {
  await withDocumentTransaction(async (transaction) => {
    const pending = (await transaction.getPlayer<Partial<PlayerDocument>>(playerId))?.pendingFrameReveals ?? [];
    if (pending.includes(frameId)) {
      await transaction.setPlayer(playerId, { pendingFrameReveals: pending.filter((id) => id !== frameId) }, { merge: true });
    }
  });
}

/** The player closed an expansion's unlock card with Proceed. */
export async function acknowledgeExpansionReveal(playerId: string, expansionId: number): Promise<number[]> {
  return withDocumentTransaction(async (transaction) => {
    const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
    const current = normalizeExpansionReveals(player?.pendingExpansionReveals);
    const next = current.filter((entry) => entry !== expansionId);
    if (player && next.length !== current.length) {
      await transaction.setPlayer(playerId, { pendingExpansionReveals: next }, { merge: true });
    }
    return next;
  });
}

/**
 * Grant an expansion without spending gems (used by real-money purchases).
 * Idempotent: granting an already-unlocked expansion is a no-op.
 */
export async function grantPlayerExpansion(
  playerId: string,
  expansionId: number,
  transaction?: DocumentTransaction,
): Promise<{
  unlockedExpansions: number[];
  expansionId: number;
  alreadyUnlocked: boolean;
}> {
  if (!Number.isInteger(expansionId) || expansionId <= 0) {
    throw new Error(`Invalid expansion id: ${expansionId}`);
  }

  const expansion = getExpansionById(expansionId);

  if (!expansion) {
    throw new ExpansionNotFoundError();
  }

  const applyGrant = async (currentTransaction: DocumentTransaction) => {
    const player = await currentTransaction.getPlayer<Partial<PlayerDocument>>(playerId);
    if (!player) {
      throw new Error(`Player not found: ${playerId}`);
    }

    const baseUnlocked = normalizeUnlockedExpansions(player.unlockedExpansions);
    const unlockedExpansions = baseUnlocked.length > 0 ? baseUnlocked : DEFAULT_UNLOCKED_EXPANSIONS;

    if (unlockedExpansions.includes(expansionId)) {
      return { unlockedExpansions, expansionId, alreadyUnlocked: true };
    }

    const nextUnlocked = uniqueSorted([...unlockedExpansions, expansionId]);

    await currentTransaction.setPlayer(
      playerId,
      {
        unlockedExpansions: nextUnlocked,
        pendingExpansionReveals: withExpansionReveal(player, expansionId),
        updatedAt: Date.now(),
      },
      { merge: true },
    );

    return { unlockedExpansions: nextUnlocked, expansionId, alreadyUnlocked: false };
  };
  return transaction ? applyGrant(transaction) : withDocumentTransaction(applyGrant);
}

/**
 * An all-expansions bundle (Babuni, 2026-11-26): the account owns every
 * expansion in the catalog, active or not yet, and is marked so that later
 * expansions are added too. Idempotent; writes only when something changes.
 * Owning an inactive expansion opens nothing: its encounters stay closed
 * until it is switched on (D-063).
 */
export async function grantAllExpansions(
  playerId: string,
  transaction?: DocumentTransaction,
): Promise<number[]> {
  const applyGrant = async (currentTransaction: DocumentTransaction) => {
    const player = await currentTransaction.getPlayer<Partial<PlayerDocument>>(playerId);
    if (!player) {
      throw new Error(`Player not found: ${playerId}`);
    }
    const current = normalizeUnlockedExpansions(player.unlockedExpansions);
    const next = uniqueSorted([
      ...(current.length > 0 ? current : DEFAULT_UNLOCKED_EXPANSIONS),
      ...getExpansions().map((entry) => entry.mExtensioID),
    ]);
    if (player.allExpansions !== true || next.length !== current.length) {
      await currentTransaction.setPlayer(
        playerId,
        { unlockedExpansions: next, allExpansions: true, updatedAt: Date.now() },
        { merge: true },
      );
    }
    return next;
  };
  return transaction ? applyGrant(transaction) : withDocumentTransaction(applyGrant);
}

/**
 * At start-up: everyone who bought an all-expansions bundle (marked, or found
 * in the purchase records from before the mark existed) owns every expansion
 * now in the catalog. Returns how many accounts were checked.
 */
export async function syncAllExpansionOwners(bundleBuyerIds: readonly string[]): Promise<number> {
  const marked = await pool.query<{ id: string }>(
    `SELECT id FROM players WHERE data->>'allExpansions' = 'true'`,
  );
  const ids = new Set([...marked.rows.map((row) => row.id), ...bundleBuyerIds]);
  for (const id of ids) {
    const exists = await getPlayer<Partial<PlayerDocument>>(id);
    if (exists) {
      await grantAllExpansions(id);
    }
  }
  return ids.size;
}

export async function migrateAvatarUnlockedExpansionsToPlayer(
  playerId: string,
  avatarId: string,
  avatar: AvatarDocument,
): Promise<void> {
  void playerId;
  void avatarId;
  void avatar;
}

function roleRewardType(role: AvatarRole): 37 | 38 | 39 {
  switch (role) {
    case 'Mage':
      return 37;
    case 'Warrior':
      return 38;
    case 'Rogue':
      return 39;
  }
}

function raceRewardType(race: AvatarRace): 40 | 41 | 42 | 43 {
  switch (race) {
    case 'Rokur':
      return 40;
    case 'Verdani':
      return 41;
    case 'Aevis':
      return 42;
    case 'Grimnir':
      return 43;
  }
}

/** A frame this account or avatar may not use (avatarFrames.ts), or a portrait that does not exist or fit the race and role. */
export class AvatarPictureRefusedError extends Error {
  constructor() {
    super('This avatar picture cannot be used');
    this.name = 'AvatarPictureRefusedError';
  }
}

/** A plain file name: no folders or encoded characters that could lead to an exclusive frame. */
const PLAIN_PICTURE_NAME = /^[A-Za-z0-9_-]+(\.webp)?$/;

/**
 * Same soul, same avatar (Babuni, D-091): a fallen avatar that returns keeps
 * its portrait and frame, whatever the rules say. Only the player's own fallen avatar
 * with exactly this look counts, and each one returns like this once.
 */
async function claimSameSoulLook(
  transaction: DocumentTransaction,
  playerId: string,
  payload: PersistedAvatarPayload,
  fallenAvatarId: string,
): Promise<boolean> {
  const fallen = await transaction.getAvatar<AvatarDocument>(playerId, fallenAvatarId);
  if (
    !fallen
    || readAvatarLifeStatus(fallen) !== 'deceased'
    || fallen.returnedAs
    || fallen.frame !== payload.frame
    || fallen.portrait !== payload.portrait
    || fallen.race !== payload.race
    || fallen.role !== payload.role
  ) {
    return false;
  }
  await transaction.setAvatar(playerId, fallenAvatarId, { returnedAs: payload.id }, { merge: true });
  return true;
}

function portraitFits({ portrait, race, role }: PersistedAvatarPayload): boolean {
  const id = portraitIdFromFile(portrait);
  const entry = id === null ? undefined : getPortraitsData().Avatar.find((candidate) => candidate?.avatarID === id);
  return Boolean(entry)
    && entry!.avatarRace === PORTRAIT_RACE_IDS[race]
    && entry!.avatarRole === PORTRAIT_ROLE_IDS[role];
}

interface SaveAvatarOptions {
  /** The creation screen's path: the look must be real, and the new avatar chooses its skills before it plays (D-081). */
  viaCreation?: boolean;
  /** The fallen avatar that returns as this new one. */
  sameSoulOf?: string;
  /** Never create one. */
  mustExist?: boolean;
}

/** The caller holds the player's lock. */
async function assertAvatarSlotFree(transaction: DocumentTransaction, playerId: string): Promise<void> {
  const avatars = await transaction.query<{ data: AvatarDocument }>('SELECT data FROM avatars WHERE player_id = $1', [playerId]);
  const living = avatars.rows.filter(({ data }) => {
    const status = readAvatarLifeStatus(data);
    return status !== 'deceased' && status !== 'failed';
  });
  if (living.length >= MAX_PLAYER_AVATARS) {
    throw new AvatarLimitReachedError();
  }
}

async function assertAvatarPicturesAllowed(
  transaction: DocumentTransaction,
  playerId: string,
  payload: PersistedAvatarPayload,
  existing: AvatarDocument | null,
  { viaCreation = false, sameSoulOf }: SaveAvatarOptions,
): Promise<void> {
  if (!existing && sameSoulOf && await claimSameSoulLook(transaction, playerId, payload, sameSoulOf)) {
    return;
  }
  // A real portrait of this race and role, which also means a real race and role.
  if (!existing && viaCreation && !portraitFits(payload)) {
    throw new AvatarPictureRefusedError();
  }
  if (payload.portrait !== existing?.portrait && !PLAIN_PICTURE_NAME.test(payload.portrait)) {
    throw new AvatarPictureRefusedError();
  }
  if (payload.frame === existing?.frame) {
    return;
  }
  if (!PLAIN_PICTURE_NAME.test(payload.frame)) {
    throw new AvatarPictureRefusedError();
  }
  const frameId = frameIdFromFile(payload.frame);
  if (frameId === null) {
    return; // Not the name of a frame picture.
  }
  const frame = getFramesData().Frames[frameId];
  if (mayUseFrame(frame, ANY_ACCOUNT, payload)) {
    return;
  }
  const player = await transaction.getPlayer<Partial<PlayerDocument>>(playerId);
  if (!mayUseFrame(frame, player ?? ANY_ACCOUNT, payload)) {
    throw new AvatarPictureRefusedError();
  }
}

export async function savePlayerAvatar(
  playerId: string,
  payload: PersistedAvatarPayload,
  options: SaveAvatarOptions = {},
): Promise<AvatarDocument> {
  const now = Date.now();

  await ensurePlayerUnlockedExpansions(playerId);

  // Construct the full avatar only after locking its latest row.
  const { avatar, created } = await withDocumentTransaction(async (transaction) => {
    let existing = await transaction.getAvatar<AvatarDocument>(playerId, payload.id);
    if (!existing) {
      if (options.mustExist) {
        throw new AvatarNotFoundError();
      }
      // Avatars created at the same time are counted one after another, under the player's lock.
      await transaction.getPlayer(playerId);
      existing = await transaction.getAvatar<AvatarDocument>(playerId, payload.id);
      if (!existing) {
        await assertAvatarSlotFree(transaction, playerId);
      }
    }
    // The request describes a new avatar. An existing one keeps what is stored: race and
    // role never change, and only Edit avatar changes name, portrait and frame (D-091).
    const identity: PersistedAvatarPayload = {
      ...payload,
      name: existing?.name || normalizeAvatarName(payload.name),
      race: existing?.race ?? payload.race,
      role: existing?.role ?? payload.role,
      portrait: existing?.portrait || payload.portrait,
      frame: existing?.frame || payload.frame,
      createdAt: existing?.createdAt ?? payload.createdAt ?? now,
    };
    await assertAvatarPicturesAllowed(transaction, playerId, identity, existing, options);
    const profile: AvatarDocument['profile'] = {
      ...existing?.profile,
      raceRewardType: raceRewardType(identity.race),
      roleRewardType: roleRewardType(identity.role),
      displayTitle: Object.prototype.hasOwnProperty.call(payload, 'displayTitle')
        ? (typeof payload.displayTitle === 'string'
          ? payload.displayTitle.trim() || null
          : null)
        : readAvatarDisplayTitle(existing ?? {}),
    };
    const storedInventory = await transaction.getInventory<AvatarInventory>(playerId, payload.id);
    // Create starting items exactly once and persist them with the avatar.
    // Returning an empty avatar inventory until a later write can mislead the client.
    const inventory = existing?.inventory
      ?? storedInventory
      ?? createInitialAvatarInventory(profile);
    const avatar: AvatarDocument = {
      ...existing,
      id: payload.id,
      name: identity.name,
      race: identity.race,
      role: identity.role,
      level: typeof existing?.level === 'number' ? existing.level : 1,
      experience: typeof existing?.experience === 'number' ? existing.experience : 0,
      portrait: identity.portrait,
      frame: identity.frame,
      createdAt: identity.createdAt,
      lastPlayedAt: now,
      profile,
      progression: existing?.progression ?? {},
      activeEncounter: existing?.activeEncounter ?? null,
      inventory,
      // A new avatar's starting skills are where free specialization changes start counting (2026-11-26).
      ...(existing ? {} : { specializationTypesSeen: avatarHeldSpecializationTypes(inventory), specializationFreeChanges: 0 }),
      // A new avatar chooses two racial and one role skill before it plays (D-081).
      ...(existing ? {} : {
        skillsVersion: PERMANENT_SKILLS_VERSION,
        ...(options.viaCreation ? { skillSelection: { kind: 'creation' as const } } : {}),
      }),
    };
    await transaction.setAvatar(playerId, payload.id, avatar, { merge: true });
    if (!existing) {
      await transaction.setInventory(playerId, payload.id, inventory);
    }
    return { avatar, created: !existing };
  });

  if (created) {
    await recordAvatarCreatedEvent(playerId, avatar);
  }
  return avatar;
}

export async function selectPlayerAvatar(
  playerId: string,
  payload: PersistedAvatarPayload,
): Promise<AvatarDocument> {
  const existing = await loadAvatar(playerId, payload.id);
  if (existing) {
    const status = existing.status ?? 'active';
    if (status === 'deceased') {
      throw new Error('Avatar is deceased');
    }
    if (status === 'failed') {
      throw new Error('Avatar cannot be selected while failed');
    }
  }

  const avatar = await savePlayerAvatar(playerId, payload, { mustExist: true });

  await setPlayer(
    playerId,
    {
      activeAvatarId: payload.id,
      lastInteractionAt: Date.now(),
      updatedAt: Date.now(),
    },
    { merge: true },
  );

  return avatar;
}

export async function loadPlayerAvatars(playerId: string): Promise<AvatarDocument[]> {
  const avatars = await listAvatars<AvatarDocument>(playerId);

  return Promise.all(avatars.map(async (avatar) => {
    const avatarId = avatar.data.id ?? avatar.id;
    const inventory = avatar.data.inventory ?? await loadInventory(playerId, avatarId);
    // Daily skill restoration (D-081), applied when the avatar is read.
    const restored = skillRestoreDue(inventory) ? await restoreDueSkillCharges(playerId, avatarId) : null;

    return {
      ...avatar.data,
      id: avatarId,
      inventory: restored ?? inventory,
    };
  }));
}

export async function loadPlayerActiveAvatar(playerId: string): Promise<AvatarDocument | null> {
  const player = await loadPlayer(playerId);
  const activeAvatarId = player?.activeAvatarId;

  if (typeof activeAvatarId !== 'string') {
    return null;
  }

  const avatar = await loadAvatar(playerId, activeAvatarId);

  if (!avatar || readAvatarLifeStatus(avatar) === 'deceased') {
    return null;
  }

  const inventory = avatar.inventory ?? await loadInventory(playerId, activeAvatarId);
  const restored = skillRestoreDue(inventory) ? await restoreDueSkillCharges(playerId, activeAvatarId) : null;
  return {
    ...avatar,
    id: avatar.id ?? activeAvatarId,
    inventory: restored ?? inventory,
  };
}

export async function deletePlayerAvatar(playerId: string, avatarId: string): Promise<void> {
  await deleteActiveEncounter(playerId, avatarId);
  await deleteInventory(playerId, avatarId);
  await deleteProgression(playerId, avatarId);
  await deleteAvatar(playerId, avatarId);
  await setPlayer(
    playerId,
    {
      activeAvatarId: null,
      updatedAt: Date.now(),
    },
    { merge: true },
  );
}
