import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTINUE_APPEAR_MS, itemTravelTimes, resultReadyDelayMs } from './resultTiming.js';
import { SHUFFLE, shuffleStartTimes } from './solutionShuffle.js';

test('the shuffle fills every wait and is over before the real items leave', () => {
  const waits = [[0, 0], [1, 0], [0, 1], [5, 0], [2, 1]].map(([rewards, losses]) => (
    resultReadyDelayMs(0, rewards!, losses!) - (itemTravelTimes(rewards! + losses!)[0] ?? CONTINUE_APPEAR_MS)
  ));
  for (const wait of waits) {
    const starts = shuffleStartTimes(wait);
    assert.ok(starts.length >= 3);
    assert.ok(Math.abs(starts.at(-1)! + SHUFFLE.lifeMs + SHUFFLE.tailMs - wait) < 0.01);
    starts.slice(1).forEach((start, index) => assert.ok(start - starts[index]! >= SHUFFLE.everyMs - 0.01));
  }
});

test('a wait too short for a whole picture shows none', () => {
  assert.deepEqual(shuffleStartTimes(SHUFFLE.lifeMs), []);
  assert.deepEqual(shuffleStartTimes(-100), []);
});
