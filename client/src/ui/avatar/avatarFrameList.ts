import { ANY_ACCOUNT, frameFits, mayUseFrame, type AvatarFrameRule, type FrameWearer } from '@shared/avatarFrames.js';
import { frameIdFromFile } from '@shared/avatarEdit.js';

/** A frame's entry in `frames.json`. */
export interface FrameRecord extends AvatarFrameRule {
  frameGem: number;
  frameID: number;
  /** Shown in the frame overview; frames without an approved name have none (D-091). */
  frameName?: string;
}

export function knownFrames(frames: ReadonlyArray<FrameRecord | null>): FrameRecord[] {
  return frames.filter((frame): frame is FrameRecord => frame !== null);
}

/** A random frame that is open to every account and fits this avatar. */
export function randomFrameFor(frames: readonly FrameRecord[], wearer: FrameWearer): FrameRecord {
  const fitting = frames.filter((frame) => mayUseFrame(frame, ANY_ACCOUNT, wearer));
  return fitting[Math.floor(Math.random() * fitting.length)]!;
}

/** A new avatar's frame: the one it was given, or another when that one is not made for its race or role. */
export function fittingFrameFile(file: string, frames: readonly FrameRecord[], wearer: FrameWearer): string {
  const frame = frames.find((entry) => entry.frameID === frameIdFromFile(file));
  return frame && !frameFits(frame, wearer) ? `frame_${randomFrameFor(frames, wearer).frameID}.webp` : file;
}
