import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';

import { GAME_TOOLTIP_FONT_SIZE, GameTooltipFrame, gameTooltipFrameStyle } from '../game/GameTooltip.js';
import { SKILLBOOK_TOOLTIP_TEXT_SIZE, SKILLBOOK_TOOLTIP_WIDTH } from './tooltipSize.js';
import { useTipsEnabled } from '../tips.js';
import { useNavButtonPress } from '../transitions/navButtonPress.js';

/**
 * A small "?" that explains the part of the screen next to it, in the frame
 * every game tooltip has (Babuni, 2026-11-23). Hover or tap shows it. Hidden
 * entirely when Tips and tutorial is turned off in the settings.
 */

const buttonStyle: CSSProperties = {
  display: 'inline-grid',
  placeItems: 'center',
  width: 18,
  height: 18,
  padding: 0,
  borderRadius: '50%',
  border: '1px solid rgba(255, 204, 102, 0.8)',
  background: 'rgba(51, 0, 0, 0.85)',
  color: '#ffcc66',
  fontFamily: 'Georgia, serif',
  // Never smaller than the tooltip text (Babuni, 2026-12-04).
  fontSize: `max(0.72rem, ${GAME_TOOLTIP_FONT_SIZE})`,
  fontWeight: 700,
  lineHeight: 1,
  cursor: 'help',
  pointerEvents: 'auto',
};

/**
 * The skillbook's tooltip (Babuni, 2026-12-04): its frame, its width and its
 * text, as big on screen as in the game.
 */
const tooltipStyle: CSSProperties = {
  ...gameTooltipFrameStyle,
  fontSize: SKILLBOOK_TOOLTIP_TEXT_SIZE,
  // On the page itself, so no panel or scroll area can cut it off.
  position: 'fixed',
  zIndex: 1000,
  margin: 0,
  pointerEvents: 'none',
};

/** Room kept between the tip and the edge it must stay inside. */
const EDGE_MARGIN_PX = 8;
/** The decorated frame's border is drawn inside the card's box. */
const FRAME_INSET_PX = 10;

/**
 * Where the tip may go: inside the nearest `data-help-tip-bounds` element
 * (the avatar card's frame), else the window, and never off screen.
 */
function boundsFor(trigger: HTMLElement): { left: number; right: number; top: number; bottom: number } {
  const win = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  const host = trigger.closest('[data-help-tip-bounds]');
  const outer = host
    ? (() => {
        const r = host.getBoundingClientRect();
        return { left: r.left + FRAME_INSET_PX, right: r.right - FRAME_INSET_PX, top: r.top + FRAME_INSET_PX, bottom: r.bottom - FRAME_INSET_PX };
      })()
    : win;
  return {
    left: Math.max(win.left, outer.left) + EDGE_MARGIN_PX,
    right: Math.min(win.right, outer.right) - EDGE_MARGIN_PX,
    top: Math.max(win.top, outer.top) + EDGE_MARGIN_PX,
    bottom: Math.min(win.bottom, outer.bottom) - EDGE_MARGIN_PX,
  };
}

/** No wider than the room inside the bounds. */
function widthFor(trigger: HTMLElement): string {
  const { left, right } = boundsFor(trigger);
  return `min(${SKILLBOOK_TOOLTIP_WIDTH}, ${Math.max(120, right - left)}px)`;
}

/**
 * Centred on the "?" and shifted to stay inside the bounds; above it, or
 * below when there is not room above.
 */
function placeTip(trigger: HTMLElement, tip: HTMLElement): { left: number; top: number } {
  const bounds = boundsFor(trigger);
  const rect = trigger.getBoundingClientRect();
  const { width, height } = tip.getBoundingClientRect();
  const centre = rect.left + rect.width / 2;
  const left = Math.min(Math.max(centre - width / 2, bounds.left), Math.max(bounds.left, bounds.right - width));
  const above = rect.top - 6 - height;
  const below = rect.bottom + 6;
  const top = above >= bounds.top || below + height > bounds.bottom
    ? Math.max(above, EDGE_MARGIN_PX)
    : below;
  return { left, top };
}

export default function HelpTip({ label, text, disabled = false }: {
  /** For screen readers, for example "What is equipment?". */
  label: string;
  text: string;
  disabled?: boolean;
}) {
  const enabled = useTipsEnabled();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  // After a touch the browser sends mouse events too; a tap must not close it again.
  const lastTouchAtRef = useRef(-Infinity);
  const recentTouch = (): boolean => performance.now() - lastTouchAtRef.current < 900;
  const { pulse, isPressed, pressAnimation } = useNavButtonPress();
  const tipRef = useRef<HTMLDivElement | null>(null);
  const [spot, setSpot] = useState<{ left: number; top: number } | null>(null);

  // Measured hidden first, then shown in place.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current || !tipRef.current) {
      setSpot(null);
      return;
    }
    setSpot(placeTip(buttonRef.current, tipRef.current));
  }, [open]);

  if (!enabled) {
    return null;
  }

  return (
    <>
      <button
        aria-expanded={open}
        aria-label={label}
        disabled={disabled}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        onMouseEnter={() => {
          if (!recentTouch()) {
            setOpen(true);
          }
        }}
        onMouseLeave={() => {
          if (!recentTouch()) {
            setOpen(false);
          }
        }}
        className="morkahja-panel-button"
        onPointerDown={(event) => {
          pulse('help');
          if (event.pointerType === 'touch' || event.pointerType === 'pen') {
            lastTouchAtRef.current = performance.now();
          }
        }}
        ref={buttonRef}
        style={{ padding: 0, pointerEvents: disabled ? 'none' : 'auto' }}
        type="button"
      >
        <span className="morkahja-panel-button-visual" style={{ ...buttonStyle, animation: pressAnimation(isPressed('help')) }}>?</span>
      </button>
      {open && buttonRef.current ? createPortal(
        <div
          ref={tipRef}
          role="tooltip"
          style={{
            ...tooltipStyle,
            width: widthFor(buttonRef.current),
            left: spot?.left ?? 0,
            top: spot?.top ?? 0,
            visibility: spot ? 'visible' : 'hidden',
          }}
        >
          <GameTooltipFrame />
          {text}
        </div>,
        document.body,
      ) : null}
    </>
  );
}
