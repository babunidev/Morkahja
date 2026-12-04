import assert from 'node:assert/strict';
import test from 'node:test';

import { chooseSkillsTitle } from './skillSelection.js';

// D-081: one live heading, counting down as skills are marked (Babuni, 2026-12-04).
test('the heading counts down to Ready', () => {
  assert.equal(chooseSkillsTitle(3), 'Choose 3 skills');
  assert.equal(chooseSkillsTitle(2), 'Choose 2 skills');
  assert.equal(chooseSkillsTitle(1), 'Choose 1 skill');
  assert.equal(chooseSkillsTitle(0), 'Ready');
});
