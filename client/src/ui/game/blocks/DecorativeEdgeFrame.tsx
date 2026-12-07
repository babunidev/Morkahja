import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { FrameLinesSvg, useElementSize } from '../../common/LineFrame.js';
import { fractionAt, subscribeFrameTimer, type FrameTimer } from '../frameTimer.js';
import {
  ENCOUNTER_FRAME,
  FRAME_OUTSET_PX,
  fitTab,
  openPath,
  timerHalves,
  timerTopGap,
  type FrameTab,
} from './encounterFrameGeometry.js';

const FRAME_Z_INDEX = 25;
export { FRAME_LINE_COLOR } from '../../common/LineFrame.js';
const TIMER_COLOR = '#fff4cf';
const TIMER_GLOW_COLOR = 'rgb(255, 222, 150)';
const TIMER_THICKNESS_PX = 4;

const frameLayerStyle: CSSProperties = {
  position: 'absolute',
  inset: -FRAME_OUTSET_PX,
  pointerEvents: 'none',
  overflow: 'visible',
};

const svgStyle: CSSProperties = {
  // Keeps the thin lines readable on bright pictures.
  filter: 'drop-shadow(0 0 1.5px rgba(0, 0, 0, 0.85))',
};

/** The region plate (Babuni's design, 2026-11-17): the title font, gold on the dark red. */
const REGION_PLATE_HALF_PX = 10;
const REGION_PLATE_PADDING_PX = 8;
const REGION_PLATE_FILL = '#330000';
const REGION_TEXT_COLOR = '#ffcc66';

const regionLabelStyle: CSSProperties = {
  position: 'absolute',
  left: '50%',
  top: FRAME_OUTSET_PX,
  transform: 'translate(-50%, -50%)',
  color: REGION_TEXT_COLOR,
  fontFamily: "'Breathe Fire', Georgia, serif",
  fontSize: 13,
  lineHeight: `${2 * REGION_PLATE_HALF_PX}px`,
  letterSpacing: '0.06em',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  textAlign: 'center',
  pointerEvents: 'none',
};

const TIMER_FADE_IN_MS = 280;
const TIMER_KEYFRAMES = '@keyframes morkahja-frame-timer-fade-in { from { opacity: 0; } to { opacity: 1; } }';

/** The timer's gap at the top while a panel shows its own title plate there. */
const PANEL_PLATE_GAP: FrameTab = { straight: 130, half: REGION_PLATE_HALF_PX };

const timerSvgStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  overflow: 'visible',
  pointerEvents: 'none',
  animation: `morkahja-frame-timer-fade-in ${TIMER_FADE_IN_MS}ms ease-out`,
};

/** Two soft strokes instead of a blur, which would be repainted on every frame. */
const TIMER_STROKES = [
  { color: TIMER_GLOW_COLOR, width: 10, opacity: 0.22 },
  { color: TIMER_GLOW_COLOR, width: 7, opacity: 0.4 },
  { color: TIMER_COLOR, width: TIMER_THICKNESS_PX, opacity: 1 },
] as const;

/** The line's dash: `fraction` of each half, from the bottom centre (path length 1). */
const dashOffset = (fraction: number): string => String(1 - fraction);

/**
 * Lines around the encounter picture with cut-off corners (see
 * encounterFrameGeometry). With `showTimer`, a golden line around the whole
 * picture shows the frame timer: it opens behind the region plate and shrinks
 * down both sides to the bottom centre (D-089).
 */
