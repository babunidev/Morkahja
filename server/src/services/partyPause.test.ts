import assert from 'node:assert/strict';
import test from 'node:test';

import { participantBlocksAdvance } from './roomService.js';

// D-075 (Babuni, 2026-12-04): only the Lore pauses a party once a player has chosen.
test('an open Lore always pauses the party', () => {
  for (const choiceState of ['choosing', 'ready', 'ready_to_continue', 'resolved', 'witnessing'] as const) {
    assert.equal(participantBlocksAdvance({ focusState: 'lore', choiceState }), true, choiceState);
  }
});

test('Inventory and Skillbook pause only while the player is still choosing', () => {
  for (const focusState of ['inventory', 'skillbook'] as const) {
    assert.equal(participantBlocksAdvance({ focusState, choiceState: 'choosing' }), true);
    assert.equal(participantBlocksAdvance({ focusState, choiceState: 'ready' }), true, 'a set being put together');
    for (const choiceState of ['ready_to_continue', 'resolved', 'witnessing'] as const) {
      assert.equal(participantBlocksAdvance({ focusState, choiceState }), false, `${focusState} ${choiceState}`);
    }
  }
});

test('nothing open never pauses', () => {
  assert.equal(participantBlocksAdvance({ focusState: 'none', choiceState: 'resolved' }), false);
  assert.equal(participantBlocksAdvance({ focusState: 'avatar_details', choiceState: 'resolved' }), false);
});
