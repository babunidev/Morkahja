/**
 * The tooltip on screen, kept in a ref so a delayed show (300 ms after the
 * hover) sees what is on screen now, not what its render saw. Taking it
 * empties it: a tooltip is retired (faded out) once, never twice. Without this,
 * moving straight from one icon to the next faded the old tooltip out, then
 * showed it again for a second fade (Babuni's play-test, 2026-12-04).
 */
export interface ShownTooltipRef<T> {
  current: T | null;
}

export function takeShownTooltip<T>(ref: ShownTooltipRef<T>): T | null {
  const shown = ref.current;
  ref.current = null;
  return shown;
}
