import assert from 'node:assert/strict';
import test from 'node:test';

import { skillSelectionRule } from '@shared/permanentSkills';
import { chooseSkillsTitle, skillSelectionCounter } from './skillSelection.js';

// D-081: the counter of "Choose your skills".
const pool = { racial: Array.from({ length: 12 }, (_, index) => index + 1), role: [101, 102, 103, 104] };

test('creation counts what is left, without naming racial or role', () => {
  const rule = skillSelectionRule('creation', 1, pool);
  assert.equal(skillSelectionCounter(rule, 0, 0), '3 left to choose');
  assert.equal(skillSelectionCounter(rule, 2, 1), 'All chosen');
});

test('a reset counts what is left', () => {
  const rule = skillSelectionRule('reset', 5, pool);
  assert.equal(skillSelectionCounter(rule, 3, 1), '3 left to choose');
  assert.equal(skillSelectionCounter(rule, 5, 2), 'All chosen');
});

test('the heading is only the count', () => {
  assert.equal(chooseSkillsTitle(3), 'Choose 3 skills');
  assert.equal(chooseSkillsTitle(1), 'Choose 1 skill');
});
