import { ATRANOR_ENCOUNTER_ID } from '../regionName.js';
import { useTutorialTip } from '../../tutorial/tutorialState.js';
import { sameSolutionCategory } from '@shared/solutionCategory';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { gameSolutions } from '../../../data/gameContent.js';
import { solutionRollBonus } from '@shared/specialization.js';
import type {
  AvatarInventory,
  EncounterAction,
  EncounterSnapshot,
  InventoryItem,
} from '../../../api/http.js';
import { DICE_SOUND, SOLUTION_PLAYBACK_SCALE, pickSolutionSound, playSfx } from '../../sfx.js';
import { useGameTooltip, type GameTooltipContent, TooltipDivider } from '../GameTooltip.js';
import {
  PROTECTED_SURFACE_ATTR,
} from '../../protectedImage.js';
import { waitForNextPaint } from '../../transitions/avatarEnterTransition.js';
import {
  diceButtonAssetPath,
  DEFAULT_DICE_ID,
} from '@shared/diceCatalog.js';
import {
  ENCOUNTER_ACTIONS_FADE_DURATION_MS,
  ENCOUNTER_ACTIONS_REVEAL_DELAY_MS,
  FADE_DURATION_MS,
  fadeTransition,
} from '../../transitions/fade.js';
import {
  encounterTooltipDescriptionStyle,
  encounterTooltipDetailStyle,
  encounterTooltipTitleStyle,
} from '../encounterTooltip.js';
import { allocateSolutionSetPicks, slotHasEnoughSolutionCharges, swapOptions } from '../encounterInventoryPreview.js';
import { nextSetDiceRoll, solutionSetSize } from '@shared/solutionSet';

/** A locked pick of a solution set, as the server reveals it (D-025). */
export interface SolutionSetPickRecordView {
  slot: 'A' | 'B' | 'C' | 'D';
  solutionId: number;
  roll: number;
}

/** After the last solution's roll appears, a moment to read it before the set goes in. */
const SET_LAST_ROLL_READ_MS = 700;
import {
  DICE_ROLL_BONUS,
  PRIMARY_SOLUTION_ROLL_BONUS,
  SECONDARY_SOLUTION_ROLL_BONUS,
  displayRollAsD20,
  formatRollNotation,
} from '@shared/diceInterpreter';
import { assetUrl } from '../../../assetUrl.js';
import { motionForDiceSlot } from './diceSlotMotion.js';
import type { ActionRevealPhase } from './actionRevealPhase.js';
import {
  HOVER_SET_SPENT_EVENT,
  recordCommittedAction,
  SET_ROLLS_DISPLAY_MS,
  getFooterButtonRect,
  landingRevealMs,
  SOLUTION_SLOT_INBOUND_FLIGHT_MS,
  SOLUTION_SLOT_INBOUND_STAGGER_MS,
  playSolutionSlotInboundFlights,
  type RewardFlyTargetKind,
  type SolutionSlotInboundFlightSpec,
} from '../rewardFlyAnimation.js';
import { BOTTOM_EDGE_ANCHOR_STYLE } from './decorativeFrameShared.js';
import { RESULT_READY_ESTIMATE_MS, NEXT_PHASE, actPhaseKey, cancelFramePhase, endFramePhase, planFramePhase } from '../frameTimer.js';
import { SolutionImage } from '../../common/SolutionFrame.js';

const DEFAULT_DICE_BUTTON = assetUrl(diceButtonAssetPath(DEFAULT_DICE_ID));
const SOLUTION_IMAGE_ROOT = assetUrl('/game/solutionimages');

type SlotLetter = 'A' | 'B' | 'C' | 'D';

interface SolutionRecord {
  mSolutionIconName: string;
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionName: string;
  mSolutionText: string;
  mSolutionType: number;
}

interface VisibleSolutionSlot {
  available: boolean;
  description: string;
  displayedUses: number;
  imageSrc: string;
  isPrimary: boolean;
  name: string;
  poolUses: number;
  requiredUses: number;
  solutionId: number;
  slot: SlotLetter;
}

const UNAVAILABLE_SOLUTION_OPACITY = 0.37;
const AVAILABLE_SOLUTION_READY_MS = 560;
const SOLUTION_REVEAL_TOTAL_MS = ENCOUNTER_ACTIONS_FADE_DURATION_MS + AVAILABLE_SOLUTION_READY_MS;
const SOLUTION_ENABLE_RATTLE_MS = 520;
/** The frames between the steps until the solutions can be used, so the timer line never ends early. */
const REVEAL_FRAMES_MS = 90;

/** How long `count` solutions take to fly into their slots. */
function inboundFlightsMs(count: number): number {
  return count > 0
    ? SOLUTION_SLOT_INBOUND_FLIGHT_MS + (count - 1) * SOLUTION_SLOT_INBOUND_STAGGER_MS + REVEAL_FRAMES_MS
    : 0;
}
const DICE_ROLL_ANIMATION_MS = 1730;
const SOLUTION_ROLL_REVEAL_MS = 1730;

/**
 * The gap between the five places, the same as the Inventory and Skillbook
 * grid (SolutionGridOverlay.tsx).
 */
const SOLUTION_ACTION_GAP = 'clamp(2px, 0.5vw, 4px)';

/**
 * Each solution and the dice fill their column of the five, as the pictures
 * do in the inventory (Babuni, 2026-11-23: it was a fixed 64 px, a little
 * smaller than in the inventory). `cqi` is the width of the actions layer,
 * which is a size container.
 */
const SOLUTION_ACTION_SIZE = `calc((100cqi - 4 * ${SOLUTION_ACTION_GAP}) / 5)`;

type SolutionRevealDirection = 'left' | 'right' | 'bottom';

function solutionSpinAnimationName(
  direction: SolutionRevealDirection,
  available: boolean,
): string {
  const unavailableSuffix = available ? '' : '-unavailable';

  if (direction === 'left') {
    return `morkahja-solution-reveal-left${unavailableSuffix}`;
  }

  if (direction === 'right') {
    return `morkahja-solution-reveal-right${unavailableSuffix}`;
  }

  return 'morkahja-solution-reveal-dice';
}

function solutionHiddenStyle(direction: SolutionRevealDirection): CSSProperties {
  const hiddenRotation = direction === 'left'
    ? '-14deg'
    : direction === 'right'
      ? '14deg'
      : '-12deg';
  const hiddenScale = direction === 'bottom' ? 0.92 : 0.86;

  return {
    opacity: 0,
    transform: `rotate(${hiddenRotation}) scale(${hiddenScale})`,
    transformOrigin: '50% 50%',
  };
}

function solutionRevealSpinStyle(
  direction: SolutionRevealDirection,
): CSSProperties {
  return {
    opacity: 0,
    transformOrigin: '50% 50%',
    animation: `${solutionSpinAnimationName(direction, false)} ${SOLUTION_REVEAL_TOTAL_MS}ms cubic-bezier(0.55, 0, 0.25, 1) forwards`,
  };
}

function solutionSettledStyle(available: boolean): CSSProperties {
  return {
    opacity: available ? 1 : UNAVAILABLE_SOLUTION_OPACITY,
    transform: 'rotate(0deg) scale(1)',
    transformOrigin: '50% 50%',
  };
}

function solutionRevealStyle(
  revealing: boolean,
  interactive: boolean,
  direction: SolutionRevealDirection,
  available: boolean,
): CSSProperties {
  if (!revealing) {
    return solutionHiddenStyle(direction);
  }

  if (!interactive) {
    return solutionRevealSpinStyle(direction);
  }

  return solutionSettledStyle(available);
}

function solutionInboundButtonStyle(
  revealing: boolean,
): CSSProperties {
  if (!revealing) {
    return { opacity: 0 };
  }

  return { opacity: 1 };
}

function solutionIconShellRevealStyle(
  revealing: boolean,
  revealSettled: boolean,
  direction: SolutionRevealDirection,
  available: boolean,
  slot: SlotLetter,
  inboundFlownSlots: Set<SlotLetter>,
): CSSProperties {
  if (!revealing) {
    return {};
  }

  if (!revealSettled) {
    return solutionRevealSpinStyle(direction);
  }

  const opacityTransition = `opacity ${FADE_DURATION_MS}ms ease`;

  if (available && inboundFlownSlots.has(slot)) {
    return {
      opacity: 1,
      transform: 'rotate(0deg) scale(1)',
      transformOrigin: '50% 50%',
      // Quick: the landed flyer still covers the slot while this fades in.
      transition: `opacity ${landingRevealMs(SOLUTION_SLOT_INBOUND_FLIGHT_MS)}ms ease-out`,
    };
  }

  return {
    opacity: UNAVAILABLE_SOLUTION_OPACITY,
    transform: 'rotate(0deg) scale(1)',
    transformOrigin: '50% 50%',
    transition: opacityTransition,
  };
}

