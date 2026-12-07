import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { gameFrames, gamePortraits } from '../../data/gameContent.js';
import { fetchPlayer, type PersistedAvatar } from '../../api/http.js';
import { FADE_DURATION_MS, fadeStyle } from '../transitions/fade.js';
import {
  useTooltipRevealBinding,
  type TooltipRevealCallbacks,
  type TooltipRevealHandlerProps,
} from '../hooks/useTooltipReveal.js';
import {
  anchoredTooltipCoords,
  clampAnchoredTooltipPlacement,
  tooltipTransform,
  type AnchoredTooltipCoords,
} from '../hooks/anchoredTooltip.js';
import { useNavButtonPress } from '../transitions/navButtonPress.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';
import { assetUrl } from '../../assetUrl.js';
import { randomRingDashArray, seedFromText } from '../game/blocks/encounterFrameGeometry.js';
import { LineFrame, framedStyle } from '../common/LineFrame.js';
import { GameTooltipFrame, gameTooltipFrameStyle } from '../game/GameTooltip.js';
import { SOLUTION_TOOLTIP_WIDTH_PX } from '../game/blocks/SolutionGridTooltipPanel.js';
import { simpleFrameStyle } from '../common/simpleFrame.js';
import { amendStep, canRedo, canUndo, recordStep, redoStep, startHistory, undoStep } from './creationHistory.js';
import {
  AVATAR_NAME_MAX_LENGTH,
  avatarEditCost,
  frameIdFromFile,
  normalizeAvatarName,
  PORTRAIT_RACE_IDS,
  PORTRAIT_ROLE_IDS,
  portraitIdFromFile,
} from '@shared/avatarEdit.js';
import { ANY_ACCOUNT, frameEquipGems, frameFits, mayUseFrame, type FrameAccount } from '@shared/avatarFrames.js';
import { knownFrames, randomFrameFor, type FrameRecord } from './avatarFrameList.js';
import FramePicker from './FramePicker.js';
import GemCost from '../common/GemCost.js';
import { AcceptButton, BackButton, WordButton } from '../common/WordButton.js';

const AVATAR_ASSET_ROOT = assetUrl('/UI/02_AvatarCreation/Avatare');
const FRAME_ASSET_ROOT = assetUrl('/UI/02_AvatarCreation/Frames');
const UI_ROOT = assetUrl('/UI/02_AvatarCreation');
const RACES = ['Grimnir', 'Verdani', 'Aevis', 'Rokur'] as const;
const ROLES = ['Mage', 'Rogue', 'Warrior'] as const;
const GENDERS = ['Male', 'Female'] as const;
const RACE_BY_ID: Record<number, AvatarRace> = {
  1: 'Grimnir',
  2: 'Verdani',
  3: 'Aevis',
  4: 'Rokur',
};
const ROLE_BY_ID: Record<number, AvatarRole> = {
  1: 'Mage',
  2: 'Rogue',
  3: 'Warrior',
};
const GENDER_BY_ID: Record<number, AvatarGender> = {
  1: 'Male',
  2: 'Female',
};

type AvatarRace = (typeof RACES)[number];
type AvatarRole = (typeof ROLES)[number];
type AvatarGender = (typeof GENDERS)[number];

const RACE_DESCRIPTIONS: Record<AvatarRace, string> = {
  Grimnir: 'The Grimnir are earthborn stone-forgers, compact and powerful humanoids of living mineral, metal and crystal. Their varied mineral surfaces and gemstone eyes reflect their elemental nature. Masters of creation and communal artistry, they shape vast Skylands into drifting cities of carved rock and living architecture.',
  Verdani: 'The Verdani are water-born Bloomkin, graceful horned humanoids formed from living water. Their appearances range from delicate humanoid features to faun-like forms and living botanical growth. All originate from Evergrove, where hydromancy, healing and song transform the desert into shimmering oasis-gardens.',
  Aevis: 'The Aevis are wind-born scholars of exquisite refinement, tall humanoids of living atmospheric matter with pointed ears and gently moving hair. They dwell in vast excavated subterranean cities, where carefully guided air sustains their bodies and rest. Masters of magic, architecture and thought, they live with disciplined grace beneath the world’s surface.',
  Rokur: 'The Rokur, known as the Embersworn, are athletic humanoids of condensed living fire. Their surfaces may resemble cooled lava, with ember currents revealing the flame within. They dwell in mountain citadels and hearth-lit halls, where the cold helps regulate their heat. They honor endurance, unity and ritual firecraft.',
};

const ROLE_DESCRIPTIONS: Record<AvatarRole, string> = {
  Mage: 'Mages shape raw magic into powerful spells, favoring arcane control, knowledge, and carefully timed force.',
  Rogue: 'Rogues survive through speed, cunning, precision, and hidden paths, turning danger with agility and opportunistic strikes.',
  Warrior: 'Warriors meet danger head-on with discipline, armor, and weapon mastery, protecting allies through strength and endurance.',
};

interface PortraitRecord {
  avatarGems: number;
  avatarGenderID: number;
  avatarID: number;
  avatarName: string;
  avatarRace: number;
  avatarRole: number;
  avatarType: number;
}

const overlayStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 24,
  display: 'grid',
  // A definite track, so the panel's height can follow the screen.
  gridTemplateRows: 'minmax(0, 1fr)',
  gridTemplateColumns: 'minmax(0, 1fr)',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  boxSizing: 'border-box',
  background: 'rgba(8, 4, 2, 0.72)',
  transition: `opacity ${FADE_DURATION_MS}ms ease`,
};

const panelStyle: CSSProperties = {
  // Padding included, so the panel fits a phone screen and stays centred.
  width: 'min(100%, 520px)',
  height: 'min(100%, 860px)',
  boxSizing: 'border-box',
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr)',
  gap: 2,
  // No side padding: the scrolling body reaches almost to the edge, so hover
  // glows have room instead of being cut off (they pass under the frame lines).
  padding: '18px 2px 16px',
  border: '1px solid rgba(255, 204, 102, 0.62)',
  borderRadius: 14,
  background: 'rgba(12, 7, 5, 0.92)',
  boxShadow: '0 18px 40px rgba(0, 0, 0, 0.55)',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
};

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '0 12px',
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.45rem',
  fontWeight: 400,
  fontFamily: 'Breathe Fire, Georgia, serif',
  letterSpacing: '0.06em',
};


/**
 * Babuni's layout (2026-11-12): all settings in one block on top (races, roles,
 * then frame and sex side by side), and below it the avatar with its name on
 * top, as big as the remaining space allows, between Cancel and Accept.
 */
const panelBodyStyle: CSSProperties = {
  minHeight: 0,
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  gap: 14,
  // Room for a hovered button's growth and glow (14 px) inside the scroll area.
  padding: '14px 14px 2px',
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
};

const settingsBlockStyle: CSSProperties = {
  display: 'grid',
  gap: 8,
  width: '100%',
  flexShrink: 0,
};

const frameAndSexRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-evenly',
  gap: 12,
  width: '100%',
  flexWrap: 'wrap',
};

const avatarAreaStyle: CSSProperties = {
  flex: '1 1 auto',
  minHeight: 240,
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr) auto',
  gridTemplateRows: 'minmax(0, 1fr)',
  alignItems: 'center',
  justifyItems: 'center',
  columnGap: 4,
  width: '100%',
};

/** NAME_ROW_PX: the name field plus its gap, which sits right on top of the avatar. */
const NAME_ROW_PX = 52;

const previewWrapStyle: CSSProperties = {
  gridColumn: '1 / 4',
  gridRow: 1,
  width: '100%',
  height: '100%',
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  // The avatar sizes itself to this space (container units below).
  containerType: 'size',
};

/**
 * Sized by the frame, the outermost image: the box is the frame's square, as big
 * as the space allows, with room for the 6 % grow on hover or press so the
 * frame never reaches past the panel.
 */
const previewStyle: CSSProperties = {
  width: `calc(min(100cqw, 100cqh - ${NAME_ROW_PX}px) * 0.92)`,
  height: `calc(min(100cqw, 100cqh - ${NAME_ROW_PX}px) * 0.92)`,
  flexShrink: 0,
};

const previewVisualStyle: CSSProperties = {
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  height: '100%',
};

/** Portraits are 600 px and frames 700 px square: the portrait fills 6/7 of the frame. */
const previewImageStyle: CSSProperties = {
  gridArea: '1 / 1',
  width: `${(600 / 700) * 100}%`,
  height: `${(600 / 700) * 100}%`,
  objectFit: 'contain',
};

const previewFrameStyle: CSSProperties = {
  gridArea: '1 / 1',
  width: '100%',
  height: '100%',
  objectFit: 'contain',
};

const rowStyle: CSSProperties = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  flexWrap: 'wrap',
  padding: '6px 8px',
  boxSizing: 'border-box',
};

const raceRowStyle: CSSProperties = {
  ...rowStyle,
  flexWrap: 'nowrap',
  gap: 10,
  // Room for the selection rings and glow at the ends of the row.
  padding: '8px 8px',
};

const roleRowStyle: CSSProperties = {
  ...rowStyle,
  flexWrap: 'nowrap',
  gap: 12,
  padding: '8px 8px',
};

const sectionLabelStyle: CSSProperties = {
  minWidth: 'clamp(78px, 18vw, 118px)',
  margin: 0,
  color: '#ffcc66',
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: '1.15rem',
  fontWeight: 400,
  letterSpacing: '0.04em',
  textAlign: 'center',
};

const frameLabelStyle: CSSProperties = {
  ...sectionLabelStyle,
  minWidth: 0,
};

const frameControlsStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
};

const frameControlsColumnStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
};

const buttonImageStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: 'auto',
};

const arrowButtonStyle: CSSProperties = {
  width: 48,
};

// Races and roles share the width of the panel, so they fill a phone screen.
const optionButtonStyle: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  maxWidth: 140,
  borderRadius: 10,
};

const raceOptionButtonStyle: CSSProperties = {
  flex: '1 1 0',
  minWidth: 0,
  maxWidth: 118,
  borderRadius: 10,
};


const genderButtonStyle: CSSProperties = {
  width: 'clamp(52px, 14vw, 72px)',
  borderRadius: 10,
};

const genderRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
};

