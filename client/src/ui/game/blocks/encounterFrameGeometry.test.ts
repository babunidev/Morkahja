import assert from 'node:assert/strict';
import test from 'node:test';

import {
  FRAME_LINES,
  FRAME_OUTSET_PX,
  cornerLegAt,
  fitTab,
  octagonPerimeter,
  tabbedFrameLine,
  randomGapDashArray,
  pointAlong,
  timerHalves,
  timerTopGap,
} from './encounterFrameGeometry.js';

test('every line cuts its corners along the corner triangles (parallel 45° cuts)', () => {
  // The cut line of a line `offset` outside the picture is x + y = leg - 2*offset
  // in picture coordinates; parallel lines are offset by exactly offset*sqrt(2).
  for (const line of FRAME_LINES) {
    const leg = cornerLegAt(line.offset);
    const cutDistance = (12 - (leg - 2 * line.offset)) / Math.SQRT2;
    assert.ok(Math.abs(cutDistance - line.offset) < 1e-9, `offset ${line.offset}`);
  }
});

test('the frame stays within its outset', () => {
  for (const line of FRAME_LINES) {
    assert.ok(line.offset + line.width / 2 <= FRAME_OUTSET_PX);
  }
});

test('the gapped line is covered end to end, the same way every render', () => {
  const length = octagonPerimeter(500, 500, 4);
  const dashes = randomGapDashArray(length);
  assert.ok(dashes.reduce((sum, value) => sum + value, 0) >= length);
  assert.deepEqual(randomGapDashArray(length), dashes);
  for (let index = 1; index < dashes.length; index += 2) {
    assert.ok(dashes[index]! >= 3 && dashes[index]! <= 9, 'gaps stay small');
  }
});

test('the timer line runs around the picture and closes at the bottom centre', () => {
  const tab = { straight: 80, half: 10 };
  const gap = timerTopGap(tab);
  const { left, right, length } = timerHalves(400, 400, 11, gap);
  const centre = 11 + 200;
  // Full: both halves end at the plate, on the top line.
  assert.deepEqual(pointAlong(right, 1), [centre + gap, 11 - 4]);
  assert.deepEqual(pointAlong(left, 1), [centre - gap, 11 - 4]);
  // Half: on the sides, mirrored, below the middle (the plate shortens the top).
  const [x, y] = pointAlong(right, 0.5);
  assert.equal(x, 11 + 400 + 4);
  assert.ok(y > centre && y < 11 + 400);
  assert.deepEqual(pointAlong(left, 0.5), [2 * centre - x, y]);
  // Nearly empty: a short piece on the bottom line around the centre.
  const [endX, endY] = pointAlong(right, 0.05);
  assert.ok(Math.abs(endX - centre - 0.05 * length) < 1e-9);
  assert.equal(endY, 11 + 400 + 4);
  // The corners are cut at 45 degrees, like the frame's lines.
  assert.ok(Math.abs((right[2]![0] - right[1]![0]) - (right[1]![1] - right[2]![1])) < 1e-9);
});

test('a selection ring with random gaps closes exactly and differs per item', async () => {
  const { randomRingDashArray, seedFromText } = await import('./encounterFrameGeometry.js');
  const grimnir = randomRingDashArray(seedFromText('Grimnir'));
  const total = grimnir.reduce((sum, value) => sum + value, 0);
  assert.ok(Math.abs(total - 100) < 0.05, `covers the circle once (${total})`);
  assert.ok(grimnir.length >= 8, 'several gaps');
  assert.deepEqual(randomRingDashArray(seedFromText('Grimnir')), grimnir);
  assert.notDeepEqual(randomRingDashArray(seedFromText('Rokur')), grimnir);
});

test('panel and tooltip frames: the same lines, thinner, inside their outset', async () => {
  const { ENCOUNTER_FRAME, PANEL_FRAME, TOOLTIP_FRAME } = await import('./encounterFrameGeometry.js');
  for (const spec of [PANEL_FRAME, TOOLTIP_FRAME]) {
    assert.equal(spec.lines.length, ENCOUNTER_FRAME.lines.length);
    assert.deepEqual(spec.lines.map((line) => Boolean(line.gapped)), ENCOUNTER_FRAME.lines.map((line) => Boolean(line.gapped)));
    spec.lines.forEach((line, index) => {
      assert.ok(line.width <= ENCOUNTER_FRAME.lines[index]!.width, 'thinner or equal');
      assert.ok(line.offset + line.width / 2 <= spec.outset, 'inside the element');
      const leg = cornerLegAt(line.offset, spec.cut);
      assert.ok(Math.abs((spec.cut - (leg - 2 * line.offset)) / Math.SQRT2 - line.offset) < 1e-9, 'parallel cut');
    });
    const dashes = randomGapDashArray(300, undefined, spec.dashScale);
    for (let index = 1; index < dashes.length; index += 2) {
      assert.ok(dashes[index]! >= 2, 'gaps stay visible');
    }
  }
});

function pointsOf(path: string): Array<[number, number]> {
  return [...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((match) => [Number(match[1]), Number(match[2])]);
}

test('the region tab: top lines rise 45° over it, and its ring closes below the edge (2026-11-17)', () => {
  const tab = { straight: 120, half: 10 };
  for (const line of FRAME_LINES) {
    const { frame, ring } = tabbedFrameLine(400, 400, line.offset, FRAME_OUTSET_PX, tab);
    const top = pointsOf(frame).slice(1, 5);
    const lower = pointsOf(ring);
    const lineY = FRAME_OUTSET_PX - line.offset;
    // The detour leaves and rejoins the frame's top line, on its own height.
    assert.ok(Math.abs(top[0]![1] - lineY) < 0.02);
    assert.ok(Math.abs(top[3]![1] - lineY) < 0.02);
    // Each rising and falling side is at 45°.
    assert.ok(Math.abs(Math.abs(top[1]![0] - top[0]![0]) - Math.abs(top[1]![1] - top[0]![1])) < 0.03);
    // The ring below starts and ends where the detour does, and reaches below the edge.
    assert.deepEqual(lower[0], top[0]);
    assert.deepEqual(lower[lower.length - 1], top[3]);
    assert.ok(Math.max(...lower.map(([, y]) => y)) > FRAME_OUTSET_PX + tab.half);
  }
  assert.equal(fitTab({ straight: 1000, half: 10 }, 400, FRAME_OUTSET_PX)!.straight < 400, true);
  assert.equal(fitTab({ straight: 50, half: 10 }, 20, FRAME_OUTSET_PX), null);
});
