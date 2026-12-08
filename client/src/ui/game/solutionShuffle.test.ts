import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTINUE_APPEAR_MS, itemTravelTimes, resultReadyDelayMs } from './resultTiming.js';
import { SHUFFLE, shufflePictures, shuffleStartTimes } from './solutionShuffle.js';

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

test('a small pool repeats, but never the same picture twice in a row', () => {
  for (let run = 0; run < 200; run += 1) {
    const pictures = shufflePictures(['a', 'b', 'c', 'a'], 7);
    assert.equal(pictures.length, 7);
    assert.equal(new Set(pictures.slice(0, 3)).size, 3);
    pictures.slice(1).forEach((picture, index) => assert.notEqual(picture, pictures[index]));
  }
  assert.deepEqual(shufflePictures(['a'], 4), ['a']);
  assert.deepEqual(shufflePictures([], 4), []);
});
