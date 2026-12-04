import { GAME_TOOLTIP_FONT_SIZE } from '../game/GameTooltip.js';
import { SOLUTION_TOOLTIP_WIDTH_PX } from '../game/blocks/SolutionGridTooltipPanel.js';
import { STAGE_SCALE } from './solutionSize.js';

/**
 * The skillbook tooltip as it appears on screen (Babuni, 2026-12-04). In the
 * game the stage scales it; in the main menu these values scale it the same
 * way, so the avatar card and the "?" tips read exactly as big as the
 * skillbook's tooltip at any window size.
 */
export const SKILLBOOK_TOOLTIP_TEXT_SIZE = `calc(${STAGE_SCALE} * ${GAME_TOOLTIP_FONT_SIZE})`;
export const SKILLBOOK_TOOLTIP_WIDTH = `calc(${STAGE_SCALE} * ${SOLUTION_TOOLTIP_WIDTH_PX}px)`;

/** At least the skillbook tooltip's text size. */
export function atLeastTooltipText(size: string): string {
  return `max(${size}, ${SKILLBOOK_TOOLTIP_TEXT_SIZE})`;
}
