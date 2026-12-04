/**
 * Permanent skills (D-081, Babuni 2026-12-04). Every avatar has sixteen racial
 * and role skills it can learn: twelve of its race (`mSolutionRewardType`
 * 40–43) and four of its role (37–39). A learned skill stays in the skillbook
 * for good, even at zero charges. Its daily charges equal the avatar's level
 * and are restored at 03:00 Stockholm time. Neutral skills (Learn, Trade and
 * other encounter rewards) keep being spent and removed as before.
 *
 * Shared by server and client: the pool, the families, how many skills a
 * selection takes, whether a selection is valid, and the restoration day.
 */

export const SKILL_INVENTORY_TYPE = 1;
export const ROLE_SKILL_REWARD_TYPES = [37, 38, 39] as const;
export const RACE_SKILL_REWARD_TYPES = [40, 41, 42, 43] as const;
/** Twelve racial and four role skills. */
export const MAX_LEARNED_SKILLS = 16;
/** Avatar creation: any three skills of the sixteen (Babuni, 2026-12-04; section 4 of the brief). */
export const CREATION_SKILL_PICKS = 3;
/** Restoration happens at this hour, Stockholm time, daylight saving included. */
export const SKILL_RESTORE_HOUR = 3;
export const SKILL_RESTORE_TIME_ZONE = 'Europe/Stockholm';

export type SkillFamily = 'Combat' | 'Trick' | 'Aid' | 'Social';

/**
 * Learned solutions that live in the items container (Babuni, 2026-12-04):
 * chosen like a skill (creation, reset, level-up) and kept by the permanent
 * rules (charges = level, the 03:00 restoration, level-up growth, kept at 0,
 * never lost to item losses), but used as an item: they fill item slots. The
 * data keeps them items. Improvised Weapon (10062) is the Warrior's.
 */
export const PERMANENT_ITEM_IDS: readonly number[] = [10062];

export function isPermanentItemId(solutionId: number): boolean {
  return PERMANENT_ITEM_IDS.includes(solutionId);
}

/** Where a learned solution lives: the skillbook, or the items for a permanent item. */
export function learnedContainerOf(solutionId: number): 'spellbook' | 'items' {
  return isPermanentItemId(solutionId) ? 'items' : 'spellbook';
}

/** Families and their categories, by skill solution type (`mSolutionType`). */
export const SKILL_FAMILIES: ReadonlyArray<{ family: SkillFamily; types: readonly number[] }> = [
  // 10: the Combat item Improvised Weapon, a permanent item (PERMANENT_ITEM_IDS).
  { family: 'Combat', types: [9, 10, 27, 29, 35] },
  { family: 'Trick', types: [5, 7, 13] },
  { family: 'Aid', types: [21, 25, 33] },
  { family: 'Social', types: [17, 39, 41] },
];

const CATEGORY_NAMES: Readonly<Record<number, string>> = {
  9: 'Combat',
  10: 'Combat item',
  27: 'Purge',
  29: 'Ambush',
  35: 'Ambush',
  5: 'Find',
  7: 'Open Lock',
  13: 'Climb',
  21: 'Heal',
  25: 'Aid',
  33: 'Nurture',
  17: 'Speechcraft',
  39: 'Inspiration',
  41: 'Performance',
};

export function skillCategoryName(solutionType: number): string {
  return CATEGORY_NAMES[solutionType] ?? 'Skill';
}

export function skillFamilyOf(solutionType: number): SkillFamily | null {
  return SKILL_FAMILIES.find((entry) => entry.types.includes(solutionType))?.family ?? null;
}

/** What the rules need to know about a solution. */
export interface SkillSolutionRecord {
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionRewardType: number;
  mSolutionType: number;
}

export function isRacialSkillRewardType(rewardType: number): boolean {
  return (RACE_SKILL_REWARD_TYPES as readonly number[]).includes(rewardType);
}

export function isRoleSkillRewardType(rewardType: number): boolean {
  return (ROLE_SKILL_REWARD_TYPES as readonly number[]).includes(rewardType);
}

/** A racial or role skill, or a permanent item: learned for good, never spent away. */
export function isPermanentSkillRecord(record: SkillSolutionRecord | undefined): boolean {
  return record !== undefined
    && (record.mSolutionInventoryType === SKILL_INVENTORY_TYPE || isPermanentItemId(record.mSolutionID))
    && (isRacialSkillRewardType(record.mSolutionRewardType) || isRoleSkillRewardType(record.mSolutionRewardType));
}

