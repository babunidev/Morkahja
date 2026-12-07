/**
 * When a result can be clicked, and when its items leave (D-089): rewards and
 * losses set off late enough to land at the very moment they can be clicked.
 */

/** The pause after the last flight that gives the game its rhythm. */
export const RESULT_REST_MS = 3096;
/** One item's way to its place. */
export const ITEM_TRAVEL_MS = 684;
/** Several items leave one after another and land together. */
export const ITEM_DEPARTURE_STAGGER_MS = 130;
/** The Continue arrow (nothing to collect) fades in just before it can be used. */
export const CONTINUE_APPEAR_MS = 700;

/** From the result appearing until it can be clicked; `spentFlightMs` is the used solution's or die's way. */
export function resultReadyDelayMs(spentFlightMs: number, rewardCount: number, lossCount: number): number {
  const arrivalMs = rewardCount > 0 ? 950 : lossCount > 0 ? ITEM_TRAVEL_MS : 0;
  return spentFlightMs + arrivalMs + RESULT_REST_MS;
}

/** How long before the landing each of `count` items leaves, first to last. */
export function itemTravelTimes(count: number): number[] {
  return Array.from({ length: count }, (_, index) => ITEM_TRAVEL_MS + (count - 1 - index) * ITEM_DEPARTURE_STAGGER_MS);
}