export function DecorativeEdgeFrame({
  zIndex = FRAME_Z_INDEX,
  showTimer = false,
  regionLabel,
  onRegionClick,
  regionPressed = false,
  regionButtonLabel,
}: {
  zIndex?: number;
  showTimer?: boolean;
  /** The region's name, shown on a plate on the top edge. */
  regionLabel?: string | null;
  /** Makes the plate a button (it opens the world map). */
  onRegionClick?: () => void;
  regionPressed?: boolean;
  /** What the plate button does, when it is not the world map (for example "Close the inventory"). */
  regionButtonLabel?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const size = useElementSize(frameRef);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [labelWidth, setLabelWidth] = useState(0);
  useLayoutEffect(() => {
    const node = labelRef.current;
    if (!node) {
      setLabelWidth(0);
      return undefined;
    }
    const measure = (): void => setLabelWidth(node.scrollWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    void document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [regionLabel]);
  const [timer, setTimer] = useState<FrameTimer | null>(null);
  useEffect(() => (showTimer ? subscribeFrameTimer(setTimer) : undefined), [showTimer]);

  // Each plan re-times the shrink from the line's current length to nothing.
  const timerRef = useRef<SVGGElement>(null);
  const drawnTimer = size.width > 0 && size.height > 0 ? timer : null;
  useLayoutEffect(() => {
    const group = timerRef.current;
    if (!drawnTimer || !group) {
      return undefined;
    }
    const now = performance.now();
    const animation = group.animate(
      [{ strokeDashoffset: dashOffset(fractionAt(drawnTimer, now)) }, { strokeDashoffset: dashOffset(0) }],
      { duration: Math.max(1, drawnTimer.planEnd - now), easing: 'linear', fill: 'forwards' },
    );
    return () => animation.cancel();
  }, [drawnTimer]);

  const pictureWidth = size.width - 2 * FRAME_OUTSET_PX;
  const pictureHeight = size.height - 2 * FRAME_OUTSET_PX;
  const drawable = pictureWidth > 0 && pictureHeight > 0;
  const tab = drawable && regionLabel && labelWidth > 0
    ? fitTab(
      { straight: labelWidth + 2 * REGION_PLATE_PADDING_PX, half: REGION_PLATE_HALF_PX },
      pictureWidth,
      FRAME_OUTSET_PX,
    )
    : null;

  let timerLine = null;
  if (drawable && drawnTimer) {
    const halves = timerHalves(pictureWidth, pictureHeight, FRAME_OUTSET_PX, timerTopGap(tab ?? PANEL_PLATE_GAP));
    const paths = [openPath(halves.left), openPath(halves.right)];
    timerLine = (
      <svg
        key={drawnTimer.id}
        aria-hidden="true"
        data-frame-timer=""
        focusable="false"
        style={timerSvgStyle}
        viewBox={`0 0 ${size.width} ${size.height}`}
      >
        <style>{TIMER_KEYFRAMES}</style>
        <g ref={timerRef} fill="none" strokeDasharray="1 1" strokeDashoffset={1} strokeLinejoin="round">
          {TIMER_STROKES.map((stroke) => paths.map((path) => (
            <path
              key={`${stroke.width}${path}`}
              d={path}
              opacity={stroke.opacity}
              pathLength={1}
              stroke={stroke.color}
              strokeWidth={stroke.width}
            />
          )))}
        </g>
      </svg>
    );
  }

  return (
    <div ref={frameRef} aria-hidden={onRegionClick ? undefined : true} style={{ ...frameLayerStyle, zIndex }}>
      <FrameLinesSvg
        height={size.height}
        spec={ENCOUNTER_FRAME}
        style={svgStyle}
        tab={tab}
        tabFill={REGION_PLATE_FILL}
        width={size.width}
      />
      {timerLine}
      {regionLabel && tab && onRegionClick ? (
        <button
          aria-label={regionButtonLabel
            ?? (regionPressed ? `Close the world map (${regionLabel})` : `Open the world map (${regionLabel})`)}
          aria-pressed={regionButtonLabel ? undefined : regionPressed}
          className="morkahja-region-plate-button"
          onClick={onRegionClick}
          style={{
            position: 'absolute',
            left: '50%',
            top: FRAME_OUTSET_PX,
            width: tab.straight + 2 * tab.half,
            height: 2 * tab.half + 8,
            transform: 'translate(-50%, -50%)',
            padding: 0,
            border: 'none',
            background: 'transparent',
            pointerEvents: 'auto',
            cursor: 'pointer',
            clipPath: `polygon(0 50%, ${tab.half}px 4px, calc(100% - ${tab.half}px) 4px, 100% 50%, calc(100% - ${tab.half}px) calc(100% - 4px), ${tab.half}px calc(100% - 4px))`,
          }}
          title={regionButtonLabel ?? (regionPressed ? 'Close the map' : 'Open the map')}
          type="button"
        />
      ) : null}
      {regionLabel ? (
        <span
          aria-hidden="true"
          ref={labelRef}
          style={{
            ...regionLabelStyle,
            // Measured at full width first; then capped to the plate that fits.
            maxWidth: tab ? tab.straight - REGION_PLATE_PADDING_PX : undefined,
            visibility: tab ? 'visible' : 'hidden',
          }}
        >
          {regionLabel}
        </span>
      ) : null}
    </div>
  );
}

export default DecorativeEdgeFrame;
