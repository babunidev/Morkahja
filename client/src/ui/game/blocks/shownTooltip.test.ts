import assert from 'node:assert/strict';

import { takeShownTooltip, type ShownTooltipRef } from './shownTooltip.js';

// Leaving icon 1 retires its tooltip; icon 2's delayed show retires again: nothing.
const ref: ShownTooltipRef<{ item: string }> = { current: { item: 'icon 1' } };
assert.deepEqual(takeShownTooltip(ref), { item: 'icon 1' });
assert.equal(takeShownTooltip(ref), null, 'a tooltip fades out once, never twice');
console.log('shownTooltip.test.ts passed');
