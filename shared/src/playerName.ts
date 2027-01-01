export const PLAYER_NAME_MAX_LENGTH = 32;

/** Player ids start with this, so a name must not: both can be typed to find a player. */
const PLAYER_ID_PREFIX = 'player_';

/**
 * A name as it is saved: trimmed, single spaces, no control characters or
 * broken emoji halves, and at most `maxLength` UTF-16 units.
 */
export function normalizeName(name: string, maxLength: number): string {
  return name
    .replace(/\s+/gu, ' ')
    .replace(/[\p{Cc}\p{Cs}]/gu, '')
    .trim()
    .slice(0, maxLength)
    // The cut can split a pair or leave a space at the end.
    .replace(/\p{Cs}$/u, '')
    .trimEnd();
}

/** A new player's name as it is saved; empty when there is none. Stored names are never changed. */
export function normalizePlayerName(name: string): string {
  return normalizeName(name, PLAYER_NAME_MAX_LENGTH);
}

/** True for a name that looks like a player id. */
export function isReservedPlayerName(name: string): boolean {
  return normalizePlayerName(name).toLowerCase().startsWith(PLAYER_ID_PREFIX);
}
