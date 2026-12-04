import assert from 'node:assert/strict';
import test from 'node:test';

import { participantBlocksAdvance } from './roomContinue.js';

// D-075: the client hint matches the server rule.
test('Lore pauses; Inventory and Skillbook only before the choice', () => {
  assert.equal(participantBlocksAdvance({ focusState: 'lore', choiceState: 'resolved' }), true);
  assert.equal(participantBlocksAdvance({ focusState: 'inventory', choiceState: 'resolved' }), false);
  assert.equal(participantBlocksAdvance({ focusState: 'skillbook', choiceState: 'ready_to_continue' }), false);
  assert.equal(participantBlocksAdvance({ focusState: 'inventory', choiceState: 'choosing' }), true);
});
