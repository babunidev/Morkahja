import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { AvatarInventory, EncounterAction } from '../../../api/http.js';
import { gameSolutions } from '../../../data/gameContent.js';
import { displayRollAsD20, interpretRoll } from '@shared/diceInterpreter';
import {
  encounterLossesFromSolutionIds,
  usedEncounterSolutions,
  type EncounterInventoryChange,
} from '../encounterInventoryPreview.js';
import { BOTTOM_EDGE_ANCHOR_STYLE } from './decorativeFrameShared.js';
import { actPhaseKey, endFramePhase, middleElement, planFramePhase } from '../frameTimer.js';
import { GameTooltipCard, TooltipDivider, useGameTooltip, type GameTooltipContent } from '../GameTooltip.js';
import type { CollectedInventoryChange } from '../collectedInventory.js';
import {
  animationAlreadyPlayed,
  claimAnimationOnce,
  committedActionFor,
  committedSolutionSetFor,
  markHoverSetSpent,
  setRollsPauseMs,
  takeCommittedDiceFlight,
  takeCommittedSolutionSpend,
  getAvatarPortraitRect,
  getFooterButtonRect,
  landingRevealMs,
  LOSS_ARRIVAL_MS,
  LOSS_ARRIVAL_STAGGER_MS,
  LOSS_ROW_FADE_IN_MS,
  REWARD_EMERGE_MS,
  REWARD_EMERGE_STAGGER_MS,
  playLossArrivals,
  playLossBubblesFromTargets,
  playRewardEmergence,
  playRewardFlights,
  playUsedSolutionsIntoEncounter,
  type UsedSolutionFlightSpec,
  SINGLE_DIE_FACE_MS,
  SINGLE_HOVER_READ_MS,
  SINGLE_HOVER_RISE_MS,
  flyRollNumbersToAvatar,
  hoverRollNumbers,
  riseAndHover,
  takeCommittedSingleDiceFlight,
  USED_SOLUTION_FLIGHT_MS,
  USED_SOLUTION_STAGGER_MS,
  resultLossSequenceDurationMs,
  rewardFlyTargetKind,
  type LossBubbleTargetSpec,
  type LossArrivalSpec,
  type RewardFlightSpec,
  setResultBehindPanel,
} from '../rewardFlyAnimation.js';
import {
  preventImageContextMenu,
  PROTECTED_SURFACE_ATTR,
  protectedImageProps,
} from '../../protectedImage.js';
import {
  CONTINUE_SOUND,
  DEFAULT_BUTTON_SOUND,
  playLossSound,
  playRewardPickupSound,
  playSfx,
} from '../../sfx.js';
import { waitForNextPaint } from '../../transitions/avatarEnterTransition.js';
import { releaseAvatarRoll } from '../avatarRollHold.js';
import {
  LEVEL_UP_ENCOUNTER_ID,
  rewardQuantityForVisibleEntry,
  visibleEncounterRewards,
} from '../visibleEncounterRewards.js';
import {
  ENCOUNTER_ACTIONS_FADE_DURATION_MS,
  fadeTransition,
} from '../../transitions/fade.js';
import { assetUrl } from '../../../assetUrl.js';
import { essenceSlotElement, landEssenceInSlot, reserveEssenceSlot, takeFromEssenceSlots } from '../essenceSlots.js';
import { SolutionImage } from '../../common/SolutionFrame.js';
import { SOLUTION_SIZE } from '../../common/solutionSize.js';
import { solutionTypeLabel } from './solutionTypeLabels.js';

const CONTINUE_BUTTON = assetUrl('/UI/09_GAME/im_button_continue.webp');
const SOLUTION_IMAGE_ROOT = assetUrl('/game/solutionimages');
const ESSENCE_INVENTORY_TYPE = 3;
/** A real essence (a life); Atranor items share the inventory type but not the slots. */
const ESSENCE_SOLUTION_TYPE = 15;
interface SolutionRecord {
  mSolutionIconName: string;
  mSolutionID: number;
  mSolutionInventoryType: number;
  mSolutionName: string;
  mSolutionText?: string;
  /** 15 for a real essence, 77 for an Atranor item. */
  mSolutionType?: number;
  mSolutionUses: number;
}

interface VisibleReward {
  quantity: number;
  solution: SolutionRecord;
}


/**
 * The result uses the solution bar's place and grid (A, B, dice, C, D; see
 * SolutionBlock), which is hidden while a result shows: rewards take the A-D
 * slots and Continue takes the middle. No background bar.
 */
// The size of a solution in the Inventory (Babuni, 2026-11-26; it was 64 px).
const RESULT_SLOT_SIZE = SOLUTION_SIZE;
/** Babuni's order: middle, left, right, far left, far right. */
const RESULT_SLOT_ORDER = [3, 2, 4, 1, 5] as const;
/** When the Continue arrow holds the middle (nothing to collect, or watching). */
const RESULT_SLOT_ORDER_AROUND_CONTINUE = [2, 4, 1, 5] as const;
/** The solutions' "ready" wobble (SolutionBlock), played once when items can be collected. */
const READY_RATTLE_MS = 520;
const READY_RATTLE_STAGGER_MS = 80;

const resultBlockStyle: CSSProperties = {
  ...BOTTOM_EDGE_ANCHOR_STYLE,
  width: '96%',
  minHeight: RESULT_SLOT_SIZE,
  display: 'grid',
  gridTemplateRows: 'auto',
  gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
  columnGap: 6,
  alignItems: 'center',
  justifyItems: 'center',
  zIndex: 31,
  overflow: 'visible',
  transition: fadeTransition,
  pointerEvents: 'auto',
};


const continueButtonStyle: CSSProperties = {
  gridColumn: '3',
  gridRow: '1',
  justifySelf: 'center',
  alignSelf: 'center',
  width: 72,
  padding: 0,
  border: 0,
  background: 'transparent',
  cursor: 'pointer',
  pointerEvents: 'auto',
  zIndex: 1,
};

const continueImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: 'auto',
  filter: 'drop-shadow(0 5px 9px rgba(0, 0, 0, 0.45))',
};

const CONTINUE_REVEAL_SPEED = 1.15;

function continueTimingMs(durationMs: number): number {
  return Math.round(durationMs / CONTINUE_REVEAL_SPEED);
}

const LOSS_REVEAL_LEAD_MS = 360;
const LOSS_ROW_REVEAL_AT_PROGRESS = 0.52;

/** When continue may start — same milestone as loss row reveal (~52% through bubble phase). */
function lossRowRevealDelayMs(lossCount: number): number {
  const bubbleDurationMs = Math.max(
    0,
    resultLossSequenceDurationMs(lossCount) - LOSS_ROW_FADE_IN_MS - LOSS_REVEAL_LEAD_MS,
  );

  return Math.max(
    0,
    Math.round(bubbleDurationMs * LOSS_ROW_REVEAL_AT_PROGRESS),
  );
}

const CONTINUE_REVEAL_DELAY_MS = 0;
const CONTINUE_REVEAL_FADE_MS = continueTimingMs(ENCOUNTER_ACTIONS_FADE_DURATION_MS);
const CONTINUE_READY_MS = continueTimingMs(560);
const CONTINUE_REVEAL_TOTAL_MS = CONTINUE_REVEAL_FADE_MS + CONTINUE_READY_MS;
const CONTINUE_ENABLE_RATTLE_MS = continueTimingMs(520);

const continueHiddenStyle: CSSProperties = {
  opacity: 0,
  transform: 'rotate(18deg) scale(0.82)',
  transformOrigin: '50% 50%',
};

const continueSettledStyle: CSSProperties = {
  opacity: 1,
  transform: 'rotate(0deg) scale(1)',
  transformOrigin: '50% 50%',
};

function continueRevealSpinStyle(): CSSProperties {
  return {
    opacity: 0,
    transformOrigin: '50% 50%',
    animation: `morkahja-continue-reveal-spin ${CONTINUE_REVEAL_TOTAL_MS}ms cubic-bezier(0.55, 0, 0.25, 1) forwards`,
  };
}

const continueEnableRattleStyle: CSSProperties = {
  animation: `morkahja-continue-enable-rattle ${CONTINUE_ENABLE_RATTLE_MS}ms ease-out`,
  transformOrigin: '50% 50%',
};

const CONTINUE_BOUNCE_MS = 1000;

const continueAnimatingStyle: CSSProperties = {
  animation: `morkahja-continue-bounce-right ${CONTINUE_BOUNCE_MS}ms ease-in-out`,
};

function waitContinueBounce(): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, CONTINUE_BOUNCE_MS);
  });
}

