import { useEffect, useSyncExternalStore } from 'react';

import { setTipsEnabled, storedTipsEnabled, useTipsEnabled } from '../tips.js';
import { TUTORIAL_TIPS, type TutorialTipId } from './tutorialTexts.js';

/**
 * Which tutorial tip shows (D-092). A screen asks for a tip while its moment
 * lasts; the host (TutorialHost) shows one at a time, each once. What was seen
 * is kept in the browser, like the tips setting. A hold keeps every tip back,
 * for example while an unlock card is open or others play along.
 */
export const TUTORIAL_SEEN_STORAGE_KEY = 'morkahja.tutorial.seen';

/** `played` is no tip: the player has been in the world. */
type SeenEntry = TutorialTipId | 'played';

const TIP_ORDER = Object.keys(TUTORIAL_TIPS) as TutorialTipId[];
const asked = new Map<symbol, TutorialTipId>();
const holds = new Set<symbol>();
const listeners = new Set<() => void>();
let seen: Set<string> | null = null;

function seenEntries(): Set<string> {
  if (!seen) {
    try {
      const stored: unknown = JSON.parse(window.localStorage.getItem(TUTORIAL_SEEN_STORAGE_KEY) ?? '[]');
      seen = new Set(Array.isArray(stored) ? stored.map(String) : []);
    } catch {
      seen = new Set();
    }
  }
  return seen;
}

function saveSeen(next: Set<string>): void {
  seen = next;
  try {
    window.localStorage.setItem(TUTORIAL_SEEN_STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // Without storage it is remembered for this page only.
  }
  changed();
}

function changed(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function tutorialSeen(entry: SeenEntry): boolean {
  return seenEntries().has(entry);
}

export function markTutorialSeen(entry: SeenEntry): void {
  if (!tutorialSeen(entry)) {
    saveSeen(new Set([...seenEntries(), entry]));
  }
}

/** "Show the tutorial again": every tip is new, and tips are on. */
export function restartTutorial(): void {
  saveSeen(new Set());
  setTipsEnabled(true);
}

/** Asks for a tip until the returned function is called. */
export function askForTip(id: TutorialTipId): () => void {
  const key = Symbol(id);
  asked.set(key, id);
  changed();
  return () => {
    asked.delete(key);
    changed();
  };
}

export function holdTutorial(): () => void {
  const key = Symbol('hold');
  holds.add(key);
  changed();
  return () => {
    holds.delete(key);
    changed();
  };
}

/** The tip to show now, or null. */
export function currentTip(): TutorialTipId | null {
  if (holds.size > 0 || !storedTipsEnabled()) {
    return null;
  }
  const wanted = new Set(asked.values());
  return TIP_ORDER.find((id) => wanted.has(id) && !tutorialSeen(id)) ?? null;
}

export function useCurrentTip(): TutorialTipId | null {
  // Follows the setting too: it isn't part of this store.
  const enabled = useTipsEnabled();
  const tip = useSyncExternalStore(subscribe, currentTip);
  return enabled ? tip : null;
}

/** Shows the tip once, while `active`. */
export function useTutorialTip(id: TutorialTipId, active: boolean): void {
  useEffect(() => (active ? askForTip(id) : undefined), [active, id]);
}

/** No tips while `active`. */
export function useTutorialHold(active: boolean): void {
  useEffect(() => (active ? holdTutorial() : undefined), [active]);
}

export function useTutorialSeen(entry: SeenEntry): boolean {
  return useSyncExternalStore(subscribe, () => tutorialSeen(entry));
}
