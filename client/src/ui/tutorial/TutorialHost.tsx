import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

import { GameTooltipFrame, gameTooltipFrameStyle } from '../game/GameTooltip.js';
import { SKILLBOOK_TOOLTIP_TEXT_SIZE, SKILLBOOK_TOOLTIP_WIDTH } from '../common/tooltipSize.js';
import TipsToggle from '../settings/TipsToggle.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';
import { FADE_DURATION_MS, fadeTransition } from '../transitions/fade.js';
import { markTutorialSeen, useCurrentTip } from './tutorialState.js';
import { TUTORIAL_TIPS, type TutorialCard, type TutorialLabel, type TutorialTipId } from './tutorialTexts.js';

/**
 * Shows the tutorial's tips one at a time (D-092): a small card, or short
 * labels over the whole screen. One tap anywhere closes it. It fades in and out.
 */

/** Lets the screen settle, and an unlock card come first. */
const APPEAR_DELAY_MS = 700;
const EDGE_PX = 8;
const GAP_PX = 10;

const layerStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  // Above the panels and the level-up bar.
  zIndex: 1100,
  background: 'rgba(8, 4, 2, 0.45)',
  cursor: 'pointer',
  outline: 'none',
  transition: fadeTransition,
};

const boxStyle: CSSProperties = {
  ...gameTooltipFrameStyle,
  position: 'fixed',
  fontSize: SKILLBOOK_TOOLTIP_TEXT_SIZE,
};

const titleStyle: CSSProperties = { margin: '0 0 4px', color: '#ffcc66', fontSize: '1.15em', fontWeight: 700 };
const textStyle: CSSProperties = { margin: 0 };

function usesMouse(): boolean {
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function worded(text: string, mouse: boolean): string {
  return text.replace('{Tap}', mouse ? 'Click' : 'Tap').replace('{tap}', mouse ? 'click' : 'tap');
}

/** Where the box goes next to its element, kept on the screen. */
function placeBox(box: DOMRect, target: DOMRect | null, place: TutorialLabel['place']): { left: number; top: number } {
  const around = target ?? new DOMRect(0, 0, window.innerWidth, window.innerHeight);
  const top = place === 'above'
    ? around.top - GAP_PX - box.height
    : place === 'below'
      ? around.bottom + GAP_PX
      : around.top + (around.height - box.height) / 2;
  const inside = (value: number, size: number, room: number): number => (
    Math.max(EDGE_PX, Math.min(value, room - size - EDGE_PX))
  );
  return {
    left: inside(around.left + (around.width - box.width) / 2, box.width, window.innerWidth),
    top: inside(top, box.height, window.innerHeight),
  };
}

/** The check mark; a tap on it doesn't close the tip. */
function TipSetting() {
  return (
    <div onClick={(event) => event.stopPropagation()} style={{ marginTop: 8, cursor: 'default' }}>
      <TipsToggle compact />
    </div>
  );
}

function TutorialTip({ id, leaving, onClose }: { id: TutorialTipId; leaving: boolean; onClose: () => void }) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [entered, setEntered] = useState(false);
  const mouse = usesMouse();
  const tip: TutorialCard | { labels: TutorialLabel[] } = TUTORIAL_TIPS[id];

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer) {
      return undefined;
    }
    const place = (): void => {
      layer.querySelectorAll<HTMLElement>('[data-tutorial-place]').forEach((box) => {
        const selector = box.dataset.tutorialAt;
        const target = selector ? document.querySelector(selector)?.getBoundingClientRect() ?? null : null;
        // A label without its element has nothing to say; a card then stands in the middle.
        const missing = box.dataset.tutorialLabel !== undefined && !target;
        box.style.display = missing ? 'none' : '';
        const spot = placeBox(
          box.getBoundingClientRect(),
          target,
          target ? box.dataset.tutorialPlace as TutorialLabel['place'] : 'over',
        );
        box.style.left = `${spot.left}px`;
        box.style.top = `${spot.top}px`;
      });
    };
    place();
    layer.focus({ preventScroll: true });
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [id]);

  useEffect(() => {
    // One painted frame at zero, so the fade has a start.
    let frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => setEntered(true));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div
      aria-label="Tutorial"
      data-tutorial-tip={id}
      onClick={() => {
        playSfx(DEFAULT_BUTTON_SOUND);
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget && ['Enter', 'Escape', ' '].includes(event.key)) {
          event.preventDefault();
          onClose();
        }
      }}
      ref={layerRef}
      role="dialog"
      // While it fades out, taps already reach the screen below.
      style={{ ...layerStyle, opacity: entered && !leaving ? 1 : 0, pointerEvents: leaving ? 'none' : 'auto' }}
      tabIndex={-1}
    >
      {'labels' in tip ? tip.labels.map((label) => (
        <div
          data-tutorial-at={label.at}
          data-tutorial-label=""
          data-tutorial-place={label.place}
          key={label.at}
          style={{ ...boxStyle, width: 'max-content', maxWidth: label.maxWidth ?? SKILLBOOK_TOOLTIP_WIDTH, padding: '7px 13px' }}
        >
          <GameTooltipFrame />
          <p style={textStyle}>{worded((mouse && label.mouseText) || label.text, mouse)}</p>
          {label.main ? <TipSetting /> : null}
        </div>
      )) : (
        <div
          data-tutorial-at={tip.beside}
          data-tutorial-place="above"
          style={{ ...boxStyle, width: `min(${SKILLBOOK_TOOLTIP_WIDTH}, calc(100vw - ${2 * EDGE_PX}px))` }}
        >
          <GameTooltipFrame />
          {tip.title ? <p style={titleStyle}>{tip.title}</p> : null}
          <p style={textStyle}>{worded(tip.text, mouse)}</p>
          <TipSetting />
        </div>
      )}
    </div>
  );
}

export default function TutorialHost() {
  const wanted = useCurrentTip();
  const [shown, setShown] = useState<TutorialTipId | null>(null);

  useEffect(() => {
    if (shown === wanted) {
      return undefined;
    }
    // The old tip fades out before the next one comes.
    const timer = window.setTimeout(() => setShown(shown ? null : wanted), shown ? FADE_DURATION_MS : APPEAR_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [shown, wanted]);

  if (!shown) {
    return null;
  }
  return createPortal(
    <TutorialTip id={shown} key={shown} leaving={shown !== wanted} onClose={() => markTutorialSeen(shown)} />,
    document.body,
  );
}