function rewardDismissLayerStyle(rewardDismissInProgress: boolean): CSSProperties {
  return {
    opacity: rewardDismissInProgress ? 0 : 1,
    transition: `opacity ${CONTINUE_BOUNCE_MS}ms ease-in-out`,
    pointerEvents: rewardDismissInProgress ? 'none' : 'auto',
  };
}



const rewardRowStyle: CSSProperties = {
  gridColumn: '1 / -1',
  gridRow: '1',
  justifySelf: 'center',
  alignSelf: 'center',
  display: 'flex',
  gap: 10,
  alignItems: 'center',
  justifyContent: 'center',
  maxWidth: '58%',
  transform: 'translateY(-48px)',
  zIndex: 11,
  pointerEvents: 'auto',
};

const rewardItemStyle: CSSProperties = {
  display: 'block',
  padding: 0,
  border: 0,
  background: 'transparent',
  cursor: 'help',
};

const solutionIconImageBaseStyle: CSSProperties = {
  borderRadius: '50%',
  objectFit: 'cover',
};

const rewardImageStyle: CSSProperties = {
  ...solutionIconImageBaseStyle,
  width: RESULT_SLOT_SIZE,
  height: RESULT_SLOT_SIZE,
  boxShadow: '0 0 14px rgba(255, 204, 102, 0.38), 0 6px 12px rgba(0, 0, 0, 0.46)',
  animation: 'morkahja-reward-shake 3.2s ease-in-out infinite',
  transformOrigin: '50% 50%',
};



