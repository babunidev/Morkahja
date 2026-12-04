import assert from 'node:assert/strict';
import test from 'node:test';

import { difficultyCorners, difficultyNumberShown, difficultyTrianglePoints } from './encounterFrameGeometry.js';
import { difficultyTooltipLines } from './difficultyTooltip.js';

// D-078 (Babuni, 2026-12-04): one triangle per difficulty step, in this order.
test('corners fill top left, top right, bottom left, bottom right', () => {
  assert.deepEqual(difficultyCorners(1), ['top-left']);
  assert.deepEqual(difficultyCorners(2), ['top-left', 'top-right']);
  assert.deepEqual(difficultyCorners(3), ['top-left', 'top-right', 'bottom-left']);
  assert.deepEqual(difficultyCorners(4), ['top-left', 'top-right', 'bottom-left', 'bottom-right']);
  assert.equal(difficultyCorners(8).length, 4);
  assert.equal(difficultyNumberShown(4), false);
  assert.equal(difficultyNumberShown(5), true);
});

test('the triangle mirrors the corner triangle across its long side', () => {
  const [a, b, c] = difficultyTrianglePoints(12, 0);
  assert.deepEqual([a, b, c], [[12, 0], [12, 12], [0, 12]]);
});

test('the tooltip says what the encounter needs and gives', () => {
  assert.deepEqual(difficultyTooltipLines({ difficulty: 3, rare: false, rewardAmount: 2, encounterId: 20001 }), {
    title: 'Difficulty 3',
    lines: ['Needs 3 solutions; a success gives 2 rewards.', 'Items, skills or dice, in any mix.'],
  });
  const rare = difficultyTooltipLines({ difficulty: 3, rare: true, authoredDifficulty: 2, rewardAmount: 4, encounterId: 19001 });
  assert.equal(rare.title, 'Difficulty 3 · rare');
  assert.equal(rare.lines[0], 'Raised from 2: this appearance is rare, with one more reward.');
  assert.equal(rare.lines[1], 'Needs 3 solutions; a success gives 4 rewards.');
  assert.equal(difficultyTooltipLines({ difficulty: 1, rare: false, rewardAmount: 3, encounterId: 2 }).lines[0], 'Needs 1 solution.');
});