function diceRevealStyle(revealing: boolean, interactive: boolean): CSSProperties {
  return solutionRevealStyle(revealing, interactive, 'bottom', true);
}

const enableRattleAnimationStyle: CSSProperties = {
  animation: `morkahja-solution-enable-rattle ${SOLUTION_ENABLE_RATTLE_MS}ms ease-out`,
  transformOrigin: '50% 50%',
};

interface SolutionTooltipState {
  description: string;
  detail: string;
  name: string;
  notation: string;
  unavailable: boolean;
}

const unavailableSolutionTooltipStyle: CSSProperties = {
  width: 160,
  maxWidth: 160,
  padding: '9px 12px',
  textAlign: 'center',
};

const unavailableTooltipTitleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '0.8rem',
  fontWeight: 700,
  lineHeight: 1.15,
};

const unavailableTooltipDetailStyle: CSSProperties = {
  margin: 0,
  color: '#ff9a92',
  fontSize: '0.7rem',
  lineHeight: 1.15,
};

const compactDiceTooltipStyle: CSSProperties = {
  width: 'max-content',
  maxWidth: 'min(70vw, 220px)',
  padding: '9px 13px',
  textAlign: 'center',
};

const compactDiceTooltipTitleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '0.8rem',
  fontWeight: 700,
  lineHeight: 1.1,
  textAlign: 'center',
};

const compactDiceTooltipDetailStyle: CSSProperties = {
  margin: 0,
  color: '#f7efe0',
  fontSize: '0.72rem',
  lineHeight: 1.1,
  textAlign: 'center',
};

const tooltipTitleRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: 10,
  width: '100%',
  textAlign: 'left',
};

const tooltipRollNotationStyle: CSSProperties = {
  flex: 'none',
  color: '#ffcc66',
  fontWeight: 700,
  letterSpacing: '0.01em',
};

function TooltipTitle({
  name,
  notation,
  nameStyle,
}: {
  name: string;
  notation: string;
  nameStyle: CSSProperties;
}) {
  return (
    <div style={{ ...nameStyle, ...tooltipTitleRowStyle }}>
      <span style={{ minWidth: 0 }}>{name}</span>
      <span style={tooltipRollNotationStyle}>{notation}</span>
    </div>
  );
}

function isCompactDiceTooltip(tooltip: SolutionTooltipState): boolean {
  return tooltip.name === 'Dice' && !tooltip.description && !tooltip.unavailable;
}

const solutionBlockStyle: CSSProperties = {
  ...BOTTOM_EDGE_ANCHOR_STYLE,
  width: '96%',
  display: 'grid',
  gridTemplateRows: '1fr',
  gridTemplateColumns: '1fr',
  alignItems: 'center',
  justifyItems: 'center',
  zIndex: 30,
  overflow: 'visible',
  pointerEvents: 'auto',
};

const solutionActionsLayerStyle: CSSProperties = {
  gridArea: '1 / 1',
  width: '100%',
  display: 'grid',
  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
  alignItems: 'center',
  justifyItems: 'center',
  columnGap: SOLUTION_ACTION_GAP,
  containerType: 'inline-size',
};

const solutionIconShellStyle: CSSProperties = {
  width: SOLUTION_ACTION_SIZE,
  height: SOLUTION_ACTION_SIZE,
  borderRadius: '50%',
  // Visible: an essence's frame reaches into the box's corners, a rare one past it.
  overflow: 'visible',
};

const primarySolutionGlowStyle: CSSProperties = {
  boxShadow: '0 0 16px rgba(255, 204, 102, 0.72), 0 0 24px rgba(255, 204, 102, 0.38)',
};

const diceButtonStyle: CSSProperties = {
  width: SOLUTION_ACTION_SIZE,
  padding: 0,
  border: 0,
  background: 'transparent',
};

const diceSlotStyle: CSSProperties = {
  position: 'relative',
  width: SOLUTION_ACTION_SIZE,
  display: 'grid',
  placeItems: 'center',
};

const solutionButtonStyle: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: SOLUTION_ACTION_SIZE,
  padding: 0,
  border: 0,
  background: 'transparent',
};

const solutionImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  pointerEvents: 'none',
};

/** A chosen solution of an unfinished set rises above its slot and hovers there. */
const SOLUTION_HOVER_RISE_MS = 300;

const solutionHoverButtonStyle: CSSProperties = {
  position: 'absolute',
  left: '50%',
  bottom: 'calc(100% + 8px)',
  width: SOLUTION_ACTION_SIZE,
  height: SOLUTION_ACTION_SIZE,
  marginLeft: `calc(${SOLUTION_ACTION_SIZE} / -2)`,
  padding: 0,
  border: 0,
  background: 'transparent',
  cursor: 'pointer',
  zIndex: 2,
};

const solutionHoverRiseStyle: CSSProperties = {
  display: 'block',
  animation: `morkahja-solution-hover-rise ${SOLUTION_HOVER_RISE_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1) both`,
};

const solutionHoverBobStyle: CSSProperties = {
  display: 'block',
  animation: `morkahja-solution-hover-bob 1800ms ease-in-out ${SOLUTION_HOVER_RISE_MS}ms infinite`,
};

/** Further copies of the same slot hover above each other, about 0.72 of a picture apart (46 px at 64 px). */
const SOLUTION_HOVER_STACK_STEP = `calc(${SOLUTION_ACTION_SIZE} * 0.72)`;

/**
 * A stack keeps its full spacing up to four high. Difficulty has no upper
 * limit (D-078), so a taller stack is pressed into the height of four.
 */
const SOLUTION_HOVER_STACK_FULL_STEPS = 3;

function solutionHoverStackBottom(stackIndex: number, stackLength: number): string {
  const steps = stackLength - 1;
  const scale = steps > SOLUTION_HOVER_STACK_FULL_STEPS ? SOLUTION_HOVER_STACK_FULL_STEPS / steps : 1;
  return `calc(100% + 8px + ${stackIndex * scale} * ${SOLUTION_HOVER_STACK_STEP})`;
}

/** The roll on a hovering solution or die, the same face as the portrait. */
const solutionHoverRollStyle: CSSProperties = {
  // Font, colour and outline from .morkahja-result-outcome, as the roll on the avatar.
  position: 'absolute',
  inset: 0,
  display: 'grid',
  placeItems: 'center',
  fontSize: 24,
  lineHeight: 1,
  background: 'radial-gradient(circle, rgba(12, 8, 6, 0.55) 0%, rgba(12, 8, 6, 0) 70%)',
  borderRadius: '50%',
  pointerEvents: 'none',
  animation: 'morkahja-solution-roll-in 260ms ease-out both',
};

/**
 * While the chosen solution (or the dice) plays its animation, the other
 * choices fade out instead of vanishing with the bar afterwards.
 */
const OTHER_CHOICES_FADE_MS = 700;

const otherChoicesFadeStyle: CSSProperties = {
  opacity: 0,
  transition: `opacity ${OTHER_CHOICES_FADE_MS}ms ease`,
  pointerEvents: 'none',
};

const solutionSlotCellStyle: CSSProperties = {
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
};

/**
 * The swap symbol (D-087): top left, away from the thumb (Babuni, 2026-12-07).
 * The tap area is a little larger than the symbol.
 */
const swapButtonStyle: CSSProperties = {
  position: 'absolute',
  left: -5,
  top: -5,
  zIndex: 3,
  display: 'grid',
  placeItems: 'center',
  width: 28,
  height: 28,
  padding: 0,
  border: 0,
  background: 'transparent',
  touchAction: 'manipulation',
};

