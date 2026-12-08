import assert from 'node:assert/strict';
import test from 'node:test';
import { NEXT_PHASE, actPhaseKey, createFrameTimer, fractionAt, type FrameTimer } from './frameTimer.js';
import { ITEM_TRAVEL_MS, itemTravelTimes, resultReadyDelayMs } from './resultTiming.js';

/** A store on a hand-driven clock, with every line it showed. */
function harness() {
  let time = 0;
  let pending: Array<{ at: number; run: () => void }> = [];
  let shown: FrameTimer | null = null;
  const lines = new Map<number, string>();
  const store = createFrameTimer(() => time, (run, ms) => {
    const entry = { at: time + ms, run };
    pending.push(entry);
    return () => {
      pending = pending.filter((other) => other !== entry);
    };
  });
  store.subscribe((timer) => {
    if (timer && shown?.id === timer.id) {
      assert.ok(fractionAt(timer, time) <= fractionAt(shown, time) + 1e-9, 'a correction never lengthens the line');
    }
    shown = timer;
    if (timer) {
      lines.set(timer.id, timer.key);
    }
  });
  return {
    store,
    lines: () => [...lines.values()],
    left: () => (shown ? fractionAt(shown, time) : null),
    wait(ms: number): void {
      const end = time + ms;
      for (;;) {
        const next = pending.filter((entry) => entry.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) {
          break;
        }
        pending = pending.filter((entry) => entry !== next);
        time = next.at;
        next.run();
      }
      time = end;
    },
  };
}

type Harness = ReturnType<typeof harness>;

/** Leaving a result until the next encounter's solutions (or a level-up's skills) can be used. */
function nextEncounter({ store, wait }: Harness, revealMs = 4930): void {
  store.plan(NEXT_PHASE, 6300, { estimate: true });
  wait(1100);
  store.plan(NEXT_PHASE, revealMs);
  wait(revealMs);
  store.end(NEXT_PHASE);
}

/** Using a solution (the choice plays `actionMs`) until the result can be clicked. */
function act({ store, wait }: Harness, id: string, actionMs: number, readyMs: number): void {
  store.plan(actPhaseKey(id), actionMs + 6200, { estimate: true });
  wait(actionMs + 200);
  store.plan(actPhaseKey(id), readyMs);
  wait(readyMs);
  store.end(actPhaseKey(id));
}

const ROUNDS: Array<[string, number, number, number]> = [
  ['normal encounter', 4930, 1730, resultReadyDelayMs(1900, 2, 0)],
  ['loss', 4930, 1730, resultReadyDelayMs(1900, 0, 1)],
  ['empty result', 3930, 1730, resultReadyDelayMs(1900, 0, 0)],
  ['solution set', 4930, 2730, resultReadyDelayMs(1020, 1, 1)],
  ['Atranor', 3930, 1730, resultReadyDelayMs(1900, 0, 5)],
  ['level-up', 3280, 1730, resultReadyDelayMs(1900, 3, 0)],
];

for (const [name, revealMs, actionMs, readyMs] of ROUNDS) {
  test(`two timer lines: ${name}`, () => {
    const game = harness();
    nextEncounter(game, revealMs);
    act(game, 'a', actionMs, readyMs);
    assert.deepEqual(game.lines(), [NEXT_PHASE, 'act:a']);
    // A result that renders again adds no line, also once the next timer runs.
    game.store.plan(actPhaseKey('a'), 3000);
    game.store.plan(NEXT_PHASE, 6300, { estimate: true });
    game.store.plan(actPhaseKey('a'), 3000);
    assert.deepEqual(game.lines(), [NEXT_PHASE, 'act:a', NEXT_PHASE]);
  });
}

test('a line whose end is not known yet slows down instead of running out', () => {
  const game = harness();
  game.store.plan(NEXT_PHASE, 6000, { estimate: true });
  game.wait(15_000);
  const left = game.left()!;
  assert.ok(left > 0 && left < 0.15);
  game.store.plan(NEXT_PHASE, 4000);
  game.wait(3999);
  assert.ok(game.left()! > 0);
  assert.equal(game.lines().length, 1);
});

test('a refused action may start its timer again', () => {
  const game = harness();
  game.store.plan('act:a', 5000, { estimate: true });
  game.store.cancel('act:a');
  assert.equal(game.left(), null);
  game.store.plan('act:a', 5000, { estimate: true });
  assert.equal(game.left(), 1);
});

test('one item or five: the last to leave has a full flight, and all land when the result is ready', () => {
  const ready = resultReadyDelayMs(1900, 5, 0);
  assert.equal(resultReadyDelayMs(1900, 1, 0), ready);
  for (const count of [1, 5]) {
    const travel = itemTravelTimes(count);
    const departures = travel.map((ms) => ready - ms);
    departures.forEach((departure, index) => assert.equal(departure + travel[index]!, ready));
    assert.equal(travel.length, count);
    assert.equal(travel[count - 1], ITEM_TRAVEL_MS);
    // Nothing leaves before the used solution is gone.
    assert.ok(Math.min(...departures) > 1900);
  }
});
