/**
 * Rare appearances (D-078, Babuni 2026-12-04): when the real next geographic
 * encounter is prepared, the server rolls once. One in twenty makes this
 * appearance rare, one difficulty above its authored difficulty. The roll is
 * stored in the snapshot and never repeated for the same appearance.
 * Atranor (1) and Level Up (2) never roll. Authored data is never changed.
 */

export const RARE_APPEARANCE_ODDS = 20;
export const RARE_DIFFICULTY_STEP = 1;
/** A rare appearance gives one more reward item on a success (Babuni, 2026-12-04). */
export const RARE_EXTRA_REWARDS = 1;

const DEATH_ENCOUNTER_ID = 1;
const LEVEL_UP_ENCOUNTER_ID = 2;

export interface EncounterAppearance {
  rare: boolean;
}

export const NORMAL_APPEARANCE: EncounterAppearance = Object.freeze({ rare: false });

export function canAppearRare(encounterId: number): boolean {
  return encounterId !== DEATH_ENCOUNTER_ID && encounterId !== LEVEL_UP_ENCOUNTER_ID;
}

function defaultNextInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** One d20 for the appearance: a 20 makes it rare. Independent of the action dice. */
export function rollEncounterAppearance(
  encounterId: number,
  nextInt: (min: number, max: number) => number = defaultNextInt,
): EncounterAppearance {
  if (!canAppearRare(encounterId)) {
    return NORMAL_APPEARANCE;
  }
  return { rare: nextInt(1, RARE_APPEARANCE_ODDS) === RARE_APPEARANCE_ODDS };
}

export function effectiveEncounterDifficulty(authoredDifficulty: number, appearance: EncounterAppearance): number {
  return authoredDifficulty + (appearance.rare ? RARE_DIFFICULTY_STEP : 0);
}

/**
 * The encounter as this appearance plays it: a rare one is one difficulty
 * higher and gives one more reward item. A copy; the shared catalog record is
 * never changed. Atranor and Level Up are always returned as they are.
 */
export function encounterForAppearance<T extends {
  mEncounterID: number;
  mEncounterDifficulty: number;
  mEncounterRewardAmount: number;
}>(encounter: T, appearance: EncounterAppearance): T {
  if (!appearance.rare || !canAppearRare(encounter.mEncounterID)) {
    return encounter;
  }
  return {
    ...encounter,
    mEncounterDifficulty: effectiveEncounterDifficulty(encounter.mEncounterDifficulty, appearance),
    mEncounterRewardAmount: Math.max(0, encounter.mEncounterRewardAmount) + RARE_EXTRA_REWARDS,
  };
}

/** The appearance a stored snapshot already has; snapshots from before D-078 are normal. */
export function appearanceOfSnapshot(snapshot: { rare?: boolean }): EncounterAppearance {
  return snapshot.rare === true ? { rare: true } : NORMAL_APPEARANCE;
}
