import assert from 'node:assert/strict';
import {
  adventurerDailyRewardGems,
  adventurerProgressBand,
  adventurerRankFromProgress,
} from './adventurerAchievement.js';

assert.equal(adventurerRankFromProgress(0), 0);
assert.equal(adventurerRankFromProgress(199), 0);
assert.equal(adventurerRankFromProgress(200), 1);
assert.equal(adventurerRankFromProgress(399), 1);
assert.equal(adventurerRankFromProgress(400), 2);
assert.equal(adventurerRankFromProgress(799), 2);
assert.equal(adventurerRankFromProgress(800), 3);
assert.equal(adventurerRankFromProgress(1599), 3);
assert.equal(adventurerRankFromProgress(1600), 4);
assert.equal(adventurerRankFromProgress(2400), 4);

assert.deepEqual(adventurerProgressBand(0), {
  bandStart: 0,
  bandEnd: 200,
  progressInBand: 0,
});
assert.equal(adventurerProgressBand(100).progressInBand, 0.5);
assert.equal(adventurerProgressBand(1600).progressInBand, 1);
assert.equal(adventurerProgressBand(1600).bandEnd, null);

assert.equal(adventurerDailyRewardGems(0), 0);
assert.equal(adventurerDailyRewardGems(1), 1);
assert.equal(adventurerDailyRewardGems(4), 4);

console.log('adventurerAchievement.test.ts passed');