/** Cancel and Accept sit in the bottom corners, beside the avatar. */
/** Edit mode: the price between Cancel and Agree. */
const editCostStyle: CSSProperties = {
  gridColumn: 2,
  gridRow: 1,
  alignSelf: 'end',
  display: 'grid',
  justifyItems: 'center',
  gap: 4,
  marginBottom: 'clamp(14px, 3vw, 22px)',
  position: 'relative',
  zIndex: 1,
  color: '#ffcc66',
  fontFamily: 'Georgia, serif',
  fontSize: 'clamp(0.9rem, 3.4vw, 1.05rem)',
  textShadow: '0 2px 8px rgba(0, 0, 0, 0.9)',
};

const editErrorStyle: CSSProperties = {
  margin: 0,
  maxWidth: 220,
  color: '#ff9a7a',
  fontSize: 'clamp(0.68rem, 2.8vw, 0.82rem)',
  textAlign: 'center',
};

/** "Do you want to spend … gems?" over the edit screen. */
const confirmShadeStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  zIndex: 5,
  display: 'grid',
  placeItems: 'center',
  background: 'rgba(8, 4, 2, 0.72)',
};

const confirmBoxStyle: CSSProperties = {
  display: 'grid',
  justifyItems: 'center',
  gap: 14,
  width: 'min(86%, 340px)',
  padding: '22px 18px 16px',
  ...simpleFrameStyle({ background: 'rgba(34, 6, 3, 0.97)', opacity: 0.94 }),
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
  fontSize: 'clamp(0.95rem, 3.6vw, 1.1rem)',
  textAlign: 'center',
};

const confirmButtonsStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  width: '100%',
};

const workbenchActionButtonStyle: CSSProperties = {
  gridRow: 1,
  alignSelf: 'end',
  position: 'relative',
  zIndex: 1,
};

const footerImageButtonShellStyle: CSSProperties = {
  padding: 0,
  border: 0,
  background: 'transparent',
};

const nameInputStyle: CSSProperties = {
  flexShrink: 0,
  // Leaves room for the undo and redo buttons beside it.
  width: 'clamp(130px, 46vw, 240px)',
  minWidth: 0,
  padding: '6px 10px',
  ...simpleFrameStyle({ background: 'rgba(31, 12, 6, 0.78)', opacity: 0.95 }),
  boxSizing: 'border-box',
  color: '#ffcc66',
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: 'clamp(18px, 4vw, 28px)',
  fontWeight: 700,
  letterSpacing: '0.02em',
  textAlign: 'center',
  outline: 'none',
};

// The skillbook's tooltip size, so creation tooltips read the same (Babuni, 2026-12-04).
const OPTION_TOOLTIP_WIDTH_PX = SOLUTION_TOOLTIP_WIDTH_PX;
const OPTION_TOOLTIP_Z_INDEX = 26;

interface OptionTooltipState {
  anchor: AnchoredTooltipCoords;
  text: string;
}

type OptionTooltipTriggerEvent = Parameters<TooltipRevealCallbacks['onShow']>[0];

const optionTooltipShellStyle: CSSProperties = {
  position: 'absolute',
  zIndex: OPTION_TOOLTIP_Z_INDEX,
  width: OPTION_TOOLTIP_WIDTH_PX,
  maxWidth: `min(${OPTION_TOOLTIP_WIDTH_PX}px, calc(100% - 16px))`,
  pointerEvents: 'none',
  boxSizing: 'border-box',
};

const optionTooltipPanelStyle: CSSProperties = {
  ...gameTooltipFrameStyle,
  margin: 0,
  position: 'relative',
};

function wrapIndex(index: number, length: number): number {
  return (index + length) % length;
}

function raceAsset(race: AvatarRace): string {
  return `${UI_ROOT}/im_button_race_${race.toLowerCase()}.webp`;
}

function roleAsset(role: AvatarRole): string {
  return `${UI_ROOT}/im_button_role_${role.toLowerCase()}.webp`;
}

function genderAsset(gender: AvatarGender): string {
  return `${UI_ROOT}/im_button_${gender.toLowerCase()}.webp`;
}

function randomEntry<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomIndex(length: number): number {
  return Math.floor(Math.random() * length);
}

function raceFromPortrait(portrait: PortraitRecord): AvatarRace {
  return RACE_BY_ID[portrait.avatarRace] ?? 'Grimnir';
}

function roleFromPortrait(portrait: PortraitRecord): AvatarRole {
  return ROLE_BY_ID[portrait.avatarRole] ?? 'Mage';
}

function genderFromPortrait(portrait: PortraitRecord): AvatarGender {
  return GENDER_BY_ID[portrait.avatarGenderID] ?? 'Male';
}

function raceId(race: AvatarRace): number {
  const entry = Object.entries(RACE_BY_ID).find(([, value]) => value === race);
  return entry ? Number(entry[0]) : 4;
}

function roleId(role: AvatarRole): number {
  const entry = Object.entries(ROLE_BY_ID).find(([, value]) => value === role);
  return entry ? Number(entry[0]) : 1;
}

function genderId(gender: AvatarGender): number {
  const entry = Object.entries(GENDER_BY_ID).find(([, value]) => value === gender);
  return entry ? Number(entry[0]) : 2;
}

function currentTimestamp(): number {
  return Date.now();
}

type CreationTooltipHandlers = Partial<TooltipRevealHandlerProps>;

