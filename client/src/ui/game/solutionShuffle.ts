import { createIconFlyer, flyerImage, getEncounterArtRect } from './rewardFlyAnimation.js';

/**
 * The solution shuffle (Babuni, 2026-12-08): while the player waits for the
 * result, random solutions pop up in the middle of the encounter one after
 * another, as if it were looking through them: "this one no, this one no, this
 * one". Each grows out of the middle, already drifting a little to one side,
 * then shrinks and fades away there. The pictures are what this encounter can
 * give the avatar (`possibleRewardIds`), never drawn from the real result.
 */

/** The feel of the shuffle, all in one place. */
export const SHUFFLE = {
  /** One picture from appearing to gone. */
  lifeMs: 780,
  /** The shortest time from one picture to the next; less than `lifeMs` lets them overlap. */
  everyMs: 620,
  /** When a picture is fully grown and when it starts to shrink, as parts of its life. */
  grownAt: 0.4,
  shrinkAt: 0.6,
  /** Picture size, as a part of the encounter picture's shorter side. */
  size: 0.3,
  /** How far a picture drifts in its life, as a part of its own size. */
  drift: 0.45,
  /** The next picture drifts at least this many degrees away from the last one's direction. */
  turnDegrees: 80,
  /** The pause after the used solution is gone, and before the real reward or loss leaves. */
  leadMs: 60,
  tailMs: 60,
} as const;

/** When each picture starts within a wait of `waitMs`: whole ones only, the last gone just before the end. */
export function shuffleStartTimes(waitMs: number): number[] {
  const lastStart = waitMs - SHUFFLE.tailMs - SHUFFLE.lifeMs;
  const room = lastStart - SHUFFLE.leadMs;
  if (room < 0) {
    return [];
  }
  const steps = Math.floor(room / SHUFFLE.everyMs);
  return Array.from({ length: steps + 1 }, (_, index) => (
    SHUFFLE.leadMs + (steps > 0 ? (index * room) / steps : 0)
  ));
}

/** `count` random pictures: each once before any repeats, and never the same one twice in a row. */
export function shufflePictures(from: readonly string[], count: number): string[] {
  const all = [...new Set(from)];
  const picked: string[] = [];
  let pool: string[] = [];
  while (picked.length < count && (all.length > 1 || picked.length < all.length)) {
    if (pool.length === 0) {
      pool = [...all];
    }
    const next = pool[Math.floor(Math.random() * pool.length)]!;
    if (next !== picked.at(-1)) {
      picked.push(next);
      pool.splice(pool.indexOf(next), 1);
    }
  }
  return picked;
}

/**
 * Plays the shuffle between two `performance.now()` times and returns a
 * function that ends it. The pictures load before `startAt`; one that is not
 * ready when its turn comes is left out.
 */
export function playSolutionShuffle(imageSrcs: readonly string[], startAt: number, endAt: number): () => void {
  const art = getEncounterArtRect();
  const starts = shuffleStartTimes(endAt - startAt);
  if (!art || art.width <= 0 || art.height <= 0 || starts.length === 0) {
    return () => undefined;
  }
  const size = Math.round(Math.min(art.width, art.height) * SHUFFLE.size);
  const flyers = shufflePictures(imageSrcs, starts.length).map((src) => (
    createIconFlyer(src, size, '0 0 22px rgba(255, 204, 102, 0.55), 0 6px 14px rgba(0, 0, 0, 0.45)')
  ));
  let angle = Math.random() * 360;

  const show = (flyer: HTMLElement): void => {
    const rect = getEncounterArtRect();
    const image = flyerImage(flyer);
    const durationMs = Math.min(SHUFFLE.lifeMs, endAt - SHUFFLE.tailMs - performance.now());
    if (
      !rect || !image?.complete || image.naturalWidth === 0
      || durationMs < SHUFFLE.lifeMs * 0.8 || typeof flyer.animate !== 'function'
    ) {
      flyer.remove();
      return;
    }
    angle += SHUFFLE.turnDegrees + Math.random() * (360 - 2 * SHUFFLE.turnDegrees);
    const radians = (angle * Math.PI) / 180;
    const frame = (offset: number, scale: number, opacity: number, easing: string): Keyframe => {
      const way = offset * SHUFFLE.drift * size;
      const x = rect.left + rect.width / 2 + Math.cos(radians) * way - size / 2;
      const y = rect.top + rect.height / 2 + Math.sin(radians) * way - size / 2;
      return { offset, transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity, easing };
    };
    const remove = (): void => flyer.remove();
    const animation = flyer.animate([
      frame(0, 0, 0, 'ease-out'),
      frame(SHUFFLE.grownAt, 1, 1, 'linear'),
      frame(SHUFFLE.shrinkAt, 1, 1, 'ease-in'),
      frame(1, 0.2, 0, 'linear'),
    ], { duration: durationMs, fill: 'both' });
    flyer.style.visibility = 'visible';
    animation.finished.then(remove).catch(remove);
  };

  const timers = flyers.map((flyer, index) => (
    window.setTimeout(() => show(flyer), Math.max(0, startAt + starts[index]! - performance.now()))
  ));
  return () => {
    timers.forEach((timer) => window.clearTimeout(timer));
    flyers.forEach((flyer) => flyer.remove());
  };
}
