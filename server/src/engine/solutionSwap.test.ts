import assert from 'node:assert/strict';
import test from 'node:test';

import {
  allocateSolutionSet,
  placeSolutionInSlot,
  slotFaces,
  swapOptionsForSlot,
  type SolutionSetRequirements,
} from '@shared/solutionSet.js';

// Swapping the solution in a slot (D-087).
const HUNT = 29;
const STEALTH = 35;
const typeOf = (id: number): number | undefined => ({ 1: HUNT, 2: STEALTH, 3: HUNT, 4: STEALTH, 5: HUNT, 50: 6, 60: 7 } as Record<number, number>)[id];
const none = { primarySolutionId: 0, secondarySolutionType: 0 };
const one: SolutionSetRequirements = { A: { primarySolutionId: 0, secondarySolutionType: HUNT }, B: none, C: none, D: none };
/** A names 50, with Ambush as the alternative. */
const named: SolutionSetRequirements = { ...one, A: { primarySolutionId: 50, secondarySolutionType: HUNT } };
const two: SolutionSetRequirements = { ...one, B: { primarySolutionId: 0, secondarySolutionType: STEALTH } };
const ids = (allocation: ReturnType<typeof allocateSolutionSet>) => allocation?.map((pick) => pick.solutionId);

test('suggested: primary, then equipped, then remembered, then random', () => {
  const choices = { equipped: [3], remembered: { 29: 4 }, seed: 's' };
  assert.equal(slotFaces(named, [1, 3, 4, 50], typeOf, choices).A?.solutionId, 50);
  assert.equal(slotFaces(named, [1, 3, 4], typeOf, choices).A?.solutionId, 3);
  assert.equal(slotFaces(named, [1, 2, 4], typeOf, choices).A?.solutionId, 4, 'a Stealth skill remembered for an Ambush slot');
  assert.ok([1, 2].includes(slotFaces(named, [1, 2], typeOf, choices).A!.solutionId), 'remembered but not owned: random');
});