function CreationImageButton({
  ariaLabel,
  children,
  imageSrc,
  imageStyle = buttonImageStyle,
  isPressed,
  onClick,
  pressAnimation,
  pressKey,
  pulse,
  selected = false,
  style,
  tooltipHandlers,
  visualStyle,
}: {
  ariaLabel: string;
  children?: ReactNode;
  imageSrc?: string;
  imageStyle?: CSSProperties;
  isPressed: (key: string) => boolean;
  onClick: () => void;
  pressAnimation: (pressed: boolean) => string | undefined;
  pressKey: string;
  pulse: (key: string) => void;
  selected?: boolean;
  style?: CSSProperties;
  tooltipHandlers?: CreationTooltipHandlers;
  visualStyle?: CSSProperties;
}) {
  const pointerHandlers = tooltipHandlers
    ? {
        ...tooltipHandlers,
        onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
          pulse(pressKey);
          tooltipHandlers.onPointerDown?.(event);
        },
      }
    : {
        onPointerDown: () => {
          pulse(pressKey);
        },
      };

  return (
    <button
      aria-label={ariaLabel}
      className={`morkahja-footer-button${selected ? ' morkahja-footer-button--selected' : ''}`}
      onClick={() => {
        playSfx(DEFAULT_BUTTON_SOUND);
        onClick();
      }}
      style={{ ...footerImageButtonShellStyle, ...style }}
      type="button"
      {...pointerHandlers}
    >
      <span
        className="morkahja-footer-button-visual"
        style={{
          ...visualStyle,
          animation: pressAnimation(isPressed(pressKey)),
        }}
      >
        {children ?? (
          <img
            alt=""
            aria-hidden="true"
            draggable={false}
            src={imageSrc}
            style={imageStyle}
          />
        )}
        {selected ? <SelectionRings seed={seedFromText(ariaLabel)} /> : null}
      </span>
    </button>
  );
}

interface Combination {
  portraitIndex: number;
  frameId: number;
  avatarName: string;
}

function sameCombination(a: Combination, b: Combination): boolean {
  return a.portraitIndex === b.portraitIndex && a.frameId === b.frameId && a.avatarName === b.avatarName;
}

const nameRowStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  maxWidth: '100%',
  flexShrink: 0,
};

const historyButtonVisualStyle: CSSProperties = {
  width: 30,
  height: 30,
  borderRadius: '50%',
  border: '1px solid rgba(255, 204, 102, 0.45)',
  background: 'rgba(31, 12, 6, 0.7)',
  color: 'rgba(255, 204, 102, 0.85)',
  boxSizing: 'border-box',
};

/** A subtle round undo or redo button with a curved arrow (Babuni's direction, 2026-11-13). */
function HistoryButton({
  direction,
  disabled,
  onClick,
}: {
  direction: 'undo' | 'redo';
  disabled: boolean;
  onClick: () => void;
}) {
  const label = direction === 'undo' ? 'Undo: previous combination' : 'Redo: next combination';
  return (
    <button
      aria-label={label}
      className="morkahja-panel-button"
      disabled={disabled}
      onClick={() => {
        playSfx(DEFAULT_BUTTON_SOUND);
        onClick();
      }}
      style={{ flexShrink: 0, opacity: disabled ? 0.35 : 1 }}
      title={direction === 'undo' ? 'Undo' : 'Redo'}
      type="button"
    >
      <span className="morkahja-panel-button-visual" style={historyButtonVisualStyle}>
        <svg
          aria-hidden="true"
          height="16"
          style={{ transform: direction === 'redo' ? 'scaleX(-1)' : undefined }}
          viewBox="0 0 24 24"
          width="16"
        >
          <path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      </span>
    </button>
  );
}

const SELECTION_GOLD = '#ffcc66';

/**
 * Around a selected option (Babuni's direction, 2026-11-13): a 1 px gold ring
 * just outside the button, a ring with random gaps around that, and the
 * selection glow over both (the glow is the button's drop shadow).
 */
function SelectionRings({ seed }: { seed: number }) {
  return (
    <svg
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: -7,
        width: 'calc(100% + 14px)',
        height: 'calc(100% + 14px)',
        overflow: 'visible',
        pointerEvents: 'none',
      }}
    >
      <circle cx="50%" cy="50%" fill="none" stroke={SELECTION_GOLD} strokeWidth={1} style={{ r: 'calc(50% - 4.5px)' } as CSSProperties} />
      <circle
        cx="50%"
        cy="50%"
        fill="none"
        pathLength={100}
        stroke={SELECTION_GOLD}
        strokeDasharray={randomRingDashArray(seed).join(' ')}
        strokeOpacity={0.85}
        strokeWidth={1.5}
        style={{ r: 'calc(50% - 1.5px)' } as CSSProperties}
      />
    </svg>
  );
}

