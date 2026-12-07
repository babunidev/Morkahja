/**
 * The golden line around the encounter is a timer (Babuni's direction, D-013
 * and D-089). Exactly two lines run per encounter:
 *
 * 1. `NEXT_PHASE`: from the click that collects the last item (or presses
 *    Continue) until the next encounter's solutions can be used. It starts
 *    before the next encounter is known. The first encounter, a reload and
 *    travel have no such click: there it starts when the encounter appears.
 * 2. `actPhaseKey(snapshot)`: from using a solution or the dice until the
 *    result can be clicked.
 *
 * A phase is one continuous line. A new plan for the running phase re-times
 * the line from its current length; it never grows. A result's phase that is
 * over never starts again, so a re-rendered result cannot add a third line.
 */

export interface FrameTimer {
  /** A new id starts a new line (fading in at full length). */
  id: number;
  key: string;
  /** At `planStart` the line has `startFraction` of its length left and reaches 0 at `planEnd`. */
  planStart: number;
  planEnd: number;
  startFraction: number;
  /** The end is a guess: the line slows down instead of running out before the real end is known. */
  estimate: boolean;
  /** Changes with every new plan, so the drawing restarts its animation. */
  revision: number;
}

export const NEXT_PHASE = 'next';
export const actPhaseKey = (snapshotId: string | null | undefined): string => `act:${snapshotId ?? 'none'}`;

/** From committing the choice until the result can be clicked; the result re-plans with the real time. */
export const RESULT_READY_ESTIMATE_MS = 6200;

/** An uncorrected guess slows down after this share of its time, to this much time for what is left. */
const ESTIMATE_SLOWS_AT = 0.85;
const ESTIMATE_TAIL_MS = 10_000;

type Listener = (timer: FrameTimer | null) => void;

/** How much of the line is left at `now` (1 = full, 0 = done). */
export function fractionAt(timer: FrameTimer, now: number): number {
  const span = timer.planEnd - timer.planStart;
  if (span <= 0) {
    return 0;
  }
  return timer.startFraction * Math.min(1, Math.max(0, (timer.planEnd - now) / span));
}

/** The timer after planning phase `key` to end `endsInMs` from `now`. */
export function planPhase(
  running: FrameTimer | null,
  key: string,
  now: number,
  endsInMs: number,
  estimate: boolean,
  newId: () => number,
): FrameTimer {
  const planEnd = now + Math.max(0, endsInMs);
  return running?.key === key
    ? { ...running, planStart: now, planEnd, startFraction: fractionAt(running, now), estimate, revision: running.revision + 1 }
    : { id: newId(), key, planStart: now, planEnd, startFraction: 1, estimate, revision: 0 };
}

/** When an estimate that was not corrected has to slow down. */
export function estimateSlowsAt(timer: FrameTimer): number {
  return timer.planStart + (timer.planEnd - timer.planStart) * ESTIMATE_SLOWS_AT;
}

/** The store behind the line; the game uses the one below, tests make their own. */
export function createFrameTimer(
  now: () => number = () => performance.now(),
  schedule: (run: () => void, ms: number) => () => void = (run, ms) => {
    const timer = window.setTimeout(run, ms);
    return () => window.clearTimeout(timer);
  },
) {
  let current: FrameTimer | null = null;
  let nextId = 1;
  /** The results' phases that are over; a few are enough, encounters come one after another. */
  let finished: string[] = [];
  let cancelSlowDown: (() => void) | null = null;
  const listeners = new Set<Listener>();

  function set(next: FrameTimer | null): void {
    cancelSlowDown?.();
    cancelSlowDown = null;
    current = next;
    if (next?.estimate) {
      cancelSlowDown = schedule(
        () => set(planPhase(next, next.key, now(), ESTIMATE_TAIL_MS, true, () => next.id)),
        Math.max(0, estimateSlowsAt(next) - now()),
      );
    }
    for (const listener of listeners) {
      listener(next);
    }
  }

  function finish(key: string): void {
    if (key !== NEXT_PHASE && !finished.includes(key)) {
      finished = [...finished.slice(-9), key];
    }
  }

  return {
    /** Plans the phase `key` to end in `endsInMs`; starts its line if it is not running. */
    plan(key: string, endsInMs: number, { estimate = false }: { estimate?: boolean } = {}): void {
      if (finished.includes(key)) {
        return;
      }
      if (current && current.key !== key) {
        finish(current.key);
      }
      set(planPhase(current, key, now(), endsInMs, estimate, () => nextId++));
    },
    /** The waited-for objects can be used: the phase is over. */
    end(key: string): void {
      finish(key);
      if (current?.key === key) {
        set(null);
      }
    },
    /** The phase's action did not happen (the server refused it); it may start again. */
    cancel(key: string): void {
      if (current?.key === key) {
        set(null);
      }
    },
    /** The game screen is gone. */
    reset(): void {
      finished = [];
      set(null);
    },
    subscribe(listener: Listener): () => void {
      listeners.add(listener);
      listener(current);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const frameTimer = createFrameTimer();

export const planFramePhase = frameTimer.plan;
export const endFramePhase = frameTimer.end;
export const cancelFramePhase = frameTimer.cancel;
export const resetFrameTimer = frameTimer.reset;
export const subscribeFrameTimer = frameTimer.subscribe;
