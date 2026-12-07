import { ANY_ACCOUNT, mayUseFrame, type AvatarFrameRule, type FrameWearer } from '@shared/avatarFrames.js';

/** A frame's entry in `frames.json`. */
export interface FrameRecord extends AvatarFrameRule {
  frameGem: number;
  /** Shown in the frame overview, when there is one (D-091). */
  frameName?: string;
  /** The achievement whose highest rank gives it (D-091). */
  frameAchievement?: string;
}

export function knownFrames(frames: ReadonlyArray<FrameRecord | null>): FrameRecord[] {
  return frames.filter((frame): frame is FrameRecord => frame !== null);
}

/** A random frame that is open to every account and fits this avatar. */
export function randomFrameFor(frames: readonly FrameRecord[], wearer: FrameWearer): FrameRecord {
  const fitting = frames.filter((frame) => mayUseFrame(frame, ANY_ACCOUNT, wearer));
  return fitting[Math.floor(Math.random() * fitting.length)]!;
}
