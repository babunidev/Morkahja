/**
 * The founder package (D-088): the two package prices and the
 * offer. The founder frame is marked in `frames.json` (avatarFrames.ts), the
 * founder die in diceCatalog.ts.
 */
export const FOUNDER_PACKAGE_EUR_CENTS = 1999;
export const COMPLETE_PACKAGE_EUR_CENTS = 1499;

export const FOUNDER_SKU = 'bundle_founder';
export const COMPLETE_SKU = 'bundle_complete';

/** For the shop's picture and text; who may use the frame is decided by its `frameType`. */
export const FOUNDER_FRAME_FILE = 'frame_101.webp';
/** Working name, not confirmed by Babuni yet. */
export const FOUNDER_FRAME_NAME = 'Frame of the First Accord';

/**
 * - `off`: nothing is offered to this account.
 * - `founder`: the founder package can be bought.
 * - `held`: every copy left is in someone's open checkout.
 * - `complete`: the founder package is sold out; the complete package can be bought.
 * - `thanks`: this account is a founder.
 */
export type PackageOfferState = 'off' | 'founder' | 'held' | 'complete' | 'thanks';

export interface PackageOfferDto {
  /** Deliberately without numbers: players don't see how many copies there are (Babuni). */
  state: PackageOfferState;
}
