import { takeShownTooltip } from './shownTooltip.js';
import { solutionCategory } from '@shared/solutionCategory';
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { GAME_PANEL_BACKGROUND } from './gamePanelBackground.js';
import { gameSolutions } from '../../../data/gameContent.js';
import type { AvatarInventory, InventoryItem } from '../../../api/http.js';
import {
  anchorXForGridColumn,
  anchoredTooltipCoords,
  placeTooltipTowardCenter,
  type AnchoredTooltipCoords,
  type TooltipCorner,
} from '../../hooks/anchoredTooltip.js';
import {
  type TooltipRevealCallbacks,
} from '../../hooks/useTooltipReveal.js';
import { SOLUTION_TOOLTIP_WIDTH_PX, SolutionGridTooltipPanel } from './SolutionGridTooltipPanel.js';
import { GAME_TOOLTIP_DELAY_MS, tooltipCornerMarker } from '../GameTooltip.js';
import DecorativeEdgeFrame from './DecorativeEdgeFrame.js';
import { fadeTransition } from '../../transitions/fade.js';
import { useNavButtonPress } from '../../transitions/navButtonPress.js';
import { assetUrl } from '../../../assetUrl.js';
import { SolutionImage } from '../../common/SolutionFrame.js';
import { frameDividerStyle } from '../../common/simpleFrame.js';
import { inventorySections } from './inventorySections.js';
import { PANEL_SIDE_PADDING, panelEdgeDividerBleed } from './decorativeFrameShared.js';
import { solutionTypeLabel } from './solutionTypeLabels.js';

const SOLUTION_IMAGE_ROOT = assetUrl('/game/solutionimages');

const GRID_COLUMNS = 5;

interface SolutionRecord {
  mSolutionIconName: string;
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionName: string;
  mSolutionText: string;
  mSolutionType: number;
}

export interface SolutionGridEntry {
  solutionId: number;
  solutionType: number;
  name: string;
  text: string;
  typeLabel: string;
  uses: number;
  imageSrc: string;
}


function solutionsById(): Record<string, SolutionRecord> {
  return gameSolutions() as Record<string, SolutionRecord>;
}

/** Above encounter art/lore inside the encounter row; header row (z-index 50) stays on top. */
const OVERLAY_Z_INDEX = 26;

const overlayBlockStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: OVERLAY_Z_INDEX,
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  backgroundColor: GAME_PANEL_BACKGROUND,
  overflow: 'hidden',
  transition: fadeTransition,
};

const scrollWrapStyle: CSSProperties = {
  position: 'relative',
  zIndex: 1,
  flex: 1,
  minHeight: 0,
  // Just enough room between the frame and the pictures at the sides (Babuni, 2026-11-21).
  padding: `0 ${PANEL_SIDE_PADDING} clamp(24px, 6vw, 36px)`,
  boxSizing: 'border-box',
  overflow: 'auto',
  msOverflowStyle: 'none',
  scrollbarWidth: 'none',
};

/** Space above the first row (the title stood here before it moved to the frame's plate). */
const panelTopSpaceStyle: CSSProperties = {
  flexShrink: 0,
  height: 'clamp(18px, 4vw, 26px)',
  pointerEvents: 'none',
};

/** The panel's frame, above the panel (and above the encounter's own region plate). */
const panelFrameLayerStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: OVERLAY_Z_INDEX + 1,
  pointerEvents: 'none',
  transition: fadeTransition,
};

const itemGridStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: `repeat(${GRID_COLUMNS}, minmax(0, 1fr))`,
  // Barely any gap: the pictures take as much width as they can (Babuni, 2026-11-21).
  columnGap: 'clamp(2px, 0.5vw, 4px)',
  // The buttons' own 4 px above and below make up the row gap.
  rowGap: 0,
  justifyItems: 'center',
};

/**
 * The line between the inventory's lists (normal, rare, essences): the
 * tooltip's divider (Babuni, 2026-11-23).
 */
const SECTION_DIVIDER_SIDE_MARGIN = 2;
const sectionDividerStyle: CSSProperties = {
  ...frameDividerStyle({ side: 'top', bleed: panelEdgeDividerBleed(SECTION_DIVIDER_SIDE_MARGIN) }),
  margin: `6px ${SECTION_DIVIDER_SIDE_MARGIN}px 4px`,
};

/**
 * The whole grid cell is the touch target (a little padding above and below
 * too), so a tap slightly beside the picture still hits its item. The
 * picture fills its column, so the five columns use the panel's whole width
 * (Babuni, 2026-11-21: it was capped at 72 px before).
 */
