import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MutableRefObject } from 'react';

import AvatarPortraitStack from './AvatarPortraitStack.js';
import type { FrameRecord } from './avatarFrameList.js';
import GemCost from '../common/GemCost.js';
import { simpleFrameStyle } from '../common/simpleFrame.js';
import { BackButton } from '../common/WordButton.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';

/** Covers the panel it opens in; the panel's own frame lines stay around it. */
const pickerStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: 4,
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr) auto',
  gap: 8,
  padding: '18px 12px 16px',
  boxSizing: 'border-box',
  background: 'rgb(12, 7, 5)',
  // Inside the cut corners of the panel's frame.
  clipPath: 'polygon(20px 10px, calc(100% - 20px) 10px, calc(100% - 10px) 20px, calc(100% - 10px) calc(100% - 20px), calc(100% - 20px) calc(100% - 10px), 20px calc(100% - 10px), 10px calc(100% - 20px), 10px 20px)',
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: '1.45rem',
  fontWeight: 400,
  letterSpacing: '0.06em',
  textAlign: 'center',
};

/** Two columns on a phone, three on the full panel, four if it is ever wider. */
const gridStyle: CSSProperties = {
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(136px, 1fr))',
  alignContent: 'start',
  gap: '12px 8px',
  // Room for a hovered entry's growth and glow.
  padding: '10px 10px 14px',
  scrollbarWidth: 'none',
};

const entryStyle: CSSProperties = {
  // From the top, so a two-line name doesn't push its neighbours down.
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'stretch',
  justifyContent: 'flex-start',
  minWidth: 0,
  padding: 8,
  border: '1px solid transparent',
  background: 'transparent',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
  fontSize: '0.85rem',
};

const selectedEntryStyle: CSSProperties = simpleFrameStyle({ background: 'rgba(255, 204, 102, 0.1)', opacity: 0.8 });

const captionStyle: CSSProperties = {
  display: 'grid',
  justifyItems: 'center',
  gap: 2,
  marginTop: 6,
  lineHeight: 1.25,
};

/**
 * The frame overview (D-091): every frame the avatar may use, with its current
 * portrait inside. Choosing one only previews it; the screen it opened from
 * asks for the gems when the avatar is confirmed.
 */
export function FramePicker({
  frames,
  portrait,
  selectedFrameId,
  ownFrameId,
  showCosts,
  scrollTopRef,
  onPick,
  onClose,
}: {
  frames: readonly FrameRecord[];
  /** The portrait's file name. */
  portrait: string;
  selectedFrameId: number;
  /** The frame the avatar already wears: keeping it costs nothing. */
  ownFrameId: number | null;
  /** Creating an avatar is free, so no prices there. */
  showCosts: boolean;
  /** Where the overview was left, kept by the screen it opens from. */
  scrollTopRef: MutableRefObject<number | null>;
  onPick: (frameId: number) => void;
  onClose: () => void;
}) {
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    const selected = grid?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!grid) {
      return;
    }
    if (scrollTopRef.current !== null) {
      grid.scrollTop = scrollTopRef.current;
    } else {
      selected?.scrollIntoView({ block: 'center' });
    }
    (selected ?? grid).focus({ preventScroll: true });
  }, [scrollTopRef]);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  return (
    <div aria-label="Choose a frame" aria-modal="true" role="dialog" style={pickerStyle}>
      <h3 style={titleStyle}>CHOOSE A FRAME</h3>
      <div
        ref={gridRef}
        data-frame-picker-scroll=""
        onScroll={(event) => {
          scrollTopRef.current = event.currentTarget.scrollTop;
        }}
        style={gridStyle}
        tabIndex={-1}
      >
        <style>{'[data-frame-picker-scroll]::-webkit-scrollbar { display: none; }'}</style>
        {frames.map((frame, index) => {
          const selected = frame.frameID === selectedFrameId;
          const own = frame.frameID === ownFrameId;
          return (
            <button
              key={frame.frameID}
              aria-label={[
                frame.frameName ?? `Frame ${index + 1} of ${frames.length}`,
                showCosts ? (own ? 'current frame' : frame.frameGem > 0 ? `${frame.frameGem} gems` : 'free') : null,
              ].filter(Boolean).join(', ')}
              aria-pressed={selected}
              className="morkahja-footer-button"
              onClick={() => {
                playSfx(DEFAULT_BUTTON_SOUND);
                onPick(frame.frameID);
              }}
              style={selected ? { ...entryStyle, ...selectedEntryStyle } : entryStyle}
              type="button"
            >
              <span className="morkahja-footer-button-visual" style={{ height: 'auto', aspectRatio: '1 / 1' }}>
                <AvatarPortraitStack frame={`frame_${frame.frameID}.webp`} lazy portrait={portrait} />
              </span>
              {frame.frameName || showCosts ? (
                <span style={captionStyle}>
                  {frame.frameName ? <span style={{ color: '#ffcc66' }}>{frame.frameName}</span> : null}
                  {showCosts ? (own ? <span>Current</span> : <GemCost cost={frame.frameGem} withLabel={false} />) : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', padding: '0 12px 2px' }}>
        <BackButton ariaLabel="Back without changing the frame" onClick={onClose} pressKey="frame-picker-back" />
      </div>
    </div>
  );
}

export default FramePicker;
