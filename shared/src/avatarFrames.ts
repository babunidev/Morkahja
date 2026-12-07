/**
 * `frameType` in `server/game/frames.json` decides who may use a frame
 * (Babuni, 2026-12-07). Every list, random choice and server check uses
 * `mayUseFrame`. A type that is not listed here is open to nobody.
 */
export const FRAME_TYPE_EVERYONE = 1;
/** Only with the founder package (D-088). */
export const FRAME_TYPE_FOUNDER = 2;
/** Frame 31 carries the Urcogor expansion's id; it is open to everyone. */
export const FRAME_TYPE_URCOGOR = 1002;

export function mayUseFrame(frameType: number | undefined, founder: boolean): boolean {
  return frameType === FRAME_TYPE_EVERYONE
    || frameType === FRAME_TYPE_URCOGOR
    || (frameType === FRAME_TYPE_FOUNDER && founder);
}