test('the random pick covers every candidate evenly and stays the same in an encounter', () => {
  const counts = new Map<number, number>();
  for (let index = 0; index < 4000; index += 1) {
    const id = slotFaces(one, [1, 2, 3, 4], typeOf, { seed: `encounter-${index}` }).A!.solutionId;
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  for (const id of [1, 2, 3, 4]) {
    assert.ok(Math.abs((counts.get(id) ?? 0) - 1000) < 150, `${id}: ${counts.get(id)}`);
  }
  for (let index = 0; index < 50; index += 1) {
    const choices = { seed: `encounter-${index}` };
    const shown = slotFaces(one, [1, 2, 3], typeOf, choices).A!.solutionId;
    assert.equal(slotFaces(one, [3, 3, 2, 2, 2, 1], typeOf, choices).A!.solutionId, shown, 'other charges, same pick');
    const other = [1, 2, 3].find((id) => id !== shown)!;
    assert.equal(slotFaces(one, [1, 2, 3].filter((id) => id !== other), typeOf, choices).A!.solutionId, shown);
  }
});

test('swapping an alternative spends it, on the same roll', () => {
  const choices = { seed: 's' };
  const shown = slotFaces(one, [1, 2], typeOf, choices).A!.solutionId;
  const other = shown === 1 ? 2 : 1;
  assert.deepEqual(swapOptionsForSlot('A', one, [1, 2], typeOf, choices), [other]);
  const placed = placeSolutionInSlot('A', other, one, [1, 2], typeOf, choices)!;
  assert.deepEqual(allocateSolutionSet(['A'], one, [1, 2], typeOf, { ...choices, placed }),
    [{ slot: 'A', lane: 'secondary', solutionId: other, copyIndex: 0 }]);
});

test('the primary can be swapped out, offered again, and is spent last', () => {
  const inventory = [50, 50, 1, 2];
  const placed = placeSolutionInSlot('A', 2, named, inventory, typeOf)!;
  assert.deepEqual(swapOptionsForSlot('A', named, inventory, typeOf, { placed }), [1, 50]);
  const allocation = allocateSolutionSet(['A', 'A', 'A'], named, inventory, typeOf, { placed });
  assert.deepEqual(allocation?.map((pick) => [pick.solutionId, pick.lane, pick.copyIndex]),
    [[2, 'secondary', 0], [1, 'secondary', 1], [50, 'primary', 0]]);
  const back = placeSolutionInSlot('A', 50, named, inventory, typeOf, { placed })!;
  assert.deepEqual(ids(allocateSolutionSet(['A', 'A'], named, inventory, typeOf, { placed: back })), [50, 50]);
});

test('a solution shown in another slot is not offered, and a swap changes only its slot', () => {
  for (let index = 0; index < 50; index += 1) {
    const choices = { seed: `e${index}`, remembered: { 29: 1 } };
    const inventory = [1, 2, 3, 4];
    const before = slotFaces(two, inventory, typeOf, choices);
    const options = swapOptionsForSlot('A', two, inventory, typeOf, choices);
    assert.equal(options.length, 2);
    assert.ok(!options.includes(before.B!.solutionId));
    assert.equal(placeSolutionInSlot('A', before.B!.solutionId, two, inventory, typeOf, choices), null);
    const placed = placeSolutionInSlot('A', options[0]!, two, inventory, typeOf, choices)!;
    const after = slotFaces(two, inventory, typeOf, { ...choices, placed, remembered: { 29: options[0]! } });
    assert.equal(after.A!.solutionId, options[0]);
    assert.equal(after.B!.solutionId, before.B!.solutionId, 'the solution A let go does not move into B');
  }
});

test('a used slot cannot be swapped, and locked picks keep their item', () => {
  const inventory = [1, 2, 3, 4, 5];
  const choices = { remembered: { 29: 1 } };
  // A took 1, then its refill; B shows its own.
  const locked = allocateSolutionSet(['A', 'A'], two, inventory, typeOf, choices)!;
  assert.deepEqual(swapOptionsForSlot('A', two, inventory, typeOf, { ...choices, locked }), []);
  const options = swapOptionsForSlot('B', two, inventory, typeOf, { ...choices, locked });
  const next = allocateSolutionSet(['A', 'A', 'A'], two, inventory, typeOf, { ...choices, locked })!.at(-1)!.solutionId;
  for (const pick of locked) {
    assert.ok(!options.includes(pick.solutionId));
  }
  assert.ok(!options.includes(next), 'the solution A shows next is not offered');
  assert.equal(options.length, 1);
  const placed = placeSolutionInSlot('B', options[0]!, two, inventory, typeOf, { ...choices, locked })!;
  const after = allocateSolutionSet(['A', 'A', 'B'], two, inventory, typeOf, { remembered: { 29: options[0]! }, locked, placed });
  assert.deepEqual(ids(after), [...locked.map((pick) => pick.solutionId), options[0]]);
});

test('nothing to swap: no alternative type, one solution, wrong type or not owned', () => {
  const only: SolutionSetRequirements = { ...one, A: { primarySolutionId: 50, secondarySolutionType: 0 } };
  assert.deepEqual(swapOptionsForSlot('A', only, [50, 1], typeOf), []);
  assert.deepEqual(swapOptionsForSlot('A', one, [1, 1], typeOf), []);
  assert.equal(placeSolutionInSlot('A', 60, one, [1, 60], typeOf), null);
  assert.equal(placeSolutionInSlot('A', 2, one, [1], typeOf), null);
});

test('a spent Ambush slot refills across Hunt and Stealth (D-082)', () => {
  assert.deepEqual(ids(allocateSolutionSet(['A', 'A'], one, [1, 2], typeOf)), [1, 2]);
});

test('a placed solution without a charge left falls back to the suggestion', () => {
  assert.equal(slotFaces(named, [50, 1], typeOf, { placed: { A: 2 } }).A?.solutionId, 50);
});