const lossRowRevealTransition = `opacity ${LOSS_ROW_FADE_IN_MS}ms cubic-bezier(0.22, 1, 0.36, 1), transform ${LOSS_ROW_FADE_IN_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;

/** Level-up choice (D-049): the three choices take the bar's middle places. */
const LEVEL_UP_CHOICE_COLUMNS = [2, 3, 4] as const;
const LEVEL_UP_CHOICE_FADE_MS = 420;
const levelUpChoiceTitleStyle: CSSProperties = {
  gridColumn: '1 / -1',
  gridRow: '1',
  justifySelf: 'center',
  transform: 'translateY(-62px)',
  color: '#ffcc66',
  fontFamily: "'Breathe Fire', Georgia, serif",
  fontSize: 20,
  letterSpacing: '0.04em',
  textShadow: '0 2px 6px rgba(0, 0, 0, 0.85)',
  pointerEvents: 'none',
  whiteSpace: 'nowrap',
  transition: `opacity ${LEVEL_UP_CHOICE_FADE_MS}ms ease-out`,
};

/** More than four rewards (some level-ups): the rest float above the bar. */
const rewardOverflowRowStyle: CSSProperties = {
  ...rewardRowStyle,
  transform: 'translateY(-118px)',
};


const lossItemImageStyle: CSSProperties = {
  ...solutionIconImageBaseStyle,
  // A lost item as large as any solution (Babuni, 2026-11-26; it was 52 px, an essence 60).
  width: RESULT_SLOT_SIZE,
  height: RESULT_SLOT_SIZE,
  border: '1px solid rgba(255, 96, 72, 0.9)',
  boxShadow:
    '0 0 14px rgba(255, 56, 40, 0.72), 0 0 26px rgba(180, 18, 8, 0.5), 0 5px 10px rgba(0, 0, 0, 0.46)',
};

const lossEssenceImageStyle: CSSProperties = {
  ...lossItemImageStyle,
};



function lossIconStyle(inventoryType: number): CSSProperties {
  return inventoryType === ESSENCE_INVENTORY_TYPE
    ? lossEssenceImageStyle
    : lossItemImageStyle;
}


const rewardTooltipTitleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '0.82rem',
  lineHeight: 1.2,
  textAlign: 'center',
};

const rewardTooltipMetaStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(255, 220, 150, 0.92)',
  fontSize: '0.74rem',
  lineHeight: 1.2,
  textAlign: 'center',
};

const rewardTooltipTextStyle: CSSProperties = {
  margin: '3px 0 0',
  color: 'rgba(247, 239, 224, 0.9)',
  fontSize: '0.72rem',
  lineHeight: 1.35,
  textAlign: 'left',
};

function solutionsById(): Record<string, SolutionRecord> {
  return gameSolutions() as Record<string, SolutionRecord>;
}

function solutionImagePath(solution: SolutionRecord): string {
  return `${SOLUTION_IMAGE_ROOT}/${solution.mSolutionIconName}.webp`;
}

export type ResultBlockHandle = {
  playDismissAnimations: () => Promise<void>;
};

export const ResultBlock = forwardRef(function ResultBlock(
  {
    continueGlowClass,
    continueWaitingAfterPress = false,
    deferRewardDismiss = false,
    disabled = false,
    encounterDifficulty: _encounterDifficulty,
    avatarLevel = 1,
    encounterId,
    encounterSnapshotId,
    hidden = false,
    inventory,
    localContinuePressed = false,
    onContinue,
    prosperityRewardId,
    readOnlyWitness = false,
    witnessShowContinue = false,
    actorShowContinue = true,
    presenceVisible,
    resolutionAction = null,
    rewardIds = [],
    rewardChargeBonus = null,
    equipmentRegain,
    roll,
    usedSolutionIds = [],
    lostSolutionIds = [],
    onItemCollected,
    levelUpChoiceIds = [],
    onChooseLevelUpReward,
    levelUpPickedFirstId,
  }: {
    continueGlowClass?: string;
    continueWaitingAfterPress?: boolean;
    deferRewardDismiss?: boolean;
    disabled?: boolean;
    encounterDifficulty: number;
    avatarLevel?: number;
    encounterId: number;
    encounterSnapshotId?: string;
    hidden?: boolean;
    inventory?: AvatarInventory;
    localContinuePressed?: boolean;
    onContinue: () => void | Promise<void>;
    prosperityRewardId?: number | null;
    readOnlyWitness?: boolean;
    witnessShowContinue?: boolean;
    /** When false, hides Continue for system-event actors until the server is ready. */
    actorShowContinue?: boolean;
    /** When set, drives fade in/out instead of the internal entrance fade (witness mount). */
    presenceVisible?: boolean;
    resolutionAction?: EncounterAction | null;
    rewardIds?: number[];
    rewardChargeBonus?: { solutionId: number; charges: number } | null;
    /** Equipped items that got charges back, one entry per use (D-056). */
    equipmentRegain?: { solutionId: number; charges: number }[];
    roll: number | null;
    usedSolutionIds?: number[];
    lostSolutionIds?: number[];
    /** A reward or loss the player just collected (so the inventory can show it at once). */
    onItemCollected?: (change: CollectedInventoryChange) => void;
    /** Level-up (D-049): the three rewards to choose from, while no choice is made. */
    levelUpChoiceIds?: number[];
    onChooseLevelUpReward?: (rewardId: number) => Promise<void>;
    /**
     * Level-up picked before the roll (D-049): the pick already stands in the
     * middle of the bar, so it shows there at once; the rolled rewards grow out around it.
     */
    levelUpPickedFirstId?: number;
  },
  ref,
) {
  const [continueSubmitInFlight, setContinueSubmitInFlight] = useState(false);
  const [continuePressAnimating, setContinuePressAnimating] = useState(false);
  const [rewardDismissInProgress, setRewardDismissInProgress] = useState(false);
  // The game's shared tooltip (toward the picture's centre, corner marker, delay, fade).
  const resultTips = useGameTooltip();
  const [rewardsFlyingAway, setRewardsFlyingAway] = useState(false);
  const [lossesFlyingAway, setLossesFlyingAway] = useState(false);
  const [lossesRevealed, setLossesRevealed] = useState(true);
  /** Losses that flew into the row appear in place instead of fading in. */
  const [lossesArrived, setLossesArrived] = useState(false);
  /** Items revealed one by one as their flyer lands on them. */
  const [arrivedLossKeys, setArrivedLossKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [emergedRewardKeys, setEmergedRewardKeys] = useState<ReadonlySet<string>>(() => new Set());
  /** Rewards stay hidden in their slots until they have grown out of the encounter. */
  const [rewardsEmerged, setRewardsEmerged] = useState(false);
  const [collected, setCollected] = useState<ReadonlySet<string>>(() => new Set());
  /** Mirror of `collected` for quick consecutive taps within one render. */
  const collectedRef = useRef<Set<string>>(new Set());
  const [lossesSequenceDone, setLossesSequenceDone] = useState(true);
  const [continueRevealPlaying, setContinueRevealPlaying] = useState(false);
  const [continueInteractive, setContinueInteractive] = useState(false);
  const [continueEnableRattle, setContinueEnableRattle] = useState(false);
  const [continuePressAnimationDone, setContinuePressAnimationDone] = useState(false);
  const [continueFloatingAfterPress, setContinueFloatingAfterPress] = useState(false);
  const blockRef = useRef<HTMLDivElement | null>(null);
  const rewardButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const lossButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const activationRevealDoneRef = useRef(false);
  const postPressContinueRef = useRef(false);
  const outcome = roll === null ? null : interpretRoll(roll);
  const isLevelUp = encounterId === LEVEL_UP_ENCOUNTER_ID;
  const usedSolutions = readOnlyWitness
    ? []
    : usedEncounterSolutions({ inventory, usedSolutionIds });
  const losses = readOnlyWitness || isLevelUp
    ? []
    : lostSolutionIds.length > 0
      ? encounterLossesFromSolutionIds({ inventory, lostSolutionIds, usedSolutionIds })
      : [];
  const rewards = visibleEncounterRewards({
    encounterId,
    prosperityRewardId,
    rewardIds,
    outcome,
    roll,
    avatarLevel,
    getSolutionUses: (rewardId) => solutionsById()[String(rewardId)]?.mSolutionUses,
    rewardChargeBonus,
  }).flatMap(({ solutionId, quantity }) => {
    const solution = solutionsById()[String(solutionId)];

    if (!solution) {
      return [];
    }

    return [{ quantity, solution }];
  }).sort((left, right) => (
    Number(right.solution.mSolutionID === levelUpPickedFirstId)
    - Number(left.solution.mSolutionID === levelUpPickedFirstId)
  ));

  const visible = roll !== null || (readOnlyWitness && (rewards.length > 0 || isLevelUp));

  /**
   * Level-up choice (D-049): after the roll, three rewards wait in the bar and
   * the player picks one; only then do the rolled rewards and the pick grow
   * out of the encounter, and nothing can be collected or continued before.
   */
  const levelUpChoices = isLevelUp && !readOnlyWitness
    ? levelUpChoiceIds.flatMap((solutionId) => {
      const solution = solutionsById()[String(solutionId)];
      return solution
        ? [{
          solution,
          quantity: rewardQuantityForVisibleEntry({
            encounterId,
            avatarLevel,
            outcome,
            solutionUses: solution.mSolutionUses ?? 1,
            skill: true,
          }),
        }]
        : [];
    })
    : [];
  const levelUpChoicePending = levelUpChoices.length > 0;
  const [levelUpChoiceShown, setLevelUpChoiceShown] = useState(false);
  const [levelUpChoiceSending, setLevelUpChoiceSending] = useState<number | null>(null);
  /** Set once a choice was made here, so the rewards then emerge without waiting for the die again. */
  const levelUpChoiceMadeRef = useRef(false);

  /**
   * Babuni's direction: when a result holds rewards or losses for the player,
   * there is no Continue arrow. Each item is tapped to collect it (a reward
   * flies into the inventory, a loss rises away), and collecting the last one
   * continues the round. With nothing to collect, the Continue arrow appears.
   */
  const collectibleKeys = readOnlyWitness || levelUpChoicePending
    ? []
    : [
      ...rewards.map((reward) => `r:${reward.solution.mSolutionID}`),
      ...losses.map((loss) => `l:${loss.solution.mSolutionID}`),
    ];
  const collectMode = collectibleKeys.length > 0;

  const showContinueFloat = continuePressAnimationDone
    && continueFloatingAfterPress
    && !continueRevealPlaying
    && !continueEnableRattle
    && !continuePressAnimating;

  const continueButtonVisible = continueRevealPlaying
    || continueInteractive
    || continueEnableRattle
    || continuePressAnimating
    || showContinueFloat;

  const lossesKey = useMemo(
    () => losses.map((loss) => `${loss.solution.mSolutionID}:${loss.quantity}`).join('|'),
    [losses],
  );

  useEffect(() => {
    setRewardsFlyingAway(false);
    setLossesFlyingAway(false);
    setLossesRevealed(losses.length === 0);
    setLossesArrived(false);
    setArrivedLossKeys(new Set());
    setEmergedRewardKeys(new Set());
    setRewardsEmerged(false);
    collectedRef.current = new Set();
    setCollected(new Set());
    setLossesSequenceDone(roll === null);
    setContinueRevealPlaying(false);
    setContinueInteractive(false);
    setContinueEnableRattle(false);
    setContinuePressAnimationDone(false);
    setContinueFloatingAfterPress(false);
    activationRevealDoneRef.current = false;
    postPressContinueRef.current = false;
    rewardButtonRefs.current.clear();
    lossButtonRefs.current.clear();
  }, [roll, losses.length, encounterSnapshotId]);

  useEffect(() => {
    if (!localContinuePressed || !continueWaitingAfterPress) {
      return;
    }

    postPressContinueRef.current = true;
    setContinuePressAnimationDone(true);
    setContinueFloatingAfterPress(true);
    setContinueInteractive(false);
  }, [continueWaitingAfterPress, localContinuePressed]);

  useEffect(() => {
    if (readOnlyWitness) {
      setLossesSequenceDone(visible);
      return undefined;
    }

    if (roll === null) {
      return undefined;
    }

    if (losses.length === 0) {
      setLossesSequenceDone(false);
      const readyTimer = window.setTimeout(() => {
        setLossesSequenceDone(true);
      }, lossRowRevealDelayMs(0));

      return () => {
        window.clearTimeout(readyTimer);
      };
    }

    let cancelled = false;
    const arrivalKey = `loss-arrive:${encounterSnapshotId ?? `roll-${roll}`}`;
    const ownResult = readOnlyWitness || committedActionFor(encounterSnapshotId) !== null;
    if (!ownResult || animationAlreadyPlayed(arrivalKey)) {
      // Played before for this encounter (the result re-rendered): just show them.
      setLossesArrived(true);
      setLossesRevealed(true);
      setLossesSequenceDone(true);
      return undefined;
    }
    setLossesSequenceDone(false);
    setLossesRevealed(false);

    async function playLossRevealFlights(): Promise<void> {
      // Babuni (2026-11-18): a loss starts only once the die or the used
      // solution has flown into the encounter and is gone, so they never overlap.
      const flightWaitMs = spentFlightDurationMs();
      if (flightWaitMs > 0) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, flightWaitMs);
        });
        if (cancelled) {
          return;
        }
      }
      await waitForNextPaint();

      if (cancelled) {
        return;
      }

      // Each loss appears where it was kept and travels to its place in the
      // loss row: an essence from the slot holding it on the avatar (which
      // empties) or, when it was not in a slot, from the Inventory button; an
      // item or skill from its Inventory or Skillbook button.
      const avatarRect = getAvatarPortraitRect();
      const essenceSlotRect = (loss: (typeof losses)[number]): DOMRect | null => {
        if (readOnlyWitness) {
          return avatarRect;
        }
        const [position] = takeFromEssenceSlots(
          loss.solution.mSolutionID,
          loss.quantity,
          `${arrivalKey}:${loss.solution.mSolutionID}`,
        );
        const slot = position === undefined ? null : essenceSlotElement(position);
        return slot?.getBoundingClientRect()
          ?? getFooterButtonRect(rewardFlyTargetKind(ESSENCE_INVENTORY_TYPE))
          ?? avatarRect;
      };
      const flights: Array<LossArrivalSpec & { key: string }> = losses.flatMap((loss) => {
        const inventoryType = loss.solution.mSolutionInventoryType;
        const sourceRect = inventoryType === ESSENCE_INVENTORY_TYPE
          ? essenceSlotRect(loss)
          : getFooterButtonRect(rewardFlyTargetKind(inventoryType));
        const targetRect = lossButtonRefs.current.get(loss.solution.mSolutionID)?.getBoundingClientRect();
        if (!sourceRect || !targetRect || sourceRect.width <= 0 || targetRect.width <= 0) {
          return [];
        }
        return [{
          key: `l:${loss.solution.mSolutionID}`,
          imageSrc: solutionImagePath(loss.solution),
          // On-screen size of the loss icon (the stage is scaled, flyers are not).
          size: Math.round(Math.min(targetRect.width, targetRect.height)),
          sourceRect,
          targetRect,
        }];
      });

      let rowRevealed = false;
      const markLossRowRevealed = (): void => {
        if (cancelled || rowRevealed) {
          return;
        }

        rowRevealed = true;
        setLossesArrived(flights.length > 0);
        setLossesRevealed(true);
        setLossesSequenceDone(true);
      };

      if (flights.length === 0) {
        // Nothing to fly from (for example a layout without the avatar); fade the row in.
        const rowRevealTimer = window.setTimeout(markLossRowRevealed, lossRowRevealDelayMs(losses.length));
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, lossRowRevealDelayMs(losses.length) + LOSS_ROW_FADE_IN_MS);
        });
        window.clearTimeout(rowRevealTimer);
        markLossRowRevealed();
        return;
      }

      claimAnimationOnce(arrivalKey);
      // The frame timer's phase 2 lasts at least through the losses' arrival
      // and the wait until they can be collected.
      planFramePhase(
        actPhaseKey(encounterSnapshotId),
        middleElement(lossButtonRefs.current.values()),
        LOSS_ARRIVAL_MS + (flights.length - 1) * LOSS_ARRIVAL_STAGGER_MS + CONTINUE_REVEAL_TOTAL_MS,
      );
      const flightKeys = flights.map((flight) => flight.key);
      const arrived = new Set<string>();
      await playLossArrivals(flights, (index) => {
        if (cancelled) {
          return;
        }
        arrived.add(flightKeys[index]!);
        setArrivedLossKeys(new Set(arrived));
        if (arrived.size === flightKeys.length) {
          markLossRowRevealed();
        }
      });
      markLossRowRevealed();
    }

    void playLossRevealFlights();

    return () => {
      cancelled = true;
    };
  }, [roll, lossesKey, losses.length, visible]);

  useEffect(() => {
    const continueGated = readOnlyWitness
      ? !witnessShowContinue
      : !actorShowContinue;

    if (continueGated) {
      setContinueRevealPlaying(false);
      setContinueInteractive(false);
      if (!postPressContinueRef.current) {
        activationRevealDoneRef.current = false;
      }
      return undefined;
    }

    if (postPressContinueRef.current) {
      return undefined;
    }

    if (!visible || !lossesSequenceDone || !rewardsEmerged) {
      setContinueRevealPlaying(false);
      setContinueInteractive(false);
      return undefined;
    }

    if (activationRevealDoneRef.current) {
      setContinueInteractive(true);
      return undefined;
    }

    let cancelled = false;

    async function revealContinue(): Promise<void> {
      if (CONTINUE_REVEAL_DELAY_MS > 0) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, CONTINUE_REVEAL_DELAY_MS);
        });

        if (cancelled || postPressContinueRef.current) {
          return;
        }
      }

      await waitForNextPaint();
      if (cancelled || postPressContinueRef.current) {
        return;
      }

      setContinueRevealPlaying(true);
      // Counts down to the moment the player can act: toward the Continue
      // arrow, or in collect mode toward the rewards and losses, which can be
      // picked up when this reveal ends.
      const waitTarget = blockRef.current?.querySelector('[aria-label="Continue"]')
        ?? middleElement([...rewardButtonRefs.current.values(), ...lossButtonRefs.current.values()]);
      // Now the real end of phase 2 is known.
      planFramePhase(actPhaseKey(encounterSnapshotId), waitTarget, CONTINUE_REVEAL_TOTAL_MS, { exact: true });

      await waitForNextPaint();
      if (cancelled || postPressContinueRef.current) {
        return;
      }

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, CONTINUE_REVEAL_TOTAL_MS);
      });

      if (cancelled || postPressContinueRef.current) {
        return;
      }

      setContinueRevealPlaying(false);
      setContinueEnableRattle(true);
      setContinueInteractive(true);
      // Rewards, losses or Continue can be used: phase 2 is over.
      endFramePhase(actPhaseKey(encounterSnapshotId));
      activationRevealDoneRef.current = true;

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, CONTINUE_ENABLE_RATTLE_MS);
      });

      if (!cancelled && !postPressContinueRef.current) {
        setContinueEnableRattle(false);
      }
    }

    void revealContinue();

    return () => {
      cancelled = true;
    };
  }, [
    actorShowContinue,
    encounterSnapshotId,
    lossesSequenceDone,
    rewardsEmerged,
    visible,
    readOnlyWitness,
    witnessShowContinue,
  ]);

  function buildLossFlights(): LossBubbleTargetSpec[] {
    const flights: LossBubbleTargetSpec[] = [];

    for (const loss of losses) {
      const solutionId = loss.solution.mSolutionID;
      if (collectedRef.current.has(`l:${solutionId}`)) {
        continue;
      }
      const button = lossButtonRefs.current.get(solutionId)
        ?? document.querySelector<HTMLButtonElement>(
          `[data-loss-fly-target="${solutionId}"]`,
        );
      const sourceRect = button?.getBoundingClientRect();

      if (!sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0) {
        continue;
      }

      flights.push({
        id: `loss-dismiss-${solutionId}`,
        imageSrc: solutionImagePath(loss.solution),
        size: Math.round(sourceRect.width),
        sourceRect,
      });
    }

    return flights;
  }

  function buildRewardFlights(): RewardFlightSpec[] {
    const flights: RewardFlightSpec[] = [];

    for (const reward of rewards) {
      const solutionId = reward.solution.mSolutionID;
      if (collectedRef.current.has(`r:${solutionId}`)) {
        continue;
      }
      const button = rewardButtonRefs.current.get(solutionId)
        ?? document.querySelector<HTMLButtonElement>(
          `[data-reward-fly-source="${solutionId}"]`,
        );
      const sourceRect = button?.getBoundingClientRect();

      if (!sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0) {
        continue;
      }

      flights.push({
        id: `reward-fly-${reward.solution.mSolutionID}`,
        imageSrc: solutionImagePath(reward.solution),
        size: Math.round(sourceRect.width),
        sourceRect,
        target: rewardFlyTargetKind(reward.solution.mSolutionInventoryType),
      });
    }

    return flights;
  }

  async function playDismissAnimations(): Promise<void> {
    if (!visible || rewardDismissInProgress) {
      return;
    }

    setRewardDismissInProgress(true);
    hideItemTooltip();

    try {
      const rewardFlights = buildRewardFlights();
      const lossFlights = buildLossFlights();

      if (rewardFlights.length > 0) {
        setRewardsFlyingAway(true);
      }

      if (lossFlights.length > 0) {
        setLossesFlyingAway(true);
      }

      const dismissAnimations: Promise<void>[] = [];

      if (lossFlights.length > 0) {
        dismissAnimations.push(playLossBubblesFromTargets(lossFlights));
      }

      if (rewardFlights.length > 0) {
        dismissAnimations.push(playRewardFlights(rewardFlights));
      }

      if (dismissAnimations.length > 0) {
        await Promise.all(dismissAnimations);
      } else if (!collectMode) {
        // Collected items already flew away when tapped; only the arrow bounces.
        await waitContinueBounce();
      }
    } finally {
      setRewardDismissInProgress(false);
    }
  }

  useImperativeHandle(ref, () => ({
    playDismissAnimations: readOnlyWitness
      ? async () => undefined
      : playDismissAnimations,
  }));

  async function handleContinueClick(): Promise<void> {
    if (resultTips.consumeLongPressActivation()) {
      return;
    }
    if (
      disabled
      || hidden
      || !visible
      || continueSubmitInFlight
      || !continueInteractive
      || (deferRewardDismiss && localContinuePressed)
    ) {
      return;
    }

    playSfx(CONTINUE_SOUND);
    hideItemTooltip();

    postPressContinueRef.current = true;
    activationRevealDoneRef.current = true;
    setContinueRevealPlaying(false);
    setContinueEnableRattle(false);
    setContinueInteractive(false);
    setContinuePressAnimationDone(true);
    setContinueFloatingAfterPress(true);
    setContinueSubmitInFlight(true);
    setContinuePressAnimating(true);
    const pressAnimTimer = window.setTimeout(() => {
      setContinuePressAnimating(false);
    }, CONTINUE_BOUNCE_MS);

    try {
      await waitContinueBounce();
      await Promise.resolve(onContinue());
    } catch {
      postPressContinueRef.current = false;
      activationRevealDoneRef.current = false;
      setContinueFloatingAfterPress(false);
      setContinuePressAnimationDone(false);
      setContinueInteractive(true);
    } finally {
      window.clearTimeout(pressAnimTimer);
      setContinuePressAnimating(false);
      setContinueSubmitInFlight(false);
    }
  }

  const canCollect = collectMode
    && continueInteractive
    && !disabled
    && !hidden
    && !continueSubmitInFlight
    && actorShowContinue
    && !(deferRewardDismiss && localContinuePressed);

  const [readyRattle, setReadyRattle] = useState(false);
  useEffect(() => {
    if (!canCollect) {
      setReadyRattle(false);
      return undefined;
    }
    setReadyRattle(true);
    const timer = window.setTimeout(() => {
      setReadyRattle(false);
    }, READY_RATTLE_MS + RESULT_SLOT_ORDER.length * READY_RATTLE_STAGGER_MS + 60);
    return () => {
      window.clearTimeout(timer);
    };
  }, [canCollect]);

  function readyRattleStyle(index: number): CSSProperties {
    return readyRattle
      ? {
        animation: `morkahja-result-ready-rattle ${READY_RATTLE_MS}ms ease-out ${index * READY_RATTLE_STAGGER_MS}ms`,
        transformOrigin: '50% 50%',
      }
      : {};
  }

  function collectStyle(key: string): CSSProperties {
    if (collected.has(key)) {
      return { opacity: 0, pointerEvents: 'none' };
    }
    return canCollect ? { cursor: 'pointer' } : {};
  }

  async function proceedAfterCollecting(): Promise<void> {
    postPressContinueRef.current = true;
    activationRevealDoneRef.current = true;
    setContinueInteractive(false);
    setContinueSubmitInFlight(true);
    try {
      await Promise.resolve(onContinue());
    } catch {
      // Continuing failed: bring the items back so the player can try again.
      postPressContinueRef.current = false;
      activationRevealDoneRef.current = false;
      collectedRef.current = new Set();
      setCollected(new Set());
      setContinueInteractive(true);
    } finally {
      setContinueSubmitInFlight(false);
    }
  }

  async function collectItem(key: string): Promise<void> {
    if (resultTips.consumeLongPressActivation()) {
      return;
    }
    if (!canCollect || collectedRef.current.has(key)) {
      return;
    }
    hideItemTooltip();

    // Measure before hiding the item: its flight starts from its place.
    const isReward = key.startsWith('r:');
    const solutionId = Number(key.slice(2));
    const flightId = isReward
      ? `reward-fly-${solutionId}`
      : `loss-dismiss-${solutionId}`;
    let rewardFlights = isReward ? buildRewardFlights().filter((flight) => flight.id === flightId) : [];
    // An essence goes into a free slot on the avatar; with all five filled, to the inventory.
    const essenceReward = isReward
      ? rewards.find((reward) => reward.solution.mSolutionID === solutionId
        && reward.solution.mSolutionInventoryType === ESSENCE_INVENTORY_TYPE
        && reward.solution.mSolutionType === ESSENCE_SOLUTION_TYPE)
      : undefined;
    const essenceSlotsReserved: number[] = [];
    if (essenceReward && !readOnlyWitness) {
      let firstSlot: number | null = null;
      for (let index = 0; index < essenceReward.quantity; index += 1) {
        const position = reserveEssenceSlot(solutionId);
        if (position === null) {
          break;
        }
        firstSlot ??= position;
        essenceSlotsReserved.push(position);
      }
      if (firstSlot !== null) {
        const slot = essenceSlotElement(firstSlot);
        rewardFlights = rewardFlights.map((flight) => ({ ...flight, targetElement: slot }));
      }
    }
    const lossFlights = isReward ? [] : buildLossFlights().filter((flight) => flight.id === flightId);

    collectedRef.current = new Set(collectedRef.current).add(key);
    setCollected(collectedRef.current);
    // Show it in the inventory now; the server commits it when the round continues.
    const collectedChange = isReward
      ? rewards.find((reward) => reward.solution.mSolutionID === solutionId)
      : losses.find((loss) => loss.solution.mSolutionID === solutionId);
    if (collectedChange) {
      onItemCollected?.({
        solutionId,
        quantity: collectedChange.quantity,
        kind: isReward ? 'reward' : 'loss',
      });
    }
    const isLast = collectibleKeys.every((candidate) => collectedRef.current.has(candidate));
    if (isReward) {
      const inventoryType = rewards.find((reward) => reward.solution.mSolutionID === solutionId)
        ?.solution.mSolutionInventoryType ?? 0;
      playRewardPickupSound(inventoryType, solutionId);
    } else {
      const loss = losses.find((entry) => entry.solution.mSolutionID === solutionId);
      if (!playLossSound(loss?.solution.mSolutionInventoryType ?? 0, loss?.solution.mSolutionType ?? 0)) {
        playSfx(isLast ? CONTINUE_SOUND : DEFAULT_BUTTON_SOUND);
      }
    }

    const flight = isReward
      ? playRewardFlights(rewardFlights, { keepOtherFlyers: true }).then(() => {
        essenceSlotsReserved.forEach(landEssenceInSlot);
      })
      : playLossBubblesFromTargets(lossFlights, { keepOtherFlyers: true });
    if (!isLast) {
      void flight;
      return;
    }

    // Let the last item get on its way before the round moves on.
    await Promise.race([flight, new Promise<void>((resolve) => { window.setTimeout(resolve, 900); })]);
    await proceedAfterCollecting();
  }

  /**
   * Hands out the uses that got a charge back, one per entry: an equipped item
   * used twice in a set curves home only for the use that earned it.
   */
  function regainTaker(): (solutionId: number) => boolean {
    const left = new Map<number, number>();
    for (const entry of equipmentRegain ?? []) {
      if (entry.charges > 0) {
        left.set(entry.solutionId, (left.get(entry.solutionId) ?? 0) + 1);
      }
    }
    return (solutionId) => {
      const count = left.get(solutionId) ?? 0;
      if (count <= 0) {
        return false;
      }
      left.set(solutionId, count - 1);
      return true;
    };
  }

  /** Rise and hover with the roll, then fly into the encounter while the number flies into the avatar. */
  async function flyAfterHover(
    rect: DOMRect,
    imageSrc: string,
    rollText: string,
    round: boolean,
    returnToInventory = false,
  ): Promise<void> {
    const holder = await riseAndHover(rect, imageSrc, rollText, round);
    const hoverRect = holder.getBoundingClientRect();
    const numbers = hoverRollNumbers([holder]);
    void flyRollNumbersToAvatar(numbers).finally(() => releaseAvatarRoll(encounterSnapshotId));
    await playUsedSolutionsIntoEncounter([{
      imageSrc,
      size: Math.round(Math.min(hoverRect.width, hoverRect.height)),
      sourceRect: hoverRect,
      onTakeOff: () => holder.remove(),
      returnToInventory,
    }]).finally(() => holder.remove());
  }

  /**
   * How long the die or the used solution takes to fly into the encounter and
   * vanish after the result appears (0 when nothing flies), as in the rewards' emergence.
   */
  function spentFlightDurationMs(): number {
    if (readOnlyWitness || !resolutionAction) {
      return 0;
    }
    const singleDieFlew = resolutionAction === 'dice'
      && !committedSolutionSetFor(encounterSnapshotId)
      && committedActionFor(encounterSnapshotId) === 'dice';
    const spentFlew = (resolutionAction !== 'dice' && usedSolutions.length > 0)
      || committedSolutionSetFor(encounterSnapshotId)?.diceFill === true
      || singleDieFlew;
    if (!spentFlew) {
      return 0;
    }
    // A set flies one icon after another; wait for the last one too.
    const set = committedSolutionSetFor(encounterSnapshotId);
    const flyingIcons = set ? set.picks.length + (set.diceFill ? 1 : 0) : 1;
    // A single die or solution first rises and hovers with its roll.
    const hovers = !set && (singleDieFlew || (resolutionAction !== 'dice' && usedSolutions.length > 0));
    return setRollsPauseMs(encounterSnapshotId)
      + (hovers ? SINGLE_HOVER_RISE_MS + SINGLE_HOVER_READ_MS : 0)
      + USED_SOLUTION_FLIGHT_MS
      + Math.max(0, flyingIcons - 1) * USED_SOLUTION_STAGGER_MS;
  }

  function itemTooltipContent(
    change: EncounterInventoryChange | VisibleReward,
    sign: '+' | '-' | 'used',
    options: { showType?: boolean } = {},
  ): GameTooltipContent {
    const quantityLabel = sign === 'used'
      ? `Used (−${change.quantity})`
      : `${sign}${change.quantity}`;
    const description = change.solution.mSolutionText?.trim();
    return {
      key: `${sign}${change.solution.mSolutionID}`,
      shellStyle: { width: 200, maxWidth: 200 },
      body: (
        <>
          <p style={rewardTooltipTitleStyle}>{change.solution.mSolutionName}</p>
          <TooltipDivider />
          <p style={rewardTooltipMetaStyle}>{quantityLabel}</p>
          {options.showType && change.solution.mSolutionType !== undefined ? (
            <p style={rewardTooltipMetaStyle}>Type: {solutionTypeLabel(change.solution.mSolutionType)}</p>
          ) : null}
          {description ? <p style={rewardTooltipTextStyle}>{description}</p> : null}
        </>
      ),
    };
  }

  const continueTooltip = (): GameTooltipContent => ({
    key: 'continue',
    shellStyle: { width: 'max-content', maxWidth: 200 },
    body: <GameTooltipCard title="Continue" lines={['Continue to the next encounter']} />,
  });

  function hideItemTooltip(): void {
    resultTips.hide();
  }


  function renderSolutionIcon(
    change: EncounterInventoryChange | VisibleReward,
    sign: '+' | '-' | 'used',
    imageStyle: CSSProperties,
    buttonStyle: CSSProperties = rewardItemStyle,
  ) {
    const trackRewardRef = sign === '+';

    return (
      <button
        aria-label={`${change.solution.mSolutionName}, ${sign === 'used' ? 'used' : `quantity ${change.quantity}`}`}
        className={trackRewardRef ? 'morkahja-footer-button' : undefined}
        data-reward-fly-source={trackRewardRef ? change.solution.mSolutionID : undefined}
        key={`${sign}-${change.solution.mSolutionID}`}
        ref={(element) => {
          if (!trackRewardRef) {
            return;
          }

          if (element) {
            rewardButtonRefs.current.set(change.solution.mSolutionID, element);
            return;
          }

          rewardButtonRefs.current.delete(change.solution.mSolutionID);
        }}
        {...resultTips.bindTooltip(() => itemTooltipContent(change, sign))}
        onContextMenu={preventImageContextMenu}
        onClick={trackRewardRef ? () => { void collectItem(`r:${change.solution.mSolutionID}`); } : undefined}
        style={trackRewardRef ? { ...buttonStyle, ...collectStyle(`r:${change.solution.mSolutionID}`) } : buttonStyle}
        type="button"
      >
        <span
          className={trackRewardRef ? 'morkahja-footer-button-visual' : undefined}
          style={trackRewardRef ? { display: 'block' } : undefined}
        >
          <SolutionImage
            alt=""
            aria-hidden="true"
            {...protectedImageProps}
            src={solutionImagePath(change.solution)}
            style={imageStyle}
          />
        </span>
      </button>
    );
  }

  function renderLossIcon(loss: EncounterInventoryChange, placement: CSSProperties = {}) {
    const lossKey = `l:${loss.solution.mSolutionID}`;
    const landedHere = arrivedLossKeys.has(lossKey);
    const lossVisible = (lossesRevealed || landedHere) && !lossesFlyingAway;
    const imageStyle = {
      ...lossIconStyle(loss.solution.mSolutionInventoryType),
      opacity: lossVisible ? 1 : 0,
      // Hidden icons keep their final place: arriving losses fly to exactly this spot.
      transform: 'translateY(0) scale(1)',
      transition: lossesFlyingAway
        ? 'opacity 0ms, transform 0ms'
        : landedHere || lossesArrived
          // Fades in under its landed flyer, which then fades out over it.
          ? `opacity ${landingRevealMs(LOSS_ARRIVAL_MS)}ms ease-out`
          : lossesRevealed
            ? lossRowRevealTransition
            : 'none',
    };

    return (
      <button
        aria-label={`${loss.solution.mSolutionName}, quantity ${loss.quantity}`}
        data-loss-fly-target={loss.solution.mSolutionID}
        key={`loss-${loss.solution.mSolutionID}`}
        ref={(element) => {
          if (element) {
            lossButtonRefs.current.set(loss.solution.mSolutionID, element);
            return;
          }

          lossButtonRefs.current.delete(loss.solution.mSolutionID);
        }}
        {...resultTips.bindTooltip(() => itemTooltipContent(loss, '-'))}
        onContextMenu={preventImageContextMenu}
        onClick={() => { void collectItem(`l:${loss.solution.mSolutionID}`); }}
        style={{
          ...rewardItemStyle,
          ...placement,
          pointerEvents: lossVisible ? 'auto' : 'none',
          ...(lossVisible ? collectStyle(`l:${loss.solution.mSolutionID}`) : {}),
        }}
        type="button"
      >
        <SolutionImage
          alt=""
          aria-hidden="true"
          {...protectedImageProps}
          src={solutionImagePath(loss.solution)}
          style={imageStyle}
        />
      </button>
    );
  }

  const resultInteractive = visible && !hidden;
  const [resultFadedIn, setResultFadedIn] = useState(false);

  // A panel over the result does not stop its sequence (Babuni, 2026-11-27):
  // it only hides the result and its flights until the panel closes.
  useEffect(() => {
    if (!visible || !hidden) {
      return undefined;
    }
    setResultBehindPanel(true);
    return () => {
      setResultBehindPanel(false);
    };
  }, [hidden, visible]);

  useEffect(() => {
    if (!visible) {
      setResultFadedIn(false);
      return undefined;
    }

    if (presenceVisible !== undefined) {
      setResultFadedIn(true);
      return undefined;
    }

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setResultFadedIn(true);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [presenceVisible, visible]);

  // `resultStarted` drives the sequence (flights, rewards emerging, level-up
  // choices) and runs behind an open panel too; `resultShown` is what is seen
  // and can be touched.
  const resultStarted = visible && (
    presenceVisible !== undefined ? presenceVisible : resultFadedIn
  );
  const resultShown = resultStarted && !hidden;

  // As the result appears, the solution the player used travels from its slot
  // into the middle of the encounter picture and shrinks to nothing: it was
  // spent on this encounter.
  useEffect(() => {
    if (
      !resultStarted
      || readOnlyWitness
      || roll === null
      || !resolutionAction
    ) {
      return;
    }

    const solutionFlight = resolutionAction !== 'dice' && usedSolutions.length > 0;
    // A solution set: every chosen solution, and every die that filled a gap,
    // flies from where it hovers. The hovering icon hides as its flyer takes over.
    const hovering = committedSolutionSetFor(encounterSnapshotId)
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-solution-hover], [data-dice-hover]'))
      : [];
    const diceFlight = hovering.some((element) => element.hasAttribute('data-dice-hover'));
    if (hovering.length > 0 && (solutionFlight || diceFlight)) {
      const claimed = solutionFlight
        ? takeCommittedSolutionSpend(encounterSnapshotId, resolutionAction)
        : takeCommittedDiceFlight(encounterSnapshotId);
      if (!claimed) {
        return;
      }
      const takeRegain = regainTaker();
      const flights = hovering.flatMap((element): UsedSolutionFlightSpec[] => {
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) {
          return [];
        }
        const hide = (): void => {
          element.style.visibility = 'hidden';
          markHoverSetSpent();
        };
        if (element.hasAttribute('data-dice-hover')) {
          const imageSrc = element.querySelector('img')?.getAttribute('src');
          return imageSrc ? [{
            imageSrc,
            size: Math.round(Math.min(rect.width, rect.height)),
            sourceRect: rect,
            onTakeOff: hide,
          }] : [];
        }
        const ids = (element.dataset.solutionIds ?? '')
          .split(',')
          .map(Number)
          .filter((id) => id > 0);
        return ids.map((solutionId, index) => {
          const solution = solutionsById()[String(solutionId)] as SolutionRecord | undefined;
          return solution ? {
            imageSrc: solutionImagePath(solution),
            size: Math.round(Math.min(rect.width, rect.height)),
            sourceRect: rect,
            onTakeOff: index === 0 ? hide : undefined,
            returnToInventory: takeRegain(solutionId),
          } : null;
        }).filter((flight): flight is NonNullable<typeof flight> => flight !== null);
      });
      if (flights.length > 0) {
        // The rolls are already on the hovering icons. Not cancelled on a
        // re-render: the flight is taken once per encounter. As the set flies
        // into the encounter its numbers fly into the avatar, and the total
        // grows there after them (Babuni, 2026-11-18).
        const numbers = hoverRollNumbers(hovering);
        window.setTimeout(() => {
          void playUsedSolutionsIntoEncounter(flights);
          void flyRollNumbersToAvatar(numbers).finally(() => releaseAvatarRoll(encounterSnapshotId));
        }, setRollsPauseMs(encounterSnapshotId));
        return;
      }
    }

    // A single roll of the dice (Babuni, 2026-11-17): the die shows its number
    // for a moment where it was rolled, then flies into the encounter like a
    // solution. The dice button fades with the other choices meanwhile.
    if (resolutionAction === 'dice' && !committedSolutionSetFor(encounterSnapshotId)) {
      if (!takeCommittedSingleDiceFlight(encounterSnapshotId)) {
        return;
      }
      const diceButton = document.querySelector<HTMLElement>('[aria-label="Roll dice"]');
      const visual = diceButton?.querySelector<HTMLElement>('.morkahja-footer-button-visual') ?? diceButton;
      const rect = visual?.getBoundingClientRect();
      const imageSrc = visual?.querySelector('img')?.getAttribute('src');
      if (!rect || rect.width <= 0 || rect.height <= 0 || !imageSrc) {
        return;
      }
      // Babuni (2026-11-18): the die rises and hovers with its roll like the
      // last pick of a set, then flies in while its number flies into the avatar.
      void flyAfterHover(rect, imageSrc, String(displayRollAsD20(roll)), false);
      return;
    }

    if (!solutionFlight) {
      return;
    }

    // Once per encounter: continuing (collecting) re-renders the result with the
    // server's final values, which must not replay the spending animation.
    // Only for a solution the player really committed in this encounter, once.
    if (!takeCommittedSolutionSpend(encounterSnapshotId, resolutionAction)) {
      return;
    }

    const slotElement = document.querySelector(`[data-solution-slot="${resolutionAction}"]`);
    const sourceRect = slotElement?.getBoundingClientRect();
    const first = usedSolutions[0];
    if (!sourceRect || sourceRect.width <= 0 || sourceRect.height <= 0 || !first) {
      releaseAvatarRoll(encounterSnapshotId);
      return;
    }

    // Only one icon at a time: the slot's own icon hides while its copy rises,
    // hovers and flies (the solution bar is hidden by then).
    const slotVisual = slotElement instanceof HTMLElement ? slotElement : null;
    if (slotVisual) {
      slotVisual.style.visibility = 'hidden';
    }
    const returnsHome = regainTaker()(first.solution.mSolutionID);
    void flyAfterHover(
      sourceRect,
      solutionImagePath(first.solution),
      String(displayRollAsD20(roll)),
      true,
      returnsHome,
    )
      .finally(() => {
        if (slotVisual) {
          slotVisual.style.visibility = '';
        }
      });
  }, [encounterSnapshotId, equipmentRegain, readOnlyWitness, resolutionAction, resultStarted, roll, usedSolutions]);

  // Rewards grow out of the middle of the encounter into their slots, the
  // reverse of the used solution; after a used solution, just as it vanishes.
  useEffect(() => {
    if (!resultStarted || rewardsEmerged || levelUpChoicePending) {
      return undefined;
    }

    // A result the player did not just commit (for example the previous one,
    // still shown for a moment as a new encounter starts) shows without flying.
    const ownResult = readOnlyWitness || committedActionFor(encounterSnapshotId) !== null;
    if (!ownResult || !claimAnimationOnce(`emerge:${encounterSnapshotId ?? `roll-${roll ?? 'witness'}`}`)) {
      // Already played for this encounter (or interrupted): never leave rewards hidden.
      setRewardsEmerged(true);
      return undefined;
    }

    let cancelled = false;
    // After a level-up choice the die flew long ago: no wait then.
    const flightWaitMs = levelUpChoiceMadeRef.current ? 0 : spentFlightDurationMs();

    async function emerge(): Promise<void> {
      // The frame's bottom line counts down toward the rewards, through the
      // used solution's flight and the rewards' arrival.
      const startRewardTimer = (durationMs: number): void => {
        // Phase 2 lasts at least through this and the wait until collecting.
        planFramePhase(
          actPhaseKey(encounterSnapshotId),
          middleElement(rewardButtonRefs.current.values()),
          durationMs + CONTINUE_REVEAL_TOTAL_MS,
        );
      };
      if (flightWaitMs > 0) {
        // Babuni (2026-11-18): rewards grow out only once the die or the used
        // solution is completely gone, so the two never cross.
        startRewardTimer(flightWaitMs + REWARD_EMERGE_MS);
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, flightWaitMs);
        });
      }
      await waitForNextPaint();
      if (cancelled) {
        return;
      }

      const flights = [...rewardButtonRefs.current.entries()].flatMap(([solutionId, button]) => {
        if (solutionId === levelUpPickedFirstId) {
          return [];
        }
        const imageSrc = button.querySelector('img')?.src;
        const targetRect = button.getBoundingClientRect();
        if (!imageSrc || targetRect.width <= 0) {
          return [];
        }
        return [{
          key: `r:${solutionId}`,
          imageSrc,
          size: Math.round(Math.min(targetRect.width, targetRect.height)),
          targetRect,
        }];
      });

      if (flights.length > 0) {
        startRewardTimer(REWARD_EMERGE_MS + (flights.length - 1) * REWARD_EMERGE_STAGGER_MS);
      }

      // Each reward fades in under its own flyer as it lands.
      const landed = new Set<string>();
      await playRewardEmergence(flights, (index) => {
        if (cancelled) {
          return;
        }
        landed.add(flights[index]!.key);
        setEmergedRewardKeys(new Set(landed));
      });
      if (!cancelled) {
        setRewardsEmerged(true);
      }
    }

    void emerge();
    return () => {
      cancelled = true;
    };
  }, [encounterSnapshotId, levelUpChoicePending, readOnlyWitness, resolutionAction, resultStarted, roll, rewardsEmerged, usedSolutions.length]);

  // The choices appear once the die has flown into the encounter.
  useEffect(() => {
    if (!levelUpChoicePending || !resultStarted) {
      setLevelUpChoiceShown(false);
      return undefined;
    }
    const dieFlying = resolutionAction === 'dice' && committedActionFor(encounterSnapshotId) === 'dice';
    const delayMs = dieFlying ? SINGLE_DIE_FACE_MS + USED_SOLUTION_FLIGHT_MS : 0;
    const timer = window.setTimeout(() => setLevelUpChoiceShown(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [encounterSnapshotId, levelUpChoicePending, resolutionAction, resultStarted]);

  async function chooseLevelUpReward(rewardId: number): Promise<void> {
    if (resultTips.consumeLongPressActivation()) {
      return;
    }
    if (!onChooseLevelUpReward || levelUpChoiceSending !== null) {
      return;
    }
    hideItemTooltip();
    playSfx(DEFAULT_BUTTON_SOUND);
    setLevelUpChoiceSending(rewardId);
    try {
      levelUpChoiceMadeRef.current = true;
      await onChooseLevelUpReward(rewardId);
    } catch {
      levelUpChoiceMadeRef.current = false;
    } finally {
      setLevelUpChoiceSending(null);
    }
  }

  function renderLevelUpChoices(): ReactNode {
    return (
      <>
        <div aria-live="polite" style={{ ...levelUpChoiceTitleStyle, opacity: levelUpChoiceShown ? 1 : 0 }}>
          Make your choice
        </div>
        {levelUpChoices.map((choice, index) => {
          const id = choice.solution.mSolutionID;
          const fading = levelUpChoiceSending !== null && levelUpChoiceSending !== id;
          return (
            <button
              aria-label={`Choose ${choice.solution.mSolutionName}, quantity ${choice.quantity}`}
              className="morkahja-footer-button"
              data-level-up-choice={id}
              disabled={!levelUpChoiceShown || levelUpChoiceSending !== null}
              key={`choice-${id}`}
              {...resultTips.bindTooltip(() => itemTooltipContent(choice, '+', { showType: true }))}
              onClick={() => { void chooseLevelUpReward(id); }}
              onContextMenu={preventImageContextMenu}
              style={{
                ...rewardItemStyle,
                cursor: levelUpChoiceShown && levelUpChoiceSending === null ? 'pointer' : 'default',
                gridColumn: String(LEVEL_UP_CHOICE_COLUMNS[index] ?? index + 2),
                gridRow: '1',
                zIndex: 11,
                opacity: levelUpChoiceShown && !fading ? 1 : 0,
                transform: levelUpChoiceSending === id ? 'scale(1.12)' : 'scale(1)',
                transition: `opacity ${LEVEL_UP_CHOICE_FADE_MS}ms ease-out ${levelUpChoiceShown ? index * 120 : 0}ms, transform 240ms ease-out`,
                pointerEvents: levelUpChoiceShown && levelUpChoiceSending === null ? 'auto' : 'none',
              }}
              type="button"
            >
              {/* The game's usual hover: lift, brighten and glow (index.css). */}
              <span className="morkahja-footer-button-visual" style={{ display: 'block' }}>
                <SolutionImage
                  alt=""
                  aria-hidden="true"
                  {...protectedImageProps}
                  src={solutionImagePath(choice.solution)}
                  style={rewardImageStyle}
                />
              </span>
            </button>
          );
        })}
      </>
    );
  }

  return (
    <div
      aria-hidden={roll === null}
      inert={resultShown ? undefined : true}
      ref={blockRef}
      {...{ [PROTECTED_SURFACE_ATTR]: '' }}
      style={{
        ...resultBlockStyle,
        opacity: resultShown ? 1 : 0,
        pointerEvents: resultShown ? 'auto' : 'none',
      }}
    >
      <style>
        {`@keyframes morkahja-continue-bounce-right { 0% { transform: translateX(0) scale(1); filter: brightness(1); } 14% { transform: translateX(10px) scale(1.035); filter: brightness(1.12); } 28% { transform: translateX(2px) scale(0.995); } 42% { transform: translateX(13px) scale(1.04); filter: brightness(1.18); } 58% { transform: translateX(3px) scale(0.998); } 74% { transform: translateX(16px) scale(1.045); filter: brightness(1.24); } 88% { transform: translateX(6px) scale(1.01); } 100% { transform: translateX(0) scale(1); filter: brightness(1); } }