/** Two arrows in opposite directions, straight lines and triangles as on the map. */
function SwapSymbol() {
  return (
    <svg aria-hidden="true" height={20} style={{ display: 'block' }} viewBox="0 0 20 20" width={20}>
      <path d="M 6 1 L 14 1 L 19 6 L 19 14 L 14 19 L 6 19 L 1 14 L 1 6 Z" fill="#330000" stroke="#ffcc66" strokeWidth={1.2} />
      <path d="M 4.5 7.5 L 11 7.5 M 15.5 12.5 L 9 12.5" stroke="#ffcc66" strokeWidth={1.6} />
      <path d="M 11 4.5 L 15.5 7.5 L 11 10 Z M 9 10 L 4.5 12.5 L 9 15.5 Z" fill="#ffcc66" />
    </svg>
  );
}

const lockpickAnimationStyle: CSSProperties = {
  animation: `morkahja-solution-lockpick ${SOLUTION_ROLL_REVEAL_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1)`,
  transformOrigin: '50% 50%',
};

const diceImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: 'auto',
  filter: 'drop-shadow(0 8px 12px rgba(0, 0, 0, 0.5))',
  pointerEvents: 'none',
};

const diceRollAnimationStyle: CSSProperties = {
  animation: `morkahja-dice-roll ${DICE_ROLL_ANIMATION_MS}ms linear`,
  animationFillMode: 'forwards',
  transformOrigin: '50% 50%',
};



function solutionsById(): Record<string, SolutionRecord> {
  return gameSolutions() as Record<string, SolutionRecord>;
}

function inventoryItems(inventory: AvatarInventory | undefined): InventoryItem[] {
  if (!inventory) {
    return [];
  }

  return [
    ...inventory.spellbook,
    ...inventory.items,
    ...inventory.essences,
  ].filter((item) => item.uses > 0);
}

function solutionImagePath(solution: SolutionRecord): string {
  return `${SOLUTION_IMAGE_ROOT}/${solution.mSolutionIconName}.webp`;
}

function inventorySourceKind(solutionId: number): RewardFlyTargetKind {
  const solution = solutionsById()[String(solutionId)];

  return solution?.mSolutionInventoryType === 1 ? 'skillbook' : 'inventory';
}

function buildInboundSolutionFlights(
  block: HTMLDivElement | null,
  encounter: EncounterSnapshot,
  inventory: AvatarInventory | undefined,
): SolutionSlotInboundFlightSpec[] {
  if (!block) {
    return [];
  }

  return (['A', 'B', 'C', 'D'] as const).flatMap((slot) => {
    const visibleSlot = solutionForSlot(encounter, inventory, slot);

    if (!visibleSlot?.available) {
      return [];
    }

    const targetElement = block.querySelector(`[data-solution-slot="${slot}"]`);
    const targetRect = targetElement?.getBoundingClientRect();

    if (!targetRect || targetRect.width <= 0 || targetRect.height <= 0) {
      return [];
    }

    const sourceKind = inventorySourceKind(visibleSlot.solutionId);
    const sourceRect = getFooterButtonRect(sourceKind);

    if (!sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0) {
      return [];
    }

    return [{
      id: slot,
      imageSrc: visibleSlot.imageSrc,
      // On-screen size: the stage is scaled, the flyer is not.
      size: Math.round(Math.min(targetRect.width, targetRect.height)),
      source: sourceKind,
      sourceRect,
      targetRect,
    }];
  });
}

function primaryRequirement(
  encounter: EncounterSnapshot,
  slot: SlotLetter,
): number {
  switch (slot) {
    case 'A':
      return encounter.primarySolutionA ?? 0;
    case 'B':
      return encounter.primarySolutionB ?? 0;
    case 'C':
      return encounter.primarySolutionC ?? 0;
    case 'D':
      return encounter.primarySolutionD ?? 0;
  }
}

function secondaryRequirement(
  encounter: EncounterSnapshot,
  slot: SlotLetter,
): number {
  switch (slot) {
    case 'A':
      return encounter.secondarySolutionTypeA ?? 0;
    case 'B':
      return encounter.secondarySolutionTypeB ?? 0;
    case 'C':
      return encounter.secondarySolutionTypeC ?? 0;
    case 'D':
      return encounter.secondarySolutionTypeD ?? 0;
  }
}

function previewSolutionForRequirement(
  primaryId: number,
  secondaryType: number,
): { isPrimary: boolean; solution: SolutionRecord } | null {
  if (primaryId > 0) {
    const solution = solutionsById()[String(primaryId)];

    if (solution) {
      return { isPrimary: true, solution };
    }
  }

  if (secondaryType > 0) {
    const solution = Object.values(solutionsById()).find(
      (record) => sameSolutionCategory(record.mSolutionType, secondaryType),
    );

    if (solution) {
      return { isPrimary: false, solution };
    }
  }

  return null;
}

function formatSolutionChargeTooltipDetail(solution: VisibleSolutionSlot): string {
  const {
    available,
    displayedUses,
    poolUses,
    requiredUses,
  } = solution;
  const poolLabel = 'This item';

  if (!available) {
    if (poolUses <= 0) {
      return 'Not in inventory';
    }

    return [
      `Charges: ${displayedUses}`,
      `${poolLabel}: ${poolUses}`,
    ].join('\n');
  }

  if (requiredUses <= 1) {
    return `Charges: ${displayedUses}`;
  }

  return [
    `Charges: ${displayedUses}`,
    `${poolLabel}: ${poolUses}`,
    `This encounter needs ${requiredUses} solutions`,
  ].join('\n');
}

function solutionForSlot(
  encounter: EncounterSnapshot,
  inventory: AvatarInventory | undefined,
  slot: SlotLetter,
): VisibleSolutionSlot | null {
  const items = inventoryItems(inventory);
  const primaryId = primaryRequirement(encounter, slot);
  const secondaryType = secondaryRequirement(encounter, slot);
  const chargeState = slotHasEnoughSolutionCharges({ encounter, inventory, slot });

  if (primaryId <= 0 && secondaryType <= 0) {
    return null;
  }

  const matchedItem = chargeState.solutionId === undefined
    ? undefined
    : items.find((item) => item.solutionId === chargeState.solutionId);

  if (matchedItem && chargeState.available) {
    const solution = solutionsById()[String(matchedItem.solutionId)];

    if (!solution) {
      return null;
    }

    return {
      available: true,
      description: solution.mSolutionText,
      displayedUses: matchedItem.uses,
      imageSrc: solutionImagePath(solution),
      isPrimary: chargeState.isPrimary,
      name: solution.mSolutionName,
      poolUses: chargeState.totalUses,
      requiredUses: chargeState.requiredUses,
      solutionId: matchedItem.solutionId,
      slot,
    };
  }

  const preview = previewSolutionForRequirement(primaryId, secondaryType);

  if (!preview) {
    return null;
  }

  return {
    available: false,
    description: preview.solution.mSolutionText,
    displayedUses: 0,
    imageSrc: solutionImagePath(preview.solution),
    isPrimary: preview.isPrimary,
    name: preview.solution.mSolutionName,
    poolUses: chargeState.totalUses,
    requiredUses: chargeState.requiredUses,
    solutionId: preview.solution.mSolutionID,
    slot,
  };
}

/**
 * What a solution adds by itself: a rare item's +1 and, for a skill of the
 * avatar's specialization, +1 (`@shared/specialization.ts`, D-056).
 */
function ownBonusFor(solutionId: number, specialization: number | null | undefined): number {
  return solutionRollBonus(solutionsById()[String(solutionId)], specialization);
}

function rollForSolutionSlot(
  encounter: EncounterSnapshot,
  solution: VisibleSolutionSlot,
  specialization: number | null | undefined,
): number | null {
  const stored = storedRollForSolutionSlot(encounter, solution);
  return stored === null ? null : stored + ownBonusFor(solution.solutionId, specialization);
}

function storedRollForSolutionSlot(
  encounter: EncounterSnapshot,
  solution: VisibleSolutionSlot,
): number | null {
  if (solution.isPrimary) {
    return {
      A: encounter.rollPrimaryA ?? encounter.rollA ?? null,
      B: encounter.rollPrimaryB ?? encounter.rollA ?? null,
      C: encounter.rollPrimaryC ?? encounter.rollC ?? null,
      D: encounter.rollPrimaryD ?? encounter.rollC ?? null,
    }[solution.slot];
  }

  return {
    A: encounter.rollSecondaryA ?? encounter.rollB ?? null,
    B: encounter.rollSecondaryB ?? encounter.rollB ?? null,
    C: encounter.rollSecondaryC ?? encounter.rollD ?? null,
    D: encounter.rollSecondaryD ?? encounter.rollD ?? null,
  }[solution.slot];
}

