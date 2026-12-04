import type { CSSProperties } from 'react';
import { FRAME_LINE_COLOR } from '../../common/LineFrame.js';
import { GameTooltipCard, useGameTooltip } from '../GameTooltip.js';
import {
  FRAME_CORNER_CUT_PX,
  difficultyCorners,
  difficultyNumberShown,
  difficultyTrianglePoints,
  type DifficultyCorner,
} from './encounterFrameGeometry.js';
import { difficultyTooltipLines } from './difficultyTooltip.js';

/**
 * Difficulty triangles (D-078, Babuni 2026-12-04): small triangles in the
 * encounter picture's corners, each the corner triangle mirrored inward. One
 * per difficulty step: top left, top right, bottom left, then bottom right.
 * Past 4, all four show and the number stands by the first. Hover (or a long
 * press on a phone) explains the difficulty, whether this appearance raised
 * it, and what it needs and gives.
 */

/** A touch-sized area around each small triangle. */
const HIT_PX = 30;
const RARE_COLOR = '#ffdf8a';

const layerStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 26,
};

const svgStyle: CSSProperties = {
  display: 'block',
  overflow: 'visible',
  filter: 'drop-shadow(0 0 1.5px rgba(0, 0, 0, 0.85))',
};

const numberStyle: CSSProperties = {
  position: 'absolute',
  left: FRAME_CORNER_CUT_PX + 6,
  top: FRAME_CORNER_CUT_PX + 2,
  fontFamily: 'Georgia, serif',
  fontSize: 12,
  fontWeight: 700,
  lineHeight: 1,
  textShadow: '0 0 2px rgba(0, 0, 0, 0.95), 0 1px 3px rgba(0, 0, 0, 0.9)',
};

function cornerPlacement(corner: DifficultyCorner): CSSProperties {
  const vertical = corner.startsWith('top') ? { top: 0 } : { bottom: 0 };
  const horizontal = corner.endsWith('left') ? { left: 0 } : { right: 0 };
  const flipX = corner.endsWith('right') ? -1 : 1;
  const flipY = corner.startsWith('bottom') ? -1 : 1;
  return { ...vertical, ...horizontal, transform: `scale(${flipX}, ${flipY})` };
}

export function DifficultyTriangles({
  difficulty,
  rare = false,
  authoredDifficulty,
  rewardAmount,
  encounterId,
  hidden = false,
}: {
  difficulty: number;
  rare?: boolean;
  authoredDifficulty?: number;
  rewardAmount?: number;
  encounterId: number;
  hidden?: boolean;
}) {
  const tips = useGameTooltip();
  const corners = difficultyCorners(difficulty);
  if (corners.length === 0) {
    return null;
  }
  const color = rare ? RARE_COLOR : FRAME_LINE_COLOR;
  const points = difficultyTrianglePoints().map(([x, y]) => `${x},${y}`).join(' ');
  const text = difficultyTooltipLines({ difficulty, rare, authoredDifficulty, rewardAmount, encounterId });
  const label = `${text.title}. ${text.lines.join(' ')}`;
  const tooltip = () => ({
    key: `difficulty-${encounterId}-${difficulty}-${rare ? 'rare' : 'normal'}`,
    body: <GameTooltipCard lines={text.lines} title={text.title} />,
    shellStyle: { width: 'min(260px, 70%)' },
  });

  return (
    <div
      data-difficulty={difficulty}
      data-rare={rare ? '' : undefined}
      style={{ ...layerStyle, opacity: hidden ? 0 : 1, transition: 'opacity 200ms ease' }}
    >
      {corners.map((corner) => (
        <span
          aria-label={corner === 'top-left' ? label : undefined}
          aria-hidden={corner === 'top-left' ? undefined : true}
          data-difficulty-triangle={corner}
          key={corner}
          role={corner === 'top-left' ? 'img' : undefined}
          style={{
            position: 'absolute',
            width: HIT_PX,
            height: HIT_PX,
            pointerEvents: hidden ? 'none' : 'auto',
            cursor: 'help',
            WebkitTouchCallout: 'none',
            userSelect: 'none',
            ...cornerPlacement(corner),
          }}
          tabIndex={corner === 'top-left' && !hidden ? 0 : -1}
          {...tips.bindTooltip(tooltip)}
        >
          <svg aria-hidden="true" height={HIT_PX} style={svgStyle} viewBox={`0 0 ${HIT_PX} ${HIT_PX}`} width={HIT_PX}>
            <polygon fill={color} points={points} />
          </svg>
        </span>
      ))}
      {difficultyNumberShown(difficulty) ? (
        <span aria-hidden="true" style={{ ...numberStyle, color }}>{difficulty}</span>
      ) : null}
      {tips.layer}
    </div>
  );
}

export default DifficultyTriangles;