export function AvatarCreation({
  onCancel,
  onConfirm,
  presetAvatar,
  slotIndex,
  visible,
  editAvatar = null,
  onConfirmEdit,
  editError = null,
  editPending = false,
}: {
  onCancel: () => void;
  onConfirm: (avatar: PersistedAvatar) => void;
  presetAvatar?: PersistedAvatar | null;
  /**
   * Edit mode (D-056, Babuni, 2026-11-24): this avatar's portrait (same race,
   * role and gender), frame and name change; race, role and gender are cut away.
   */
  editAvatar?: PersistedAvatar | null;
  onConfirmEdit?: (change: { portraitId: number; frameId: number; name: string }, cost: number) => void;
  /** Why the server refused the edit, for example too few gems. */
  editError?: string | null;
  editPending?: boolean;
  slotIndex: number;
  visible: boolean;
}) {
  const portraits = useMemo(
    () => (gamePortraits() as Array<PortraitRecord | null>).filter(
      (portrait): portrait is PortraitRecord => portrait !== null,
    ),
    [],
  );
  const editing = editAvatar !== null;
  const startAvatar = editAvatar ?? presetAvatar;
  const [account, setAccount] = useState<FrameAccount>(ANY_ACCOUNT);
  useEffect(() => {
    if (!visible) {
      return undefined;
    }
    let cancelled = false;
    fetchPlayer(null).then((player) => {
      if (!cancelled) {
        setAccount(player);
      }
    }).catch(() => undefined); // Without an answer the exclusive frames stay hidden.
    return () => {
      cancelled = true;
    };
  }, [visible]);
  // With what each frame costs this account now: an achievement frame's first equip is free (D-091).
  const allFrames = useMemo(
    () => knownFrames(gameFrames() as Array<FrameRecord | null>)
      .map((entry) => ({ ...entry, frameGem: frameEquipGems(entry, account) })),
    [account],
  );
  const initialPortraitIndex = useMemo(
    () => {
      const presetPortraitId = Number(startAvatar?.portrait.match(/avatar_(\d+)\.webp$/)?.[1]);
      const presetIndex = portraits.findIndex((candidate) => candidate.avatarID === presetPortraitId);

      return presetIndex >= 0 ? presetIndex : randomIndex(portraits.length);
    },
    [portraits, startAvatar],
  );
  const initialFrameId = useMemo(
    () => {
      const portrait = portraits[initialPortraitIndex]!;
      const wearer = { race: raceFromPortrait(portrait), role: roleFromPortrait(portrait) };
      const startFrame = allFrames.find((candidate) => candidate.frameID === frameIdFromFile(startAvatar?.frame));
      // An avatar being edited keeps its frame; a new one gets one that it may use.
      return startFrame && (editAvatar || mayUseFrame(startFrame, ANY_ACCOUNT, wearer))
        ? startFrame.frameID
        : randomFrameFor(allFrames, wearer).frameID;
    },
    [allFrames, editAvatar, initialPortraitIndex, portraits, startAvatar],
  );
  // Every combination chosen, for undo and redo (creationHistory.ts).
  const [history, setHistory] = useState(() => startHistory<Combination>({
    portraitIndex: initialPortraitIndex,
    frameId: initialFrameId,
    avatarName: startAvatar?.name ?? portraits[initialPortraitIndex]?.avatarName ?? 'Avatar',
  }));
  const current = history.entries[history.index]!;
  const { portraitIndex, frameId, avatarName } = current;
  const commit = (next: Combination): void => {
    setHistory((existing) => recordStep(existing, next, sameCombination));
  };
  const [optionTooltip, setOptionTooltip] = useState<OptionTooltipState | null>(null);
  const [tooltipPlacement, setTooltipPlacement] = useState<{ left: number; top: number } | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const activeTriggerRef = useRef<HTMLElement | null>(null);
  const { pulse, isPressed, pressAnimation } = useNavButtonPress();
  const { bind: bindTooltipReveal } = useTooltipRevealBinding(visible);

  useEffect(() => {
    if (!visible) {
      setOptionTooltip(null);
      setTooltipPlacement(null);
      activeTriggerRef.current = null;
    }
  }, [visible]);

  useLayoutEffect(() => {
    if (!optionTooltip || !overlayRef.current || !tooltipRef.current || !activeTriggerRef.current) {
      return undefined;
    }

    const container = overlayRef.current;
    const trigger = activeTriggerRef.current;
    const tooltipElement = tooltipRef.current;
    const tooltipAnchorX = optionTooltip.anchor.anchorX;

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

      setTooltipPlacement(
        clampAnchoredTooltipPlacement(
          containerRect,
          triggerRect,
          tooltipRect,
          tooltipAnchorX,
        ),
      );
    }

    measureAndPlace();
    const remeasureFrame = window.requestAnimationFrame(measureAndPlace);

    return () => {
      window.cancelAnimationFrame(remeasureFrame);
    };
  }, [optionTooltip]);
  const portrait = portraits[portraitIndex];
  const frame = allFrames.find((candidate) => candidate.frameID === frameId)!;
  const race = raceFromPortrait(portrait);
  const role = roleFromPortrait(portrait);
  const gender = genderFromPortrait(portrait);

  function selectPortraitIndex(nextIndex: number, { randomFrame = false } = {}): void {
    const next = portraits[nextIndex];
    // Editing keeps the avatar's name; creating takes the portrait's own.
    const nextName = editing ? avatarName : next.avatarName;
    // A new avatar's frame changes with its race or role when it no longer fits (D-091).
    const wearer = { race: raceFromPortrait(next), role: roleFromPortrait(next) };
    const nextFrame = !editing && (randomFrame || !frameFits(frame, wearer)) ? randomFrameFor(allFrames, wearer) : frame;
    commit({ portraitIndex: nextIndex, frameId: nextFrame.frameID, avatarName: nextName });
  }

  // Edit mode: the portraits of the avatar's race, role and gender, in order.
  const originalPortraitId = portraitIdFromFile(editAvatar?.portrait);
  const originalFrameId = frameIdFromFile(editAvatar?.frame);
  const originalPortrait = portraits.find((candidate) => candidate.avatarID === originalPortraitId);
  const lookPortraits = useMemo(() => {
    if (!editAvatar) {
      return [];
    }
    return portraits
      .filter((candidate) => (originalPortrait
        ? candidate.avatarRace === originalPortrait.avatarRace
          && candidate.avatarRole === originalPortrait.avatarRole
          && candidate.avatarGenderID === originalPortrait.avatarGenderID
        : candidate.avatarRace === PORTRAIT_RACE_IDS[editAvatar.race]
          && candidate.avatarRole === PORTRAIT_ROLE_IDS[editAvatar.role]))
      .sort((left, right) => left.avatarID - right.avatarID);
  }, [editAvatar, originalPortrait, portraits]);

  function stepPortrait(direction: 1 | -1): void {
    if (lookPortraits.length === 0) {
      return;
    }
    const at = lookPortraits.findIndex((candidate) => candidate.avatarID === portrait.avatarID);
    const next = lookPortraits[wrapIndex((at < 0 ? 0 : at) + direction, lookPortraits.length)]!;
    selectPortraitIndex(portraits.findIndex((candidate) => candidate.avatarID === next.avatarID));
  }

  const editName = normalizeAvatarName(avatarName);
  const editChanged = editing && (
    portrait.avatarID !== originalPortraitId
    || frame.frameID !== originalFrameId
    || editName !== (editAvatar?.name.trim() ?? '')
  );
  const editCost = editing
    ? avatarEditCost({
      portraitGems: portrait.avatarID !== originalPortraitId ? portrait.avatarGems : null,
      frameGems: frame.frameID !== originalFrameId ? frame.frameGem : null,
      nameChanged: editName !== (editAvatar?.name.trim() ?? ''),
    })
    : 0;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [framesOpen, setFramesOpen] = useState(false);
  const framesScrollTopRef = useRef<number | null>(null);
  // Every frame this avatar may use; the one it already wears is always among them.
  const usableFrames = useMemo(
    () => {
      const wearer = editAvatar ?? { race, role };
      return allFrames.filter((candidate) => (
        candidate.frameID === originalFrameId || mayUseFrame(candidate, account, wearer)
      ));
    },
    [account, allFrames, editAvatar, originalFrameId, race, role],
  );

  function applyEdit(): void {
    setConfirmOpen(false);
    onConfirmEdit?.({ portraitId: portrait.avatarID, frameId: frame.frameID, name: editName }, editCost);
  }

  function agreeToEdit(): void {
    if (!editChanged) {
      onCancel();
      return;
    }
    if (!editName) {
      return;
    }
    // Spending gems is asked once more (Babuni's concept); a free change applies at once.
    if (editCost > 0) {
      setConfirmOpen(true);
      return;
    }
    applyEdit();
  }

  function matchingPortraits(nextRace: AvatarRace, nextRole: AvatarRole, nextGender: AvatarGender): PortraitRecord[] {
    const exactMatches = portraits.filter(
      (candidate) => (
        candidate.avatarRace === raceId(nextRace)
        && candidate.avatarRole === roleId(nextRole)
        && candidate.avatarGenderID === genderId(nextGender)
      ),
    );

    if (exactMatches.length > 0) {
      return exactMatches;
    }

    return portraits.filter((candidate) => candidate.avatarRace === raceId(nextRace));
  }

  function chooseRandomPortrait(nextRace = race, nextRole = role, nextGender = gender): void {
    const candidates = matchingPortraits(nextRace, nextRole, nextGender);
    const selectedPortrait = randomEntry(candidates.length > 0 ? candidates : portraits);
    const nextIndex = portraits.findIndex((candidate) => candidate.avatarID === selectedPortrait.avatarID);

    selectPortraitIndex(nextIndex >= 0 ? nextIndex : 0);
  }

  function chooseRandomDifferentPortrait(): void {
    const candidates = portraits.filter((candidate) => candidate.avatarID !== portrait.avatarID);
    const selectedPortrait = randomEntry(candidates.length > 0 ? candidates : portraits);
    const nextIndex = portraits.findIndex((candidate) => candidate.avatarID === selectedPortrait.avatarID);

    // Portrait and frame change together: one step.
    selectPortraitIndex(nextIndex >= 0 ? nextIndex : 0, { randomFrame: true });
  }

  function showOptionTooltip(
    text: string,
    event: OptionTooltipTriggerEvent,
  ): void {
    const trigger = event.currentTarget;

    if (!(trigger instanceof HTMLElement) || !overlayRef.current) {
      return;
    }

    activeTriggerRef.current = trigger;
    setTooltipPlacement(null);
    setOptionTooltip({
      text,
      anchor: anchoredTooltipCoords(overlayRef.current, trigger, 'center'),
    });
  }

  function hideOptionTooltips(): void {
    setOptionTooltip(null);
    setTooltipPlacement(null);
    activeTriggerRef.current = null;
  }

  function bindOptionTooltip(description: string) {
    return bindTooltipReveal({
      onShow: (event) => {
        showOptionTooltip(description, event);
      },
      onHide: hideOptionTooltips,
    });
  }

  function confirmAvatar(): void {
    const now = currentTimestamp();
    const confirmedName = avatarName.trim() || portrait.avatarName;

    onConfirm({
      id: `avatar-slot-${slotIndex + 1}-${now}`,
      name: confirmedName,
      race,
      role,
      level: 1,
      experience: 0,
      portrait: `avatar_${portrait.avatarID}.webp`,
      frame: `frame_${frame.frameID}.webp`,
      createdAt: now,
      lastPlayedAt: now,
    });
  }

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <>
    <div
      ref={overlayRef}
      aria-label="Create Avatar"
      role="presentation"
      style={{
        ...overlayStyle,
        ...fadeStyle(visible),
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <section
        aria-labelledby="avatar-creation-title"
        onClick={(event) => {
          event.stopPropagation();
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
        role="dialog"
        style={framedStyle(panelStyle)}
      >
        <LineFrame background={panelStyle.background} />
        <header style={headerStyle}>
          <h2 id="avatar-creation-title" style={titleStyle}>{editing ? 'EDIT AVATAR' : 'CREATE AVATAR'}</h2>
        </header>
        <div data-avatar-creation-scroll="" style={panelBodyStyle}>
          <style>
            {`[data-avatar-creation-scroll]::-webkit-scrollbar { display: none; }
[data-avatar-creation-scroll] .morkahja-footer-button--selected:not(:hover):not(:focus-visible) .morkahja-footer-button-visual {
  filter: drop-shadow(0 0 10px rgba(255, 204, 102, 0.82));
}
.morkahja-avatar-randomize-preview {
  position: relative;
  display: inline-grid;
  justify-items: center;
}
.morkahja-avatar-randomize-hint {
  position: absolute;
  left: 50%;
  bottom: 6px;
  transform: translateX(-50%);
  opacity: 0;
  color: rgba(255, 204, 102, 0.88);
  font-family: Georgia, serif;
  font-size: 0.68rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  line-height: 1;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.92);
  transition: opacity 180ms ease;
  pointer-events: none;
  user-select: none;
}
.morkahja-avatar-randomize-preview:hover .morkahja-avatar-randomize-hint,
.morkahja-avatar-randomize-preview:focus-within .morkahja-avatar-randomize-hint {
  opacity: 1;
}`}
          </style>
        <div aria-label="Avatar settings" style={settingsBlockStyle}>
          {editing ? null : (
          <>
          <div aria-label="Choose race" style={raceRowStyle}>
            {RACES.map((raceOption) => (
              <CreationImageButton
                ariaLabel={`Choose ${raceOption}`}
                imageSrc={raceAsset(raceOption)}
                isPressed={isPressed}
                key={raceOption}
                onClick={() => {
                  chooseRandomPortrait(raceOption, role, gender);
                }}
                pressAnimation={pressAnimation}
                pressKey={`avatar-race-${raceOption}`}
                pulse={pulse}
                selected={race === raceOption}
                style={raceOptionButtonStyle}
                tooltipHandlers={bindOptionTooltip(RACE_DESCRIPTIONS[raceOption])}
              />
            ))}
          </div>

          <div aria-label="Choose role" style={roleRowStyle}>
            {ROLES.map((roleOption) => (
              <CreationImageButton
                ariaLabel={`Choose ${roleOption}`}
                imageSrc={roleAsset(roleOption)}
                isPressed={isPressed}
                key={roleOption}
                onClick={() => {
                  chooseRandomPortrait(race, roleOption, gender);
                }}
                pressAnimation={pressAnimation}
                pressKey={`avatar-role-${roleOption}`}
                pulse={pulse}
                selected={role === roleOption}
                style={optionButtonStyle}
                tooltipHandlers={bindOptionTooltip(ROLE_DESCRIPTIONS[roleOption])}
              />
            ))}
          </div>
          </>
          )}

          <div style={frameAndSexRowStyle}>
            <div aria-label="Choose frame" style={frameControlsColumnStyle}>
              <span style={frameLabelStyle}>Frame</span>
              <WordButton
                ariaLabel="Change the frame"
                onClick={() => {
                  hideOptionTooltips();
                  setFramesOpen(true);
                }}
                pressKey="avatar-frame-change"
                word="Change"
              />
            </div>
            {editing ? (
              <div aria-label="Choose portrait" style={frameControlsColumnStyle}>
                <span style={frameLabelStyle}>Portrait</span>
                <div style={frameControlsStyle}>
                  <CreationImageButton
                    ariaLabel="Previous portrait"
                    imageSrc={`${UI_ROOT}/im_button_arrowb_left.webp`}
                    isPressed={isPressed}
                    onClick={() => stepPortrait(-1)}
                    pressAnimation={pressAnimation}
                    pressKey="avatar-portrait-prev"
                    pulse={pulse}
                    style={arrowButtonStyle}
                  />
                  <CreationImageButton
                    ariaLabel="Next portrait"
                    imageSrc={`${UI_ROOT}/im_button_arrowb_right.webp`}
                    isPressed={isPressed}
                    onClick={() => stepPortrait(1)}
                    pressAnimation={pressAnimation}
                    pressKey="avatar-portrait-next"
                    pulse={pulse}
                    style={arrowButtonStyle}
                  />
                </div>
              </div>
            ) : (
            <div aria-label="Choose gender" style={genderRowStyle}>
              <CreationImageButton
                ariaLabel="Choose Male"
                imageSrc={genderAsset('Male')}
                isPressed={isPressed}
                onClick={() => {
                  chooseRandomPortrait(race, role, 'Male');
                }}
                pressAnimation={pressAnimation}
                pressKey="avatar-gender-male"
                pulse={pulse}
                selected={gender === 'Male'}
                style={genderButtonStyle}
              />
              <CreationImageButton
                ariaLabel="Choose Female"
                imageSrc={genderAsset('Female')}
                isPressed={isPressed}
                onClick={() => {
                  chooseRandomPortrait(race, role, 'Female');
                }}
                pressAnimation={pressAnimation}
                pressKey="avatar-gender-female"
                pulse={pulse}
                selected={gender === 'Female'}
                style={genderButtonStyle}
              />
            </div>
            )}
          </div>
        </div>

        <div style={avatarAreaStyle}>
          <div className="morkahja-avatar-randomize-preview" style={previewWrapStyle}>
            <div style={nameRowStyle}>
              <HistoryButton
                direction="undo"
                disabled={!canUndo(history)}
                onClick={() => setHistory(undoStep)}
              />
              <input
                aria-label="Avatar name"
                onChange={(event) => {
                  // Typing changes the current step instead of adding steps.
                  const name = event.target.value;
                  setHistory((existing) => amendStep(existing, { ...existing.entries[existing.index]!, avatarName: name }));
                }}
                maxLength={editing ? AVATAR_NAME_MAX_LENGTH : undefined}
                style={nameInputStyle}
                type="text"
                value={avatarName}
              />
              <HistoryButton
                direction="redo"
                disabled={!canRedo(history)}
                onClick={() => setHistory(redoStep)}
              />
            </div>
            <div style={{ position: 'relative', display: 'grid' }}>
              <CreationImageButton
                ariaLabel={editing ? 'Next portrait' : 'Randomize portrait'}
                isPressed={isPressed}
                onClick={editing ? () => stepPortrait(1) : chooseRandomDifferentPortrait}
                pressAnimation={pressAnimation}
                pressKey="avatar-randomize"
                pulse={pulse}
                style={previewStyle}
                visualStyle={previewVisualStyle}
              >
                <img alt="" aria-hidden="true" draggable={false} src={`${AVATAR_ASSET_ROOT}/avatar_${portrait.avatarID}.webp`} style={previewImageStyle} />
                <img alt="" aria-hidden="true" draggable={false} src={`${FRAME_ASSET_ROOT}/frame_${frame.frameID}.webp`} style={previewFrameStyle} />
              </CreationImageButton>
              <span aria-hidden="true" className="morkahja-avatar-randomize-hint">
                {editing ? 'Next portrait' : 'Randomize'}
              </span>
            </div>
          </div>
          <BackButton
            ariaLabel={editing ? 'Cancel avatar edit' : 'Cancel avatar creation'}
            onClick={onCancel}
            pressKey="avatar-cancel"
            style={{ ...workbenchActionButtonStyle, gridColumn: 1, justifySelf: 'start' }}
          />
          <AcceptButton
            ariaLabel={editing ? 'Accept avatar edit' : 'Accept avatar creation'}
            disabled={editPending}
            onClick={editing ? agreeToEdit : confirmAvatar}
            pressKey="avatar-ok"
            style={{ ...workbenchActionButtonStyle, gridColumn: 3, justifySelf: 'end' }}
          />
          {editing ? (
            <div aria-live="polite" style={editCostStyle}>
              {editError ? <p role="alert" style={editErrorStyle}>{editError}</p> : null}
              {editChanged ? <GemCost cost={editCost} /> : <span>No changes</span>}
            </div>
          ) : null}
        </div>
        </div>
        {framesOpen ? (
          <FramePicker
            frames={usableFrames}
            onClose={() => setFramesOpen(false)}
            onPick={(nextFrameId) => {
              commit({ ...current, frameId: nextFrameId });
              setFramesOpen(false);
            }}
            ownFrameId={originalFrameId}
            portrait={`avatar_${portrait.avatarID}.webp`}
            scrollTopRef={framesScrollTopRef}
            selectedFrameId={frameId}
            showCosts={editing}
          />
        ) : null}
        {confirmOpen ? (
          <div role="presentation" style={confirmShadeStyle}>
            <div aria-label="Spend gems" role="alertdialog" style={confirmBoxStyle}>
              <span>Do you want to spend <GemCost cost={editCost} withLabel={false} />?</span>
              <div style={confirmButtonsStyle}>
                <BackButton ariaLabel="No, keep the gems" onClick={() => setConfirmOpen(false)} pressKey="avatar-edit-no" />
                <AcceptButton ariaLabel="Yes, spend the gems" onClick={applyEdit} pressKey="avatar-edit-yes" />
              </div>
            </div>
          </div>
        ) : null}
      </section>
      {optionTooltip ? (
        <div
          ref={tooltipRef}
          role="tooltip"
          style={{
            ...optionTooltipShellStyle,
            left: tooltipPlacement?.left ?? optionTooltip.anchor.x,
            top: tooltipPlacement?.top ?? optionTooltip.anchor.y,
            transform: tooltipPlacement
              ? 'none'
              : tooltipTransform(optionTooltip.anchor.anchorX),
          }}
        >
          <p style={optionTooltipPanelStyle}>
            <GameTooltipFrame />
            {optionTooltip.text}
          </p>
        </div>
      ) : null}
    </div>
    </>,
    document.body,
  );
}

export default AvatarCreation;