export function SolutionBlock({
  diceButtonAsset = DEFAULT_DICE_BUTTON,
  drivesTimer = true,
  encounterRevealKey,
  hidden = false,
  panelOpen = false,
  onActionReveal,
  refusedCommits = 0,
  encounter,
  inventory,
  setRolls = null,
  onSetPick,
  onSetDice,
  onSwapSolution,
  lockedSetPicks,
  lockedDiceRolls,
  restoreLockedHover = true,
  specialization = null,
}: {
  diceButtonAsset?: string;
  /** False when the solutions are not what the player waits for (a level-up's choice, a witness, a result after a reload). */
  drivesTimer?: boolean;
  encounterRevealKey: string;
  hidden?: boolean;
  /** Lore, Inventory, Skillbook or the map covers the picture: hide everything, the hovering set too. */
  panelOpen?: boolean;
  /**
   * Called twice per choice: `phase: 'select'` when the player picks it, then
   * `phase: 'commit'` when the reveal timer fires. The server withholds rolls
   * until a choice is committed, so `roll` is usually null at commit time and
   * the revealed roll comes back with the committed room snapshot.
   */
  onActionReveal?: (
    action: EncounterAction,
    roll: number | null,
    solutionId?: number,
    phase?: ActionRevealPhase,
  ) => void;
  /** Goes up when a committed choice did not reach the server. */
  refusedCommits?: number;
  encounter: EncounterSnapshot;
  inventory: AvatarInventory | undefined;
  /** A committed solution set's own rolls, from the server's result (each dice roll shows on the dice). */
  setRolls?: { pickRolls?: number[]; diceFillRoll?: number; diceFillRolls?: number[] } | null;
  /** Locks one more pick of a solution set; resolves with all locked picks and their rolls. */
  onSetPick?: (slot: SlotLetter) => Promise<SolutionSetPickRecordView[]>;
  /** Reveals the next die of a set; resolves with every die face shown so far. */
  onSetDice?: () => Promise<number[]>;
  /** Opens the choice of another solution for a slot (D-087). */
  onSwapSolution?: (slot: SlotLetter) => void;
  /** Picks the server already locked in this encounter (after a reload). */
  lockedSetPicks?: SolutionSetPickRecordView[];
  /** Dice faces already revealed in this set (after a reload). */
  lockedDiceRolls?: number[];
  /**
   * A system event starts clean. Locked picks from the encounter that just
   * ended must not hover again on Atranor or a level-up.
   */
  restoreLockedHover?: boolean;
  /** The local avatar's specialization: +1 for its skills (D-056). */
  specialization?: number | null;
}) {
  const blockRef = useRef<HTMLDivElement | null>(null);
  const rollRevealTimer = useRef<number | null>(null);
  const [actionsVisible, setActionsVisible] = useState(false);
  const [actionsRevealSettled, setActionsRevealSettled] = useState(false);
  const [actionsInteractive, setActionsInteractive] = useState(false);
  const [enableRattleSlots, setEnableRattleSlots] = useState<Set<SlotLetter>>(
    () => new Set(),
  );
  const [diceEnableRattle, setDiceEnableRattle] = useState(false);
  const [diceRollCount, setDiceRollCount] = useState(0);
  /** Dice already risen above the slot in this set. The newest sits lowest. */
  const [hoveredDice, setHoveredDice] = useState(0);
  const hoveredDiceRef = useRef(0);
  /** Faces the server revealed, in the order rolled. Shown once each die arrives. */
  const [diceRolls, setDiceRolls] = useState<number[]>([]);
  const [revealedDiceCount, setRevealedDiceCount] = useState(0);
  const [lockpickBurst, setLockpickBurst] = useState(0);
  const [activeSolutionSlot, setActiveSolutionSlot] = useState<SlotLetter | null>(null);
  // Solution set (encounters needing more than one solution): the chosen
  // solutions hover above their slots until the set is complete.
  const setSize = solutionSetSize(encounter.encounterDifficulty);
  const [setPicks, setSetPicks] = useState<SlotLetter[]>([]);
  const [setCommitted, setSetCommitted] = useState(false);
  /** The choice (a set or a single one) is on its way: nothing more can be pressed. */
  const setCommittedRef = useRef(false);
  /** The server's locked picks: the item each takes and its roll (D-025). */
  const [pickRecords, setPickRecords] = useState<SolutionSetPickRecordView[]>([]);
  /** How many of them show their roll (a roll appears when its solution arrives). */
  const [revealedCount, setRevealedCount] = useState(0);
  const pickBusyRef = useRef(false);
  /** Not every browser's context menu event says what pressed. */
  const lastPointerTypeRef = useRef<string>('');
  const pickRecordsRef = useRef<SolutionSetPickRecordView[]>([]);
  const encounterKeyRef = useRef(encounter.snapshotId);
  /** The choice being played: everything else fades out meanwhile. */
  const [choiceFade, setChoiceFade] = useState<{ keepSlot: SlotLetter | null; keepDice: boolean } | null>(null);
  // Updated with every change, so taps in quick succession see each other.
  const setPicksRef = useRef<SlotLetter[]>([]);
  const [inboundFlownSlots, setInboundFlownSlots] = useState<Set<SlotLetter>>(
    () => new Set(),
  );
  const [boundRevealKey, setBoundRevealKey] = useState(encounterRevealKey);

  function carriedHover(): { dice: number[]; picks: SolutionSetPickRecordView[] } {
    if (!restoreLockedHover) {
      return { dice: [], picks: [] };
    }
    return {
      dice: lockedDiceRolls ?? [],
      picks: lockedSetPicks ?? [],
    };
  }

  function applyCarriedHover(carried: { dice: number[]; picks: SolutionSetPickRecordView[] }): void {
    hoveredDiceRef.current = carried.dice.length;
    setHoveredDice(carried.dice.length);
    setDiceRolls(carried.dice);
    setRevealedDiceCount(carried.dice.length);
    setPickRecords(carried.picks);
    pickRecordsRef.current = carried.picks;
    setRevealedCount(carried.picks.length);
    const slots = carried.picks.map((pick) => pick.slot);
    setPicksRef.current = slots;
    setSetPicks(slots);
    setCommittedRef.current = false;
    setSetCommitted(false);
    setChoiceFade(null);
    encounterKeyRef.current = encounter.snapshotId;
  }

  // Before paint, so the previous encounter's stack is not drawn on the next one.
  if (boundRevealKey !== encounterRevealKey) {
    setBoundRevealKey(encounterRevealKey);
    applyCarriedHover(carriedHover());
    setInboundFlownSlots(new Set());
    // Nor are its solutions and dice usable for a moment on the next one.
    setActionsVisible(false);
    setActionsRevealSettled(false);
    setActionsInteractive(false);
  }

  useEffect(() => {
    const onSpent = (): void => {
      hoveredDiceRef.current = 0;
      setHoveredDice(0);
      setDiceRolls([]);
      setRevealedDiceCount(0);
      setPicksRef.current = [];
      setSetPicks([]);
      setPickRecords([]);
      pickRecordsRef.current = [];
      setRevealedCount(0);
    };
    window.addEventListener(HOVER_SET_SPENT_EVENT, onSpent);
    return () => window.removeEventListener(HOVER_SET_SPENT_EVENT, onSpent);
  }, []);

  // The tutorial's first encounter and Atranor (D-092): before anything is used.
  const untouched = drivesTimer && actionsInteractive && !hidden && !panelOpen && choiceFade === null
    && activeSolutionSlot === null && diceRollCount === 0 && setPicks.length === 0 && diceRolls.length === 0
    && !lockedSetPicks?.length && !lockedDiceRolls?.length;
  const inAtranor = encounter.encounterId === ATRANOR_ENCOUNTER_ID;
  useTutorialTip('encounter', untouched && !inAtranor);
  useTutorialTip('atranor', untouched && inAtranor);

  useEffect(() => {
    setActionsVisible(false);
    setActionsRevealSettled(false);
    setActionsInteractive(false);
    setEnableRattleSlots(new Set());
    setDiceEnableRattle(false);
    setDiceRollCount(0);
    solutionTips.hide();
    setInboundFlownSlots(new Set());
    applyCarriedHover(carriedHover());
    pickBusyRef.current = false;

    let cancelled = false;

    async function runActionsReveal(): Promise<void> {
      // Timer 1 started with the click that left the last encounter; from here
      // its end is known. Without such a click it starts now.
      if (drivesTimer) {
        const inboundCount = (['A', 'B', 'C', 'D'] as const)
          .filter((slot) => solutionForSlot(encounter, inventory, slot)?.available).length;
        planFramePhase(
          NEXT_PHASE,
          ENCOUNTER_ACTIONS_REVEAL_DELAY_MS + SOLUTION_REVEAL_TOTAL_MS + REVEAL_FRAMES_MS + inboundFlightsMs(inboundCount),
        );
      }
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, ENCOUNTER_ACTIONS_REVEAL_DELAY_MS);
      });

      if (cancelled) {
        return;
      }

      await waitForNextPaint();

      if (cancelled) {
        return;
      }

      setActionsVisible(true);

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SOLUTION_REVEAL_TOTAL_MS);
      });

      if (cancelled) {
        return;
      }

      setActionsRevealSettled(true);
      await waitForNextPaint();

      if (cancelled) {
        return;
      }

      const inboundFlights = buildInboundSolutionFlights(
        blockRef.current,
        encounter,
        inventory,
      );
      const completedInboundFlights = new Set<SlotLetter>();

      if (inboundFlights.length > 0) {
        if (drivesTimer) {
          planFramePhase(NEXT_PHASE, inboundFlightsMs(inboundFlights.length));
        }
        await playSolutionSlotInboundFlights(inboundFlights, (flightId) => {
          if (cancelled) {
            return;
          }

          completedInboundFlights.add(flightId as SlotLetter);
          setInboundFlownSlots(new Set(completedInboundFlights));
        });
      }

      if (cancelled) {
        return;
      }

      setActionsInteractive(true);
      setDiceEnableRattle(true);
      // The solutions wobble: timer 1 is over.
      if (drivesTimer) {
        endFramePhase(NEXT_PHASE);
      }

      const slotsToRattle = (['A', 'B', 'C', 'D'] as const).filter((slot) => {
        return completedInboundFlights.has(slot);
      });

      if (slotsToRattle.length > 0) {
        setEnableRattleSlots(new Set(slotsToRattle));
      }

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, SOLUTION_ENABLE_RATTLE_MS);
      });

      if (!cancelled) {
        setEnableRattleSlots(new Set());
        setDiceEnableRattle(false);
      }
    }

    void runActionsReveal();

    return () => {
      cancelled = true;
    };
    // Only re-run reveal when the encounter snapshot changes — not on room poll object churn.
  }, [encounterRevealKey]);

  useEffect(() => {
    if (hidden) {
      solutionTips.hide();
    }
  }, [hidden]);

  const solutionSlots = ['A', 'B', 'dice', 'C', 'D'] as const;
  const visibleSlots = {
    A: solutionForSlot(encounter, inventory, 'A'),
    B: solutionForSlot(encounter, inventory, 'B'),
    C: solutionForSlot(encounter, inventory, 'C'),
    D: solutionForSlot(encounter, inventory, 'D'),
  };

  useEffect(() => () => {
    clearRollRevealTimer();
  }, []);

  function clearRollRevealTimer(): void {
    if (rollRevealTimer.current !== null) {
      window.clearTimeout(rollRevealTimer.current);
      rollRevealTimer.current = null;
    }
    setActiveSolutionSlot(null);
  }

  const actionsReady = actionsInteractive && !hidden;
  const actionsRevealing = actionsVisible && !hidden;
  // The game's shared tooltip: toward the picture's centre, corner-anchored
  // (centred for the dice), gold marker, short hover delay and soft fade.
  const solutionTips = useGameTooltip();
  const consumeLongPressActivation = solutionTips.consumeLongPressActivation;

  function solutionTooltipContent(key: string, info: SolutionTooltipState): GameTooltipContent | null {
    if (!actionsReady) {
      return null;
    }
    const compact = isCompactDiceTooltip(info);
    return {
      key,
      shellStyle: {
        width: 220,
        maxWidth: 220,
        // Sized by its text; never scrolls (the gold marker sits just outside the frame).
        overflow: 'visible',
        textAlign: 'left',
        ...(info.unavailable ? unavailableSolutionTooltipStyle : {}),
        ...(compact ? compactDiceTooltipStyle : {}),
      },
      body: info.unavailable ? (
        <>
          <TooltipTitle name={info.name} notation={info.notation} nameStyle={unavailableTooltipTitleStyle} />
          <TooltipDivider bleed={5.5} />
          <div style={unavailableTooltipDetailStyle}>{info.detail}</div>
        </>
      ) : compact ? (
        <>
          <TooltipTitle name={info.name} notation={info.notation} nameStyle={compactDiceTooltipTitleStyle} />
          <TooltipDivider />
          <div style={compactDiceTooltipDetailStyle}>{info.detail}</div>
        </>
      ) : (
        <>
          <TooltipTitle name={info.name} notation={info.notation} nameStyle={encounterTooltipTitleStyle} />
          <TooltipDivider />
          {info.description ? (
            <div style={encounterTooltipDescriptionStyle}>{info.description}</div>
          ) : null}
          <div style={encounterTooltipDetailStyle}>{info.detail}</div>
        </>
      ),
    };
  }

  function solutionTooltipFor(solution: VisibleSolutionSlot): GameTooltipContent | null {
    const bonus = (solution.isPrimary
      ? PRIMARY_SOLUTION_ROLL_BONUS
      : SECONDARY_SOLUTION_ROLL_BONUS) + ownBonusFor(solution.solutionId, specialization);

    return solutionTooltipContent(`solution-${solution.slot}`, {
      name: solution.name,
      description: solution.available ? solution.description : '',
      detail: formatSolutionChargeTooltipDetail(solution),
      notation: formatRollNotation(bonus, encounter.encounterDifficulty ?? 1),
      unavailable: !solution.available,
    });
  }

  function diceTooltip(): GameTooltipContent | null {
    const missing = setSize - setPicks.length - hoveredDice;
    const detail = setSize > 1
      ? (missing > 1 ? 'one roll, then another' : 'one roll')
      : 'try your luck';
    return solutionTooltipContent('dice', {
      name: 'Dice',
      description: '',
      detail,
      notation: formatRollNotation(DICE_ROLL_BONUS, encounter.encounterDifficulty ?? 1),
      unavailable: false,
    });
  }

  function hideSolutionTooltip(): void {
    solutionTips.hide();
  }


  function handleDiceButtonClick(): void {
    if (consumeLongPressActivation()) {
      return;
    }

    if (!actionsReady) {
      return;
    }

    handleDiceClick();
  }

  function wait(ms: number): Promise<void> {
    return new Promise((resolve) => {
      window.setTimeout(resolve, ms);
    });
  }

  /** One spin of the dice for each gap it fills. A difficulty of 2 with no solution spins twice. */
  async function playDiceAnimations(times: number): Promise<void> {
    const spins = Math.max(1, times);
    for (let index = 0; index < spins; index += 1) {
      playSfx(DICE_SOUND);
      setDiceRollCount((count) => count + 1);
      await wait(DICE_ROLL_ANIMATION_MS);
    }
  }

  async function handleDiceClick(): Promise<void> {
    if (setCommitted || setCommittedRef.current || pickBusyRef.current) {
      return;
    }
    if (setSize > 1) {
      await rollOneDieIntoSet();
      return;
    }

    clearRollRevealTimer();
    hideSolutionTooltip();
    onActionReveal?.('dice', null, undefined, 'select');
    setChoiceFade({ keepSlot: null, keepDice: true });
    pickBusyRef.current = true;
    planFramePhase(
      actPhaseKey(encounter.snapshotId),
      DICE_ROLL_ANIMATION_MS + RESULT_READY_ESTIMATE_MS,
      { estimate: true },
    );
    try {
      await playDiceAnimations(1);
      if (encounterKeyRef.current !== encounter.snapshotId) {
        return;
      }
      setCommittedRef.current = true;
      recordCommittedAction(encounter.snapshotId, 'dice');
      onActionReveal?.('dice', encounter.rollE ?? null, undefined, 'commit');
    } finally {
      pickBusyRef.current = false;
    }
  }

  /**
   * One press fills one missing place. The spin finishes, then the die rises
   * and hovers. Another press pushes that die up. The set resolves on the
   * press that fills the last place.
   */
  async function rollOneDieIntoSet(): Promise<void> {
    const step = nextSetDiceRoll(setSize, setPicksRef.current.length, hoveredDiceRef.current);
    if (step === 'ignore') {
      commitFullSet();
      return;
    }

    if (!onSetDice) {
      return;
    }

    clearRollRevealTimer();
    hideSolutionTooltip();
    pickBusyRef.current = true;
    const snapshotId = encounter.snapshotId;
    // Timer 2 starts with the action that completes the set.
    const completesSet = step !== 'hover';
    if (completesSet) {
      planFramePhase(
        actPhaseKey(encounter.snapshotId),
        DICE_ROLL_ANIMATION_MS + SOLUTION_HOVER_RISE_MS + SET_LAST_ROLL_READ_MS + RESULT_READY_ESTIMATE_MS,
        { estimate: true },
      );
    }
    let rolled = false;
    try {
      const [rolls] = await Promise.all([
        onSetDice().catch((error: unknown) => {
          console.error('Solution set dice failed', error);
          return null;
        }),
        playDiceAnimations(1),
      ]);
      if (!rolls || encounterKeyRef.current !== snapshotId) {
        return;
      }
      const expected = hoveredDiceRef.current + 1;
      if (rolls.length !== expected) {
        return;
      }
      rolled = true;
      hoveredDiceRef.current = rolls.length;
      setHoveredDice(rolls.length);
      setDiceRolls(rolls);
      // The roll shows when the die arrives at its hover place.
      await wait(SOLUTION_HOVER_RISE_MS);
      if (encounterKeyRef.current !== snapshotId) {
        return;
      }
      setRevealedDiceCount(rolls.length);
      if (step === 'hover') {
        return;
      }
      const picks = setPicksRef.current;
      window.setTimeout(() => {
        if (encounterKeyRef.current !== snapshotId || setCommittedRef.current) {
          return;
        }
        if (step === 'commit-mixed') {
          void commitSolutionSet(picks, true, true);
          return;
        }
        commitDiceSet();
      }, SET_LAST_ROLL_READ_MS);
    } finally {
      pickBusyRef.current = false;
      if (completesSet && !rolled) {
        cancelFramePhase(actPhaseKey(snapshotId));
      }
    }
  }

  function commitDiceSet(): void {
    setCommittedRef.current = true;
    setSetCommitted(true);
    setChoiceFade({ keepSlot: null, keepDice: true });
    planFramePhase(actPhaseKey(encounter.snapshotId), RESULT_READY_ESTIMATE_MS, { estimate: true });
    recordCommittedAction(encounter.snapshotId, 'dice', { picks: [], diceFill: true });
    onActionReveal?.('dice', encounter.rollE ?? null, undefined, 'commit');
  }

  /** A full set that was never committed (a reload in between, a lost request) resolves now. */
  function commitFullSet(): void {
    const picks = setPicksRef.current;
    const dice = hoveredDiceRef.current;
    if (setSize <= 1 || setCommittedRef.current || pickBusyRef.current || picks.length + dice < setSize) {
      return;
    }
    if (picks.length > 0) {
      void commitSolutionSet(picks, dice > 0, true);
    } else {
      commitDiceSet();
    }
  }

  useEffect(() => {
    if (actionsReady) {
      commitFullSet();
    }
  }, [actionsReady]);

  // The choice did not arrive: it can be made again.
  useEffect(() => {
    if (refusedCommits === 0) {
      return;
    }
    setCommittedRef.current = false;
    setSetCommitted(false);
    setChoiceFade(null);
    cancelFramePhase(actPhaseKey(encounter.snapshotId));
  }, [refusedCommits]);

  function handleSolutionButtonClick(solution: VisibleSolutionSlot): void {
    if (consumeLongPressActivation()) {
      return;
    }

    if (!actionsReady || !solution.available) {
      return;
    }

    if (setSize > 1) {
      commitFullSet();
      void handleSetPick(solution);
      return;
    }

    handleSolutionClick(solution);
  }

  function setAllocation(picks: readonly SlotLetter[]) {
    return allocateSolutionSetPicks({ encounter, inventory, picks, locked: pickRecordsRef.current });
  }

  /** Whether another solution can be put in the slot now (D-087). */
  function canSwap(slot: SlotLetter): boolean {
    return onSwapSolution !== undefined
      && actionsReady
      && !setCommitted
      && !choiceFade
      && activeSolutionSlot === null
      && setPicks.length + hoveredDice < setSize
      && inboundFlownSlots.has(slot)
      && swapOptions({ encounter, inventory, slot, locked: pickRecords }).length > 0;
  }

  function openSwap(slot: SlotLetter): void {
    if (!canSwap(slot) || pickBusyRef.current || setCommittedRef.current || rollRevealTimer.current !== null) {
      return;
    }
    hideSolutionTooltip();
    onSwapSolution?.(slot);
  }

  /**
   * One more solution for the set (D-025): it plays the solution animation on
   * its slot while the server locks it and reveals its roll; then it rises to
   * hover (pushing the earlier ones up) and its roll shows as it arrives.
   * Locked picks cannot be taken back.
   */
  async function handleSetPick(solution: VisibleSolutionSlot): Promise<void> {
    if (setCommitted || setCommittedRef.current || pickBusyRef.current || rollRevealTimer.current !== null) {
      return;
    }
    const next = [...setPicksRef.current, solution.slot];
    if (
      next.length + hoveredDiceRef.current > setSize
      || !setAllocation(next)
      || !onSetPick
    ) {
      return;
    }

    pickBusyRef.current = true;
    hideSolutionTooltip();
    playSfx(pickSolutionSound(), { scale: SOLUTION_PLAYBACK_SCALE });
    setLockpickBurst((burst) => burst + 1);
    setActiveSolutionSlot(solution.slot);
    // Timer 2 starts with the action that completes the set.
    const completesSet = next.length + hoveredDiceRef.current === setSize;
    if (completesSet) {
      planFramePhase(
        actPhaseKey(encounter.snapshotId),
        SOLUTION_ROLL_REVEAL_MS + SOLUTION_HOVER_RISE_MS + SET_LAST_ROLL_READ_MS + RESULT_READY_ESTIMATE_MS,
        { estimate: true },
      );
    }
    let picked = false;

    try {
      const [records] = await Promise.all([
        onSetPick(solution.slot).catch((error: unknown) => {
          console.error('Solution set pick failed', error);
          return null;
        }),
        wait(SOLUTION_ROLL_REVEAL_MS),
      ]);
      setActiveSolutionSlot(null);
      if (!records || records.length !== next.length || encounterKeyRef.current !== encounter.snapshotId) {
        return;
      }

      picked = true;
      if (records.length === 1) {
        // The party sees the first choice, as with a single solution.
        onActionReveal?.(solution.slot, null, records[0]!.solutionId, 'select');
      }
      const slots = records.map((record) => record.slot);
      setPicksRef.current = slots;
      setSetPicks(slots);
      setPickRecords(records);
      pickRecordsRef.current = records;
      // The roll shows when the solution arrives at its hover place.
      await wait(SOLUTION_HOVER_RISE_MS);
      if (encounterKeyRef.current !== encounter.snapshotId) {
        return;
      }
      setRevealedCount(records.length);

      if (records.length + hoveredDiceRef.current === setSize) {
        const withDice = hoveredDiceRef.current > 0;
        window.setTimeout(() => {
          if (encounterKeyRef.current === encounter.snapshotId) {
            void commitSolutionSet(slots, withDice, withDice);
          }
        }, SET_LAST_ROLL_READ_MS);
      }
    } finally {
      pickBusyRef.current = false;
      if (completesSet && !picked) {
        cancelFramePhase(actPhaseKey(encounter.snapshotId));
      }
    }
  }

  async function commitSolutionSet(
    picks: SlotLetter[],
    diceFill: boolean,
    skipSpins = false,
  ): Promise<void> {
    if (picks.length === 0 || setCommitted || setCommittedRef.current) {
      return;
    }

    clearRollRevealTimer();
    hideSolutionTooltip();
    setCommittedRef.current = true;
    setSetCommitted(true);
    // The hovering set stays; the bar (and the dice, unless it finished the set) fades.
    setChoiceFade({ keepSlot: null, keepDice: diceFill });

    const first = picks[0]!;
    const solutionSet = { picks: [...picks], diceFill };
    // Every chosen solution already rose. Dice pressed into the set already rose too.
    const spins = diceFill && !skipSpins ? Math.max(1, setSize - picks.length) : 0;
    planFramePhase(
      actPhaseKey(encounter.snapshotId),
      spins * DICE_ROLL_ANIMATION_MS + RESULT_READY_ESTIMATE_MS,
      { estimate: true },
    );
    if (spins > 0) {
      await playDiceAnimations(spins);
    }
    if (encounterKeyRef.current !== encounter.snapshotId) {
      return;
    }
    recordCommittedAction(encounter.snapshotId, first, solutionSet);
    onActionReveal?.(first, null, pickRecordsRef.current[0]?.solutionId, 'commit');
  }

  function handleSolutionClick(solution: VisibleSolutionSlot): void {
    if (setCommittedRef.current || pickBusyRef.current) {
      return;
    }
    clearRollRevealTimer();
    hideSolutionTooltip();

    const roll = rollForSolutionSlot(encounter, solution, specialization);
    playSfx(pickSolutionSound(), { scale: SOLUTION_PLAYBACK_SCALE });
    setActiveSolutionSlot(solution.slot);
    setChoiceFade({ keepSlot: solution.slot, keepDice: false });
    // Timer 2: from using the solution until the result can be clicked.
    planFramePhase(
      actPhaseKey(encounter.snapshotId),
      SOLUTION_ROLL_REVEAL_MS + RESULT_READY_ESTIMATE_MS,
      { estimate: true },
    );
    onActionReveal?.(solution.slot, null, solution.solutionId, 'select');
    rollRevealTimer.current = window.setTimeout(() => {
      setCommittedRef.current = true;
      recordCommittedAction(encounter.snapshotId, solution.slot);
      onActionReveal?.(solution.slot, roll, solution.solutionId, 'commit');
      setActiveSolutionSlot(null);
      rollRevealTimer.current = null;
    }, SOLUTION_ROLL_REVEAL_MS);
  }

  return (
    <div
      inert={hidden ? true : undefined}
      onPointerDownCapture={(event) => {
        lastPointerTypeRef.current = event.pointerType;
      }}
      ref={blockRef}
      {...{ [PROTECTED_SURFACE_ATTR]: '' }}
      style={{
        ...solutionBlockStyle,
        pointerEvents: hidden ? 'none' : 'auto',
      }}
    >
      <style>
        {'@keyframes morkahja-solution-reveal-left { 0% { opacity: 0; transform: rotate(-14deg) scale(0.86); } 55% { opacity: 0.42; transform: rotate(-6deg) scale(0.94); } 82% { opacity: 0.88; transform: rotate(-2deg) scale(0.99); } 100% { opacity: 1; transform: rotate(0deg) scale(1); } }'}
        {'@keyframes morkahja-solution-reveal-left-unavailable { 0% { opacity: 0; transform: rotate(-14deg) scale(0.86); } 55% { opacity: 0.16; transform: rotate(-6deg) scale(0.94); } 82% { opacity: 0.33; transform: rotate(-2deg) scale(0.99); } 100% { opacity: 0.37; transform: rotate(0deg) scale(1); } }'}
        {'@keyframes morkahja-solution-reveal-right { 0% { opacity: 0; transform: rotate(14deg) scale(0.86); } 55% { opacity: 0.42; transform: rotate(6deg) scale(0.94); } 82% { opacity: 0.88; transform: rotate(2deg) scale(0.99); } 100% { opacity: 1; transform: rotate(0deg) scale(1); } }'}
        {'@keyframes morkahja-solution-reveal-right-unavailable { 0% { opacity: 0; transform: rotate(14deg) scale(0.86); } 55% { opacity: 0.16; transform: rotate(6deg) scale(0.94); } 82% { opacity: 0.33; transform: rotate(2deg) scale(0.99); } 100% { opacity: 0.37; transform: rotate(0deg) scale(1); } }'}
        {'@keyframes morkahja-solution-reveal-dice { 0% { opacity: 0; transform: rotate(-12deg) scale(0.92); } 55% { opacity: 0.42; transform: rotate(-5deg) scale(0.96); } 82% { opacity: 0.88; transform: rotate(-1deg) scale(0.99); } 100% { opacity: 1; transform: rotate(0deg) scale(1); } }'}
        {'@keyframes morkahja-solution-lockpick { 0% { transform: rotate(0deg) scale(1); filter: brightness(1); } 12% { transform: rotate(-16deg) scale(1.05); filter: brightness(1.15); } 24% { transform: rotate(14deg) scale(1.03); } 36% { transform: rotate(-10deg) scale(1.06); } 48% { transform: rotate(8deg) scale(1.04); } 60% { transform: rotate(-5deg) scale(1.07); filter: brightness(1.35); } 72% { transform: rotate(3deg) scale(1.02); } 84% { transform: rotate(0deg) scale(1.1); filter: brightness(1.55); } 100% { transform: rotate(0deg) scale(1); filter: brightness(1); } }'}
        {'@keyframes morkahja-solution-enable-rattle { 0%, 100% { transform: rotate(0deg) scale(1); } 18% { transform: rotate(-3.5deg) scale(1.04); } 36% { transform: rotate(3.5deg) scale(1.03); } 54% { transform: rotate(-2.5deg) scale(1.05); } 72% { transform: rotate(2deg) scale(1.02); } 86% { transform: rotate(-1deg) scale(1.03); } }'}
        {'@keyframes morkahja-solution-hover-rise { 0% { opacity: 0; transform: translateY(72px) scale(0.86); } 100% { opacity: 1; transform: translateY(0) scale(1); } }'}
        {'@keyframes morkahja-solution-roll-in { 0% { opacity: 0; transform: scale(1.4); } 100% { opacity: 1; transform: scale(1); } }'}
        {'@keyframes morkahja-solution-hover-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }'}
        {'@keyframes morkahja-dice-roll { 0% { transform: rotate(0deg) translateY(0); } 12.5% { transform: rotate(90deg) translateY(-8px); } 25% { transform: rotate(180deg) translateY(0); } 37.5% { transform: rotate(270deg) translateY(-7px); } 50% { transform: rotate(360deg) translateY(0); } 62.5% { transform: rotate(450deg) translateY(-6px); } 75% { transform: rotate(540deg) translateY(0); } 87.5% { transform: rotate(630deg) translateY(-3px); } 100% { transform: rotate(720deg) translateY(0); } }'}
      </style>
      <div
        aria-label="Solution actions"
        style={{
          ...solutionActionsLayerStyle,
          // A committed set stays: its solutions show their rolls, then fly in.
          // Not over Lore, Inventory, Skillbook or the map (Babuni, 2026-11-18).
          opacity: panelOpen || (hidden && !setCommitted) ? 0 : 1,
          pointerEvents: panelOpen || hidden || !actionsReady ? 'none' : 'auto',
          transition: fadeTransition,
        }}
      >
        {solutionSlots.map((slot) => {
          if (slot === 'dice') {
            return (
            <div
              key={slot}
              style={{
                ...diceSlotStyle,
                ...motionForDiceSlot(
                  diceRevealStyle(actionsRevealing, actionsReady),
                  hoveredDice > 0,
                ),
                ...(choiceFade && !choiceFade.keepDice ? otherChoicesFadeStyle : {}),
              }}
            >
              {Array.from({ length: hoveredDice }, (_, index) => {
                const stackIndex = hoveredDice - 1 - index;
                const rolls = diceRolls.length > 0
                  ? diceRolls
                  : (setRolls?.diceFillRolls
                    ?? (setRolls?.diceFillRoll !== undefined ? [setRolls.diceFillRoll] : []));
                const roll = index < revealedDiceCount || setCommitted ? rolls[index] : undefined;
                return (
                  <span
                    aria-label={roll !== undefined ? `Dice, roll ${displayRollAsD20(roll)}` : 'Dice'}
                    data-dice-hover=""
                    key={`${encounterRevealKey}-dice-hover-${index}`}
                    role="img"
                    style={{
                      ...solutionHoverButtonStyle,
                      bottom: solutionHoverStackBottom(stackIndex, hoveredDice),
                      zIndex: 2 + stackIndex,
                      pointerEvents: 'none',
                      transition: `bottom ${SOLUTION_HOVER_RISE_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
                    }}
                  >
                    <span style={solutionHoverRiseStyle}>
                      <span style={solutionHoverBobStyle}>
                        <img
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          src={diceButtonAsset}
                          style={diceImageStyle}
                        />
                        {roll !== undefined ? (
                          <span aria-hidden="true" className="morkahja-result-outcome" style={solutionHoverRollStyle}>
                            {displayRollAsD20(roll)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </span>
                );
              })}
              <button
                aria-disabled={!actionsReady}
                aria-label="Roll dice"
                className="morkahja-footer-button"
                disabled={!actionsReady}
                onClick={handleDiceButtonClick}
                {...solutionTips.bindTooltip(diceTooltip)}
                style={{
                  ...diceButtonStyle,
                  // The button makes room for the result. Hovering dice stay until they fly.
                  ...(choiceFade?.keepDice && setCommitted && hidden
                    ? { ...otherChoicesFadeStyle, transitionDelay: `${SET_ROLLS_DISPLAY_MS}ms` }
                    : {}),
                }}
                type="button"
              >
                <span className="morkahja-footer-button-visual">
                  <span
                    key={`${encounterRevealKey}-dice-rattle`}
                    style={{
                      display: 'block',
                      ...(diceEnableRattle && diceRollCount === 0
                        ? enableRattleAnimationStyle
                        : {}),
                    }}
                  >
                    <span
                      key={diceRollCount}
                      style={{
                        display: 'block',
                        ...(diceRollCount > 0 ? diceRollAnimationStyle : {}),
                      }}
                    >
                      <img
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        src={diceButtonAsset}
                        style={diceImageStyle}
                      />
                    </span>
                  </span>
                </span>
              </button>
            </div>
            );
          }

          const visibleSlot = visibleSlots[slot];

          if (!visibleSlot) {
            const emptyDirection: SolutionRevealDirection = slot === 'A' || slot === 'B'
              ? 'left'
              : 'right';

            return (
              <span
                aria-hidden="true"
                key={slot}
                style={{
                  ...solutionButtonStyle,
                  ...solutionInboundButtonStyle(actionsRevealing),
                  ...(!actionsRevealSettled && actionsRevealing
                    ? solutionRevealSpinStyle(emptyDirection)
                    : {}),
                  ...(choiceFade ? otherChoicesFadeStyle : {}),
                  width: SOLUTION_ACTION_SIZE,
                  height: SOLUTION_ACTION_SIZE,
                }}
              />
            );
          }

          const revealDirection: SolutionRevealDirection = slot === 'A' || slot === 'B'
            ? 'left'
            : 'right';

          const showAsOwned = visibleSlot.available && inboundFlownSlots.has(slot);
          // Every locked pick hovers on its own, showing the item the server
          // took; the newest hovers lowest and pushes the earlier ones up.
          const slotPicks = pickRecords
            .map((pick, pickIndex) => ({ pick, pickIndex }))
            .filter(({ pick }) => pick.slot === slot);
          // While a set is being chosen, a slot whose solution is all taken dims.
          const roomLeft = setSize - setPicks.length - hoveredDice;
          const nextAllocation = setPicks.length > 0 ? setAllocation([...setPicks, slot]) : null;
          const addable = !setCommitted
            && roomLeft > 0
            && (setPicks.length === 0 || nextAllocation !== null);
          // When the slot's own item is spent, it refills from another of the
          // same kind (Babuni, 2026-11-17); the slot shows the item it will take.
          const nextItemId = addable ? nextAllocation?.[nextAllocation.length - 1]?.solutionId : undefined;
          const refillSolution = nextItemId != null && nextItemId !== visibleSlot.solutionId
            ? solutionsById()[String(nextItemId)]
            : undefined;
          const slotImageSrc = refillSolution ? solutionImagePath(refillSolution) : visibleSlot.imageSrc;
          const slotItemName = refillSolution?.mSolutionName ?? visibleSlot.name;
          const dimForSet = setSize > 1
            && (setPicks.length > 0 || hoveredDice > 0)
            && visibleSlot.available
            && !addable;

          return (
            <div key={slot} style={solutionSlotCellStyle}>
              {slotPicks.map(({ pick, pickIndex }, order) => {
                const pickSolution = solutionsById()[String(pick.solutionId)];
                const stackIndex = slotPicks.length - 1 - order;
                const rollShown = pickIndex < revealedCount;
                return (
                  <span
                    aria-label={`${pickSolution?.mSolutionName ?? visibleSlot.name}${rollShown ? `, roll ${displayRollAsD20(pick.roll)}` : ''}`}
                    data-solution-hover={slot}
                    data-solution-ids={String(pick.solutionId)}
                    key={`${encounterRevealKey}-hover-${pickIndex}`}
                    role="img"
                    style={{
                      ...solutionHoverButtonStyle,
                      bottom: solutionHoverStackBottom(stackIndex, slotPicks.length),
                      zIndex: 2 + stackIndex,
                      pointerEvents: 'none',
                      transition: `bottom ${SOLUTION_HOVER_RISE_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)`,
                    }}
                  >
                    <span style={solutionHoverRiseStyle}>
                      <span style={solutionHoverBobStyle}>
                        <span
                          className="morkahja-footer-button-visual"
                          style={{
                            ...solutionIconShellStyle,
                            display: 'block',
                          }}
                        >
                          <SolutionImage
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            src={pickSolution ? solutionImagePath(pickSolution) : visibleSlot.imageSrc}
                            style={solutionImageStyle}
                          />
                        </span>
                        {rollShown ? (
                          <span aria-hidden="true" className="morkahja-result-outcome" style={solutionHoverRollStyle}>
                            {displayRollAsD20(pick.roll)}
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </span>
                );
              })}
              <button
                aria-disabled={!actionsReady || !visibleSlot.available}
                aria-label={
                  visibleSlot.available
                    ? `Use ${slotItemName} in slot ${slot}`
                    : `${visibleSlot.name} required for slot ${slot}, not available`
                }
                className={`morkahja-footer-button${
                  showAsOwned ? '' : ' morkahja-footer-button--unavailable'
                }`}
                data-solution-slot={slot}
                disabled={!actionsReady}
                {...solutionTips.bindTooltip(() => solutionTooltipFor(visibleSlot))}
                onContextMenu={(event) => {
                  event.preventDefault();
                  // A long press on a touch screen sends this too; there it shows the tooltip.
                  if (lastPointerTypeRef.current !== 'touch' && lastPointerTypeRef.current !== 'pen') {
                    openSwap(slot);
                  }
                }}
                onClick={() => {
                  handleSolutionButtonClick(visibleSlot);
                }}
                style={{
                  ...solutionButtonStyle,
                  ...solutionInboundButtonStyle(actionsRevealing),
                  ...(dimForSet ? { opacity: 0.45 } : {}),
                  ...(choiceFade && choiceFade.keepSlot !== slot ? otherChoicesFadeStyle : {}),
                }}
                type="button"
              >
                <span
                  className="morkahja-footer-button-visual"
                  key={activeSolutionSlot === slot ? `${slot}-use-${lockpickBurst}` : `${slot}-idle`}
                  style={{
                    ...solutionIconShellStyle,
                    ...solutionIconShellRevealStyle(
                      actionsRevealing,
                      actionsRevealSettled,
                      revealDirection,
                      visibleSlot.available,
                      slot,
                      inboundFlownSlots,
                    ),
                    ...(enableRattleSlots.has(slot) ? enableRattleAnimationStyle : {}),
                    ...(activeSolutionSlot === slot ? lockpickAnimationStyle : {}),
                    ...(visibleSlot.available
                      && visibleSlot.isPrimary
                      && actionsReady
                      && inboundFlownSlots.has(slot)
                      ? primarySolutionGlowStyle
                      : {}),
                  }}
                >
                  <SolutionImage
                    alt=""
                    aria-hidden="true"
                    // The charges held of this item; none while a refill brings in another.
                    charges={visibleSlot.available && !refillSolution ? visibleSlot.displayedUses : null}
                    draggable={false}
                    src={slotImageSrc}
                    style={solutionImageStyle}
                  />
                </span>
              </button>
              {canSwap(slot) ? (
                <button
                  aria-label={`Swap ${slotItemName} in slot ${slot}`}
                  className="morkahja-footer-button"
                  data-solution-swap={slot}
                  onClick={() => openSwap(slot)}
                  style={swapButtonStyle}
                  type="button"
                >
                  <span className="morkahja-footer-button-visual" style={{ display: 'grid', placeItems: 'center' }}>
                    <SwapSymbol />
                  </span>
                </button>
              ) : null}
            </div>
            );
        })}
      </div>
      {!hidden ? solutionTips.layer : null}
    </div>
  );
}

export default SolutionBlock;