const itemButtonStyle: CSSProperties = {
  width: '100%',
  padding: '4px 0',
  border: 0,
  background: 'transparent',
  touchAction: 'manipulation',
};

const itemVisualStyle: CSSProperties = {
  margin: '0 auto',
};

/** Browsers send mouse and focus events after a touch; a touch is handled as a tap only. */
const TOUCH_EMULATION_GUARD_MS = 900;

const itemImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  filter: 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.55))',
  pointerEvents: 'none',
};

const GRID_TOOLTIP_WIDTH_PX = SOLUTION_TOOLTIP_WIDTH_PX;

const gridTooltipShellStyle: CSSProperties = {
  position: 'absolute',
  zIndex: 30,
  width: GRID_TOOLTIP_WIDTH_PX,
  maxWidth: `min(${GRID_TOOLTIP_WIDTH_PX}px, calc(100% - 16px))`,
  pointerEvents: 'none',
  boxSizing: 'border-box',
};

/** Soft, short fade in and out for item tooltips. */
const TOOLTIP_FADE_MS = 200;
const TOOLTIP_FADE_KEYFRAMES = '@keyframes morkahja-grid-tooltip-in { from { opacity: 0; } to { opacity: 1; } }'
  + ' @keyframes morkahja-grid-tooltip-out { from { opacity: 1; } to { opacity: 0; } }';


type GridTooltipTriggerEvent = Parameters<TooltipRevealCallbacks['onShow']>[0];

interface GridTooltipState {
  anchor: AnchoredTooltipCoords;
  item: SolutionGridEntry;
}

function isRelatedTargetInside(
  container: HTMLElement,
  relatedTarget: EventTarget | null,
): boolean {
  return relatedTarget instanceof Node && container.contains(relatedTarget);
}

const emptyTextStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontFamily: 'Georgia, serif',
  fontSize: 'clamp(0.95rem, 3.6vw, 1.22rem)',
  lineHeight: 1.42,
  textAlign: 'center',
  textShadow: '0 2px 8px rgba(0, 0, 0, 0.92)',
};

export function solutionImagePath(iconName: string): string {
  return `${SOLUTION_IMAGE_ROOT}/${iconName}.webp`;
}


/** The inventory tooltip's entry for one solution, for tooltips outside the grid. */
export function solutionGridEntryFor(solutionId: number, uses: number): SolutionGridEntry | null {
  const solution = solutionsById()[String(solutionId)];
  if (!solution) {
    return null;
  }
  return {
    solutionId,
    solutionType: solution.mSolutionType,
    name: solution.mSolutionName,
    text: solution.mSolutionText,
    typeLabel: solutionTypeLabel(solution.mSolutionType),
    uses,
    imageSrc: solutionImagePath(solution.mSolutionIconName),
  };
}

function inventoryEntries(
  inventory: AvatarInventory | undefined,
  container: 'spellbook' | 'items',
  inventoryType: 1 | 2,
): SolutionGridEntry[] {
  const entriesById = new Map<number, SolutionGridEntry>();
  const inventoryContainers: Array<'spellbook' | 'items' | 'essences'> = container === 'items'
    ? ['items', 'essences']
    : [container];
  const acceptedInventoryTypes = container === 'items'
    ? new Set<number>([2, 3])
    : new Set<number>([inventoryType]);

  for (const inventoryContainer of inventoryContainers) {
    const containerItems: InventoryItem[] = inventory?.[inventoryContainer] ?? [];

    for (const item of containerItems) {
      // A learned skill stays in the skillbook at zero charges (D-081).
      if (item.uses <= 0 && item.permanent !== true) {
        continue;
      }

      const solution = solutionsById()[String(item.solutionId)];

      if (!solution || !acceptedInventoryTypes.has(solution.mSolutionInventoryType)) {
        continue;
      }

      entriesById.set(item.solutionId, {
        solutionId: item.solutionId,
        solutionType: solution.mSolutionType,
        name: solution.mSolutionName,
        text: solution.mSolutionText,
        typeLabel: solutionTypeLabel(solution.mSolutionType),
        uses: item.uses,
        imageSrc: solutionImagePath(solution.mSolutionIconName),
      });
    }
  }

  return [...entriesById.values()].sort((left, right) => {
    // Ambush's two types sort together (one category).
    if (solutionCategory(left.solutionType) !== solutionCategory(right.solutionType)) {
      return solutionCategory(left.solutionType) - solutionCategory(right.solutionType);
    }

    return left.name.localeCompare(right.name);
  });
}