export interface SkillPool {
  racial: number[];
  role: number[];
}

/** Reward types of each race's and role's skills. */
export const RACE_SKILL_REWARD_TYPE: Readonly<Record<string, number>> = { Rokur: 40, Verdani: 41, Aevis: 42, Grimnir: 43 };
export const ROLE_SKILL_REWARD_TYPE: Readonly<Record<string, number>> = { Mage: 37, Warrior: 38, Rogue: 39 };

/** The avatar's sixteen skills: those of its race's and its role's reward types, by id. */
export function skillPoolFor(
  raceRewardType: number | undefined,
  roleRewardType: number | undefined,
  solutions: Iterable<SkillSolutionRecord | null | undefined>,
): SkillPool {
  const racial: number[] = [];
  const role: number[] = [];
  for (const record of solutions) {
    if (!record || !isPermanentSkillRecord(record)) {
      continue;
    }
    if (record.mSolutionRewardType === raceRewardType) {
      racial.push(record.mSolutionID);
    } else if (record.mSolutionRewardType === roleRewardType) {
      role.push(record.mSolutionID);
    }
  }
  racial.sort((left, right) => left - right);
  role.sort((left, right) => left - right);
  return { racial, role };
}

/** How many skills an avatar of this level has learned: min(16, level + 2). */
export function learnedSkillCountForLevel(level: number): number {
  const safeLevel = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return Math.min(MAX_LEARNED_SKILLS, safeLevel + 2);
}

/** Daily charges of a learned skill: the avatar's level. */
export function skillMaxCharges(level: number): number {
  return Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
}

/**
 * The skill choice an avatar still has to make before it plays. `creation`:
 * a new avatar picks any three skills of its pool. `reset`: an avatar without
 * learned skills (converted, or after a skill reset) picks any N of its pool.
 */
export type SkillSelectionKind = 'creation' | 'reset';

export interface SkillSelectionRule {
  kind: SkillSelectionKind;
  /** Skills to mark. */
  count: number;
}

export function skillSelectionRule(kind: SkillSelectionKind, level: number, pool: SkillPool): SkillSelectionRule {
  const poolSize = pool.racial.length + pool.role.length;
  if (kind === 'creation') {
    return { kind, count: Math.min(poolSize, CREATION_SKILL_PICKS) };
  }
  return { kind, count: Math.min(poolSize, learnedSkillCountForLevel(level)) };
}

export type SkillSelectionError =
  | 'WRONG_COUNT'
  | 'DUPLICATE'
  | 'NOT_IN_POOL';

/** Whether these picks fulfil the rule; null when they do. */
export function skillSelectionError(
  rule: SkillSelectionRule,
  pool: SkillPool,
  picks: readonly number[],
): SkillSelectionError | null {
  if (new Set(picks).size !== picks.length) {
    return 'DUPLICATE';
  }
  if (picks.length !== rule.count) {
    return 'WRONG_COUNT';
  }
  const racial = picks.filter((id) => pool.racial.includes(id)).length;
  const role = picks.filter((id) => pool.role.includes(id)).length;
  if (racial + role !== picks.length) {
    return 'NOT_IN_POOL';
  }
  return null;
}

/** Whether marking `id` next is allowed: in the pool, not marked, and the count not reached. */
export function canMarkSkill(rule: SkillSelectionRule, pool: SkillPool, marked: readonly number[], id: number): boolean {
  if (marked.includes(id) || marked.length >= rule.count) {
    return false;
  }
  return pool.racial.includes(id) || pool.role.includes(id);
}

const stockholmParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: SKILL_RESTORE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

/**
 * The restoration day an instant belongs to: the Stockholm calendar date,
 * turning at 03:00 local time instead of midnight (so 02:59 still counts as
 * the day before). Daylight saving is the time zone's; the wall clock decides.
 */
export function skillRestoreDay(now: number = Date.now()): string {
  const parts = Object.fromEntries(
    stockholmParts.formatToParts(new Date(now)).map((part) => [part.type, part.value]),
  ) as Record<string, string>;
  const date = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)));
  if (Number(parts.hour) < SKILL_RESTORE_HOUR) {
    date.setUTCDate(date.getUTCDate() - 1);
  }
  return date.toISOString().slice(0, 10);
}
