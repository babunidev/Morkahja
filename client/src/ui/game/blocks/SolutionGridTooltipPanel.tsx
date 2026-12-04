import type { CSSProperties } from 'react';
import { GameTooltipFrame, TooltipDivider, gameTooltipFrameStyle } from '../GameTooltip.js';
import type { SolutionGridEntry } from './SolutionGridOverlay.js';

/**
 * The skillbook's tooltip width. Every solution and avatar-creation tooltip
 * uses it and `gameTooltipFrameStyle`, so they cannot drift apart (Babuni, 2026-12-04).
 */
export const SOLUTION_TOOLTIP_WIDTH_PX = 220;

const tooltipPanelStyle: CSSProperties = {
  ...gameTooltipFrameStyle,
  position: 'relative',
  width: '100%',
  overflow: 'visible',
};

const tooltipTitleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: 'clamp(0.78rem, 3vw, 0.92rem)',
  fontWeight: 700,
  lineHeight: 1.15,
  textAlign: 'center',
};

const tooltipTextStyle: CSSProperties = {
  margin: '0 0 6px',
  color: '#f7efe0',
  whiteSpace: 'pre-wrap',
  textAlign: 'center',
};

const tooltipMetaStyle: CSSProperties = {
  margin: '3px 0 0',
  color: '#ffcc66',
  textAlign: 'center',
};

/** The lines of an item tooltip, for a tooltip shell that draws its own frame. */
export function SolutionGridTooltipBody({ item }: { item: SolutionGridEntry }) {
  return (
    <>
      <p style={tooltipTitleStyle}>{item.name}</p>
      <TooltipDivider />
      <p style={tooltipTextStyle}>{item.text}</p>
      <p style={tooltipMetaStyle}>Charges: {item.uses}</p>
      <p style={tooltipMetaStyle}>Type: {item.typeLabel}</p>
    </>
  );
}

export function SolutionGridTooltipPanel({ item }: { item: SolutionGridEntry }) {
  return (
    <div role="tooltip" style={tooltipPanelStyle}>
      <GameTooltipFrame />
      <SolutionGridTooltipBody item={item} />
    </div>
  );
}

export default SolutionGridTooltipPanel;