export function SolutionGridOverlay({
  ariaLabel,
  emptyText,
  inventory,
  inventoryType,
  panelTitle,
  scrollDataAttribute,
  sourceContainer,
  visible,
  onClose,
  pickable,
  pickIds,
  onPick,
}: {
  ariaLabel: string;
  emptyText: string;
  inventory: AvatarInventory | undefined;
  inventoryType: 1 | 2;
  panelTitle: string;
  scrollDataAttribute: string;
  sourceContainer: 'spellbook' | 'items';
  visible: boolean;
  /** Closes the panel; the title plate on the frame's top edge calls it. */
  onClose?: () => void;
  /** Pick mode (equipment, D-056): only these entries are shown. */
  pickable?: (entry: SolutionGridEntry) => boolean;
  /** Pick mode (solution swap, D-087): exactly these solutions, from every container. */
  pickIds?: readonly number[];
  /** Pick mode: tapping an item whose tooltip is showing picks it. */
  onPick?: (solutionId: number) => void;
}) {
  const overlayRef = useRef<HTMLElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const activeTriggerRef = useRef<HTMLElement | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<GridTooltipState | null>(null);
  /** The previous tooltip, kept on screen while it fades out. */
  const [fadingTooltip, setFadingTooltip] = useState<{
    key: number;
    item: SolutionGridEntry;
    placement: { left: number; top: number; corner: TooltipCorner };
  } | null>(null);
  const [tooltipPlacement, setTooltipPlacement] = useState<{ left: number; top: number; corner: TooltipCorner } | null>(
    null,
  );
  /** What is on screen now, for a delayed show's closure (shownTooltip.ts). */
  const shownTooltipRef = useRef<{ item: SolutionGridEntry; placement: { left: number; top: number; corner: TooltipCorner } } | null>(null);
  shownTooltipRef.current = tooltip && tooltipPlacement ? { item: tooltip.item, placement: tooltipPlacement } : null;
  const { pulse, isPressed, pressAnimation } = useNavButtonPress();
  const items = useMemo(
    () => {
      if (pickIds) {
        const uses = new Map([...(inventory?.spellbook ?? []), ...(inventory?.items ?? []), ...(inventory?.essences ?? [])]
          .map((item) => [item.solutionId, item.uses]));
        return pickIds
          .flatMap((id) => solutionGridEntryFor(id, uses.get(id) ?? 0) ?? [])
          .sort((left, right) => left.name.localeCompare(right.name));
      }
      const entries = inventoryEntries(inventory, sourceContainer, inventoryType);
      return pickable ? entries.filter(pickable) : entries;
    },
    [inventory, inventoryType, sourceContainer, pickable, pickIds],
  );
  const itemSignature = useMemo(
    () => items.map((item) => `${item.solutionId}:${item.uses}`).join(','),
    [items],
  );

  useEffect(() => {
    if (!visible) {
      setSelectedItemId(null);
      setTooltip(null);
      setTooltipPlacement(null);
      activeTriggerRef.current = null;
    }
  }, [visible]);

  useEffect(() => {
    setSelectedItemId(null);
    setTooltip(null);
    setTooltipPlacement(null);
    activeTriggerRef.current = null;
  }, [itemSignature]);

  useEffect(() => {
    if (!fadingTooltip) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setFadingTooltip(null);
    }, TOOLTIP_FADE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [fadingTooltip]);

  useLayoutEffect(() => {
    if (!tooltip || !overlayRef.current || !tooltipRef.current || !activeTriggerRef.current) {
      return;
    }

    const container = overlayRef.current;
    const trigger = activeTriggerRef.current;
    const tooltipElement = tooltipRef.current;

    function measureAndPlace(): void {
      if (!overlayRef.current || !tooltipRef.current || !activeTriggerRef.current) {
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltipElement.getBoundingClientRect();

      if (tooltipRect.width <= 0 || tooltipRect.height <= 0) {
        return;
      }

      // Toward the middle of the picture, anchored by a corner, clear of the frame.
      // Bounded by the encounter picture itself (the panel can be taller than
      // it), then converted to the panel's coordinates.
      const pictureRect = container.closest('[data-morkahja-encounter-art]')?.getBoundingClientRect()
        ?? document.querySelector('[data-morkahja-encounter-art]')?.getBoundingClientRect()
        ?? containerRect;
      const placement = placeTooltipTowardCenter(pictureRect, triggerRect, tooltipRect);
      // Measurements are screen pixels; on desktop the stage is scaled, and the
      // tooltip is positioned in the stage's own (unscaled) pixels.
      const scale = container.offsetWidth > 0 ? containerRect.width / container.offsetWidth : 1;
      setTooltipPlacement({
        ...placement,
        left: (placement.left + pictureRect.left - containerRect.left) / scale,
        top: (placement.top + pictureRect.top - containerRect.top) / scale,
      });
    }

    measureAndPlace();
    const remeasureFrame = window.requestAnimationFrame(measureAndPlace);

    return () => {
      window.cancelAnimationFrame(remeasureFrame);
    };
  }, [tooltip]);

  const hoverDelayTimerRef = useRef<number | null>(null);
  const lastTouchAtRef = useRef(-Infinity);

  function recentTouch(): boolean {
    return performance.now() - lastTouchAtRef.current < TOUCH_EMULATION_GUARD_MS;
  }

  function clearHoverDelay(): void {
    if (hoverDelayTimerRef.current !== null) {
      window.clearTimeout(hoverDelayTimerRef.current);
      hoverDelayTimerRef.current = null;
    }
  }

  useEffect(() => clearHoverDelay, []);

  function showItemTooltip(
    item: SolutionGridEntry,
    columnIndex: number,
    event: GridTooltipTriggerEvent,
  ): void {
    clearHoverDelay();
    // A mouse hover waits a moment, like every game tooltip; clicks, focus and
    // touch long presses show at once.
    if (event.type === 'mouseenter' || event.type === 'mouseover') {
      const trigger = event.currentTarget;
      hoverDelayTimerRef.current = window.setTimeout(() => {
        hoverDelayTimerRef.current = null;
        showItemTooltipNow(item, columnIndex, trigger);
      }, GAME_TOOLTIP_DELAY_MS);
      return;
    }
    showItemTooltipNow(item, columnIndex, event.currentTarget);
  }

  function showItemTooltipNow(
    item: SolutionGridEntry,
    columnIndex: number,
    trigger: EventTarget | null,
  ): void {

    if (!(trigger instanceof HTMLElement) || !overlayRef.current) {
      return;
    }

    const anchorX = anchorXForGridColumn(columnIndex, GRID_COLUMNS);
    if (activeTriggerRef.current !== trigger) {
      retireShownTooltip();
    }
    activeTriggerRef.current = trigger;
    setSelectedItemId(item.solutionId);
    setTooltipPlacement(null);
    setTooltip({
      item,
      anchor: anchoredTooltipCoords(overlayRef.current, trigger, anchorX),
    });
  }

  /** Let the tooltip on screen fade out instead of vanishing. */
  function retireShownTooltip(): void {
    // From the ref, taken once: never the stale closure's tooltip a second time.
    const shown = takeShownTooltip(shownTooltipRef);
    if (shown) {
      setFadingTooltip({ key: Date.now(), item: shown.item, placement: shown.placement });
    }
  }

  function hideItemTooltip(): void {
    clearHoverDelay();
    retireShownTooltip();
    activeTriggerRef.current = null;
    setTooltip(null);
    setTooltipPlacement(null);
  }

  function handleItemClick(
    item: SolutionGridEntry,
    columnIndex: number,
    event: GridTooltipTriggerEvent,
  ): void {
    if (selectedItemId === item.solutionId && tooltip !== null) {
      setSelectedItemId(null);
      hideItemTooltip();
      onPick?.(item.solutionId);
      return;
    }

    showItemTooltip(item, columnIndex, event);
  }

  return (
    <>
    <aside
      aria-hidden={!visible}
      aria-label={ariaLabel}
      className="morkahja-solution-grid-overlay"
      data-morkahja-menu={`game-${ariaLabel.toLowerCase()}`}
      inert={visible ? undefined : true}
      ref={overlayRef}
      style={{
        ...overlayBlockStyle,
        opacity: visible ? 1 : 0,
        visibility: visible ? 'visible' : 'hidden',
        pointerEvents: visible ? 'auto' : 'none',
        zIndex: visible ? OVERLAY_Z_INDEX : 0,
      }}
    >
      <style>
        {`[data-${scrollDataAttribute}]::-webkit-scrollbar { display: none; }`}
        {TOOLTIP_FADE_KEYFRAMES}
      </style>
      {/* Room above the first row, where the title used to stand: the title is on the frame's plate now. */}
      <div aria-hidden="true" style={panelTopSpaceStyle} />
      <div
        {...{ [`data-${scrollDataAttribute}`]: '' }}
        style={{
          ...scrollWrapStyle,
          pointerEvents: visible ? 'auto' : 'none',
        }}
      >
        {items.length > 0 ? (
          (sourceContainer === 'items'
            ? inventorySections(items, (id) => solutionsById()[String(id)])
            : [items]
          ).map((section, sectionIndex) => (
          <Fragment key={sectionIndex}>
          {sectionIndex > 0 ? <div aria-hidden="true" style={sectionDividerStyle} /> : null}
          <div style={itemGridStyle}>
            {section.map((item, itemIndex) => {
              const itemKey = String(item.solutionId);
              const columnIndex = itemIndex % GRID_COLUMNS;
              const isSelected = selectedItemId === item.solutionId;
              return (
                <button
                  aria-label={item.name}
                  aria-pressed={isSelected}
                  className={`morkahja-grid-item-button${
                    isSelected ? ' morkahja-grid-item-button--selected' : ''
                  }`}
                  data-grid-item-id={item.solutionId}
                  key={item.solutionId}
                  onBlur={() => {
                    if (!recentTouch()) {
                      hideItemTooltip();
                    }
                  }}
                  onClick={(event) => {
                    handleItemClick(item, columnIndex, event);
                  }}
                  onFocus={(event) => {
                    if (!recentTouch()) {
                      showItemTooltip(item, columnIndex, event);
                    }
                  }}
                  onMouseEnter={(event) => {
                    if (!recentTouch()) {
                      showItemTooltip(item, columnIndex, event);
                    }
                  }}
                  onMouseLeave={(event) => {
                    if (recentTouch() || isRelatedTargetInside(event.currentTarget, event.relatedTarget)) {
                      return;
                    }

                    hideItemTooltip();
                  }}
                  onPointerDown={(event) => {
                    pulse(itemKey);
                    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
                      lastTouchAtRef.current = performance.now();
                    }
                  }}
                  style={itemButtonStyle}
                  type="button"
                >
                  <span className="morkahja-grid-item-button-visual" style={itemVisualStyle}>
                    <SolutionImage
                      alt=""
                      aria-hidden="true"
                      charges={item.uses}
                      draggable={false}
                      src={item.imageSrc}
                      style={{
                        ...itemImageStyle,
                        animation: pressAnimation(isPressed(itemKey)),
                        // Spent for today: back at 03:00 (D-081).
                        ...(item.uses <= 0 ? { opacity: 0.4, filter: 'grayscale(0.7)' } : {}),
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
          </Fragment>
          ))
        ) : (
          <p style={emptyTextStyle}>{emptyText}</p>
        )}
      </div>
      {tooltip ? (
        <div
          aria-live="polite"
          ref={tooltipRef}
          role="tooltip"
          style={{
            ...gridTooltipShellStyle,
            left: tooltipPlacement?.left ?? tooltip.anchor.x,
            top: tooltipPlacement?.top ?? tooltip.anchor.y,
            // Measured first, then faded in place: no flash in the wrong spot.
            visibility: tooltipPlacement ? 'visible' : 'hidden',
            animation: tooltipPlacement
              ? `morkahja-grid-tooltip-in ${TOOLTIP_FADE_MS}ms ease-out`
              : 'none',
          }}
        >
          <SolutionGridTooltipPanel item={tooltip.item} />
          {tooltipPlacement ? tooltipCornerMarker(tooltipPlacement.corner) : null}
        </div>
      ) : null}
      {fadingTooltip ? (
        <div
          aria-hidden="true"
          key={fadingTooltip.key}
          style={{
            ...gridTooltipShellStyle,
            left: fadingTooltip.placement.left,
            top: fadingTooltip.placement.top,
            animation: `morkahja-grid-tooltip-out ${TOOLTIP_FADE_MS}ms ease-in forwards`,
          }}
        >
          <SolutionGridTooltipPanel item={fadingTooltip.item} />
          {tooltipCornerMarker(fadingTooltip.placement.corner)}
        </div>
      ) : null}
    </aside>
    {/*
      The panel's frame, with its title on the plate where the region name
      stands (Babuni, 2026-11-21); clicking it closes the panel. Outside the
      panel's clipped box, so the plate's upper half is not cut off.
    */}
    <div
      aria-hidden={!visible}
      style={{
        ...panelFrameLayerStyle,
        opacity: visible ? 1 : 0,
        visibility: visible ? 'visible' : 'hidden',
      }}
    >
      <DecorativeEdgeFrame
        onRegionClick={onClose}
        regionButtonLabel={`Close the ${panelTitle.toLowerCase()}`}
        regionLabel={panelTitle}
        zIndex={1}
      />
    </div>
    </>
  );
}
