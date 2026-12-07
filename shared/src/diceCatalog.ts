export const DICE_UI_ROOT = '/UI/09_GAME/DIE';

export const DICE_IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'founder'] as const;

export type DiceId = (typeof DICE_IDS)[number];

export const DEFAULT_DICE_ID: DiceId = 'a';

/** Only in the founder package (D-088): never sold alone, in the dice bundle or for gems. */
export const FOUNDER_DICE_ID: DiceId = 'founder';

/** The dice sold one by one, for gems and in the dice bundle. */
export const SOLD_DICE_IDS: DiceId[] = DICE_IDS.filter((id) => id !== DEFAULT_DICE_ID && id !== FOUNDER_DICE_ID);

export const DEFAULT_UNLOCKED_DICE_IDS: DiceId[] = [DEFAULT_DICE_ID];

export const DICE_UNLOCK_GEM_COST = 50;

/** Real-money price (EUR, in cents) to unlock any single dice skin. */
export const DICE_UNLOCK_EUR_CENTS = 149;

export function isDiceId(value: unknown): value is DiceId {
  return typeof value === 'string' && (DICE_IDS as readonly string[]).includes(value);
}

export function diceButtonAssetPath(diceId: DiceId): string {
  return `${DICE_UI_ROOT}/im_button_dice_${diceId}.webp`;
}

export function normalizeUnlockedDiceIds(value: unknown): DiceId[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_UNLOCKED_DICE_IDS];
  }

  const unlocked = value.filter(isDiceId);

  if (!unlocked.includes(DEFAULT_DICE_ID)) {
    unlocked.unshift(DEFAULT_DICE_ID);
  }

  return [...new Set(unlocked)].sort(
    (left, right) => DICE_IDS.indexOf(left) - DICE_IDS.indexOf(right),
  );
}

export function normalizeSelectedDiceId(
  value: unknown,
  unlockedDiceIds: DiceId[],
): DiceId {
  if (isDiceId(value) && unlockedDiceIds.includes(value)) {
    return value;
  }

  return DEFAULT_DICE_ID;
}

const DICE_NAMES: Record<DiceId, string> = {
  a: 'Frostchalk',
  b: 'Urbronze',
  c: 'Ashmaw',
  d: 'Grimroot',
  e: 'Wellwater',
  f: 'Cloudbone',
  founder: 'Confluence', // Working name and PLACEHOLDER art (D-088).
};

const DICE_DESCRIPTIONS: Record<DiceId, string> = {
  a: 'Pale runes on frost-white bone—the die every new traveler starts with.',
  b: 'Heavy bronze pips that warm in your palm like banked coals.',
  c: 'Charred bone marked with Ashlands teeth; it clatters like dry kindling.',
  d: 'Knotted grimwood that lands with a low, stubborn thud.',
  e: 'River-polished stone, cool even after long days on the road.',
  f: 'Hollow sky-ivory so light it seems to skim above the table.',
  founder: 'Carried only by the founders of Morkahja.',
};

export function diceDisplayName(diceId: DiceId): string {
  return DICE_NAMES[diceId];
}

export interface DiceCatalogEntry {
  id: DiceId;
  label: string;
  description: string;
  assetPath: string;
  gemUnlockCost: number;
  eurUnlockCents: number;
}

export const DICE_CATALOG: DiceCatalogEntry[] = DICE_IDS.map((id) => ({
  id,
  label: DICE_NAMES[id],
  description: DICE_DESCRIPTIONS[id],
  assetPath: diceButtonAssetPath(id),
  gemUnlockCost: SOLD_DICE_IDS.includes(id) ? DICE_UNLOCK_GEM_COST : 0,
  eurUnlockCents: SOLD_DICE_IDS.includes(id) ? DICE_UNLOCK_EUR_CENTS : 0,
}));
