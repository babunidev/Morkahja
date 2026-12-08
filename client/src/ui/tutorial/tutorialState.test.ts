import assert from 'node:assert/strict';
import test from 'node:test';

const stored = new Map<string, string>();
Object.assign(globalThis, {
  window: Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
    },
  }),
});
const { askForTip, currentTip, holdTutorial, markTutorialSeen, restartTutorial, TUTORIAL_SEEN_STORAGE_KEY } = await import('./tutorialState.js');
const { setTipsEnabled } = await import('../tips.js');

test('each tip shows once, until tips are turned off, and again after the reset (D-092)', () => {
  assert.equal(currentTip(), null);
  const doneAsking = askForTip('gem');
  askForTip('welcome');
  // One at a time, in the tutorial's order.
  assert.equal(currentTip(), 'welcome');
  markTutorialSeen('welcome');
  assert.equal(currentTip(), 'gem');
  assert.deepEqual(JSON.parse(stored.get(TUTORIAL_SEEN_STORAGE_KEY)!), ['welcome']);

  // Held back by an unlock card or a party, not lost.
  const release = holdTutorial();
  assert.equal(currentTip(), null);
  release();
  assert.equal(currentTip(), 'gem');

  setTipsEnabled(false);
  assert.equal(currentTip(), null);
  restartTutorial();
  assert.equal(currentTip(), 'welcome');

  // The moment passed: the tip waits for the next one.
  markTutorialSeen('welcome');
  doneAsking();
  assert.equal(currentTip(), null);
  askForTip('gem');
  assert.equal(currentTip(), 'gem');
});
