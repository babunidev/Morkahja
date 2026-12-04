/**
 * Solution categories (Babuni, 2026-12-04): Hunt (29 skill, 30 item) and
 * Stealth (35, 36) are one category, Ambush. The data keeps both type numbers
 * (player inventories store them); every comparison of solution types goes
 * through `solutionCategory`, so an Ambush slot takes any Ambush solution and
 * an Ambush specialization counts both.
 */
const CATEGORY_OF_TYPE: Readonly<Record<number, number>> = {
  35: 29,
  36: 30,
};

/** The category a solution type belongs to: its own type, or the one it was fused into. */
export function solutionCategory(solutionType: number): number {
  return CATEGORY_OF_TYPE[solutionType] ?? solutionType;
}

/** Whether two solution types are the same category. */
export function sameSolutionCategory(left: number | null | undefined, right: number | null | undefined): boolean {
  return typeof left === 'number' && typeof right === 'number' && solutionCategory(left) === solutionCategory(right);
}
