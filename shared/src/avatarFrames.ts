import { PORTRAIT_RACE_IDS, PORTRAIT_ROLE_IDS } from './avatarEdit.js';

/**
 * Who may use a frame, from its entry in `server/game/frames.json`. Every
 * list, random choice and server check uses `mayUseFrame`.
 *
 * `frameType` decides which accounts may use it (Babuni, 2026-12-07); a type
 * that is not listed here is open to nobody. `frameRace` and `frameRole`
 * decide which avatars it fits (D-091); 0 fits all. An avatar keeps the frame
 * it already has: callers ask only about a frame that is new to it.
 */
export const FRAME_TYPE_EVERYONE = 1;
/** Only with the founder package (D-088). */
export const FRAME_TYPE_FOUNDER = 2;
/** Frame 31 carries the Urcogor expansion's id; it is open to everyone. */
export const FRAME_TYPE_URCOGOR = 1002;

export interface AvatarFrameRule {
  frameType: number;
  /** The portrait data's race and role ids (avatarEdit.ts); 0 for all. */
  frameRace: number;
  frameRole: number;
}

/** What the account brings along; frames it has earned will be listed here too (D-091). */
export interface FrameAccount {
  founder: boolean;
}

/** An account with nothing special: its frames are the ones random choices and bots use. */
export const ANY_ACCOUNT: FrameAccount = { founder: false };

export interface FrameWearer {
  race: string;
  role: string;
}

function accountMayUse({ frameType }: AvatarFrameRule, account: FrameAccount): boolean {
  return frameType === FRAME_TYPE_EVERYONE
    || frameType === FRAME_TYPE_URCOGOR
    || (frameType === FRAME_TYPE_FOUNDER && account.founder);
}

/** Whether the frame is made for the avatar's race and role. */
export function frameFits(frame: AvatarFrameRule, { race, role }: FrameWearer): boolean {
  return (frame.frameRace === 0 || frame.frameRace === PORTRAIT_RACE_IDS[race])
    && (frame.frameRole === 0 || frame.frameRole === PORTRAIT_ROLE_IDS[role]);
}

export function mayUseFrame(
  frame: AvatarFrameRule | null | undefined,
  account: FrameAccount,
  wearer: FrameWearer,
): boolean {
  return Boolean(frame) && accountMayUse(frame!, account) && frameFits(frame!, wearer);
}