@keyframes morkahja-reward-shake {
  0%, 100% { transform: rotate(0deg); }
  20% { transform: rotate(-1.4deg); }
  40% { transform: rotate(1.2deg); }
  60% { transform: rotate(-0.9deg); }
  80% { transform: rotate(0.8deg); }
}
@keyframes morkahja-result-ready-rattle { 0%, 100% { transform: rotate(0deg) scale(1); } 18% { transform: rotate(-3.5deg) scale(1.04); } 36% { transform: rotate(3.5deg) scale(1.03); } 54% { transform: rotate(-2.5deg) scale(1.05); } 72% { transform: rotate(2deg) scale(1.02); } 86% { transform: rotate(-1deg) scale(1.03); } }
@keyframes morkahja-continue-reveal-spin {
  0% {
    opacity: 0;
    transform: rotate(18deg) scale(0.82);
  }
  55% {
    opacity: 0.42;
    transform: rotate(8deg) scale(0.94);
  }
  82% {
    opacity: 0.88;
    transform: rotate(2deg) scale(0.99);
  }
  100% {
    opacity: 1;
    transform: rotate(0deg) scale(1);
  }
}
@keyframes morkahja-continue-enable-rattle {
  0%, 100% { transform: rotate(0deg) scale(1); }
  20% { transform: rotate(-2deg) scale(1.03); }
  40% { transform: rotate(2deg) scale(1.02); }
  60% { transform: rotate(-1.4deg) scale(1.035); }
  80% { transform: rotate(1deg) scale(1.015); }
}
@keyframes morkahja-lore-gem-fade-in {
  0% { opacity: 0; transform: scale(0.88); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes morkahja-lore-gem-collect {
  0% { opacity: 1; transform: translateX(0) rotate(0deg) scale(1); }
  12% { transform: translateX(-4px) rotate(-9deg) scale(1.06); }
  24% { transform: translateX(4px) rotate(9deg) scale(1.05); }
  36% { transform: translateX(-3px) rotate(-7deg) scale(1.03); }
  48% { transform: translateX(3px) rotate(7deg) scale(1.02); }
  62% { opacity: 0.75; transform: translateX(-2px) rotate(-4deg) scale(0.96); }
  100% { opacity: 0; transform: translateY(12px) rotate(0deg) scale(0.55); }
}
@keyframes morkahja-lore-gem-popup {
  0% { opacity: 0; transform: translate(-50%, -2px) scale(0.9); }
  18% { opacity: 1; transform: translate(-50%, -12px) scale(1.1); }
  100% { opacity: 0; transform: translate(-50%, -28px) scale(1); }
}`}
      </style>
      {levelUpChoicePending ? renderLevelUpChoices() : null}
      {(!readOnlyWitness || visible) && !collectMode && !levelUpChoicePending ? (
        <button
          aria-disabled={!continueInteractive}
          aria-label="Continue"
          className="morkahja-footer-button"
          disabled={
            disabled
            || continueSubmitInFlight
            || !continueInteractive
            || (readOnlyWitness && !witnessShowContinue)
            || (!readOnlyWitness && !actorShowContinue)
            || (deferRewardDismiss && localContinuePressed)
          }
          onClick={() => {
            void handleContinueClick();
          }}
          {...resultTips.bindTooltip(continueTooltip)}
          onContextMenu={preventImageContextMenu}
          style={{
            ...continueButtonStyle,
            cursor:
              disabled
              || continueSubmitInFlight
              || !continueInteractive
              || (readOnlyWitness && !witnessShowContinue)
              || (!readOnlyWitness && !actorShowContinue)
              || (deferRewardDismiss && localContinuePressed)
                ? 'default'
                : 'pointer',
            pointerEvents:
              resultInteractive
              && continueInteractive
              && !continueSubmitInFlight
              && !(readOnlyWitness && !witnessShowContinue)
              && !(!readOnlyWitness && !actorShowContinue)
                ? 'auto'
                : 'none',
          }}
          type="button"
        >
          <span
            className="morkahja-footer-button-visual"
            key={`continue-${roll}`}
            style={{
              ...(continueRevealPlaying
                ? continueRevealSpinStyle()
                : continueButtonVisible
                  ? continueSettledStyle
                  : continueHiddenStyle),
              ...(continuePressAnimating && !showContinueFloat ? continueAnimatingStyle : {}),
              ...(showContinueFloat ? { animation: undefined } : {}),
            }}
          >
            <span
              className={[
                showContinueFloat ? 'morkahja-continue-float' : undefined,
                continueGlowClass,
              ].filter(Boolean).join(' ') || undefined}
              style={{
                display: 'block',
                ...(continueEnableRattle && !showContinueFloat
                  ? continueEnableRattleStyle
                  : {}),
              }}
            >
              <img
                alt=""
                aria-hidden="true"
                {...protectedImageProps}
                src={CONTINUE_BUTTON}
                style={continueImageStyle}
              />
            </span>
          </span>
        </button>
      ) : null}
      {(() => {
        // One row in the solution bar's places: rewards, then losses
        // (the lore gem waits on the avatar instead, LoreGemAvatarBadge), filled middle first; anything beyond five floats above.
        const showRewards = !rewardsFlyingAway && !rewardDismissInProgress;
        const showLosses = losses.length > 0 && !lossesFlyingAway;
        const rewardShown = (key: string): CSSProperties => {
          const arrived = rewardsEmerged || emergedRewardKeys.has(key) || key === `r:${levelUpPickedFirstId}`;
          return {
            opacity: arrived ? 1 : 0,
            // Fades in under its landed flyer, which then fades out over it.
            transition: `opacity ${landingRevealMs(REWARD_EMERGE_MS)}ms ease-out`,
            // Babuni (2026-11-21): no tooltip and no tap before the reward has
            // arrived in its place, so a mouse resting where the die was rolled
            // does not open it while the roll hovers and the reward flies in.
            ...(arrived ? {} : { pointerEvents: 'none' as const }),
          };
        };
        const entries: Array<(placement: CSSProperties) => ReactNode> = [
          ...(showRewards
            ? rewards.map((reward) => (placement: CSSProperties) => renderSolutionIcon(
              reward,
              '+',
              rewardImageStyle,
              { ...rewardItemStyle, ...placement, ...rewardShown(`r:${reward.solution.mSolutionID}`) },
            ))
            : []),
          ...(showLosses
            ? losses.map((loss) => (placement: CSSProperties) => renderLossIcon(loss, {
              ...placement,
              ...rewardDismissLayerStyle(rewardDismissInProgress),
            }))
            : []),
        ];
        const order: readonly number[] = collectMode ? RESULT_SLOT_ORDER : RESULT_SLOT_ORDER_AROUND_CONTINUE;
        const slotted = entries.slice(0, order.length);
        const overflow = entries.slice(order.length);
        return (
          <>
            {slotted.map((render, index) => render({
              gridColumn: String(order[index]),
              gridRow: '1',
              zIndex: 11,
              ...readyRattleStyle(index),
            }))}
            {overflow.length > 0 ? (
              <div
                aria-label="More rewards and losses"
                {...{ [PROTECTED_SURFACE_ATTR]: '' }}
                style={rewardOverflowRowStyle}
              >
                {overflow.map((render, index) => render(readyRattleStyle(slotted.length + index)))}
              </div>
            ) : null}
          </>
        );
      })()}
      {resultTips.layer}
    </div>
  );
});

export default ResultBlock;
