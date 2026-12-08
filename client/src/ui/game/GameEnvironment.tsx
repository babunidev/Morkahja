import { markTutorialSeen, useTutorialHold } from '../tutorial/tutorialState.js';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { gameEncounters, gameSolutions } from '../../data/gameContent.js';
import {
  diceButtonAssetPath,
  DEFAULT_DICE_ID,
  isDiceId,
} from '@shared/diceCatalog.js';
import { isEquippableSolution } from '@shared/equipment.js';
import { canPickForSlot, nextEmptyEquipSlot, shownEquipmentSlots } from '../avatar/equipmentSlots.js';
import { AVATAR_CARD_PLATE, AvatarOverviewContent, AvatarOverviewFooter, OverviewEquipment } from '../avatar/AvatarOverview.js';
import { WordButton } from '../common/WordButton.js';
import { AVATAR_OVERVIEW_PANEL_SELECTOR } from './blocks/AvatarOverviewBlock.js';
import { ChoiceDetailSections, participantChoiceDetails } from './blocks/partyParticipantChoiceBadge.js';
import { GAME_SCREEN_SELECTOR } from './GameTooltip.js';
import { faceForSlot, swapOptions } from './encounterInventoryPreview.js';
import type { InventoryPickMode } from './blocks/InventoryBlock.js';
import {
  equipAvatarItem,
  fetchActiveRoom,
  fetchActiveRoomState,
  fetchPlayer,
  ROOM_POLL_MS,
  requestRoomHelp,
  submitRoomChoice,
  submitRoomContinue,
  submitRoomFocus,
  swapRoomSolution,
  submitRoomSlotState,
  kickRoomParticipant,
  leaveAllEncounterRooms,
  processRoomAway,
  type EncounterAction,
  type EncounterRoomSnapshotDto,
  type EncounterSnapshot,
  type PersistedAvatar,
  type SlotStateDto,
} from '../../api/http.js';
import {
  ApiRequestError,
  isApiErrorCode,
  userFacingApiErrorMessage,
} from '../../api/httpErrorMessage.js';
import { formatAvatarDisplayName, normalizePersistedAvatar } from '../avatar/avatarDisplayName.js';
import { ensureSoloLeaderRoom } from './roomSession.js';
import GameLayout from '../layout/GameLayout.js';
import { ATRANOR_SOUND, LEVEL_UP_SOUND, playSfx } from '../sfx.js';
import {
  ENCOUNTER_ACTIONS_REVEAL_DELAY_MS,
  FADE_DURATION_MS,
  encounterFadeTransition,
  fadeStyle,
  waitForFade,
} from '../transitions/fade.js';
import EncounterImageBlock from './blocks/EncounterImageBlock.js';
import type { ResultBlockHandle } from './blocks/ResultBlock.js';
import PartyZone from './blocks/PartyZone.js';
import ActionMenuZone from './blocks/ActionMenuZone.js';
import { encounterZoneContentStyle } from './gameScreenLayout.js';
import GameMessageToast from './GameMessageToast.js';
import {
  actorCanPressContinue,
  canAdvanceRoomHint,
  continueGlowClassForRoom,
  localAvatarDeathPending,
  localContinuePressed,
  localNeedsContinueAck,
  localOutcomeCommitted,
  localWaitingForRoomAdvance,
  othersHoldAdvance,
  shouldApplyServerInventory,
  shouldDeferRewardDismiss,
} from './roomContinue.js';
import { NEXT_PHASE, endFramePhase } from './frameTimer.js';
import { witnessSystemEventDisplay, witnessWaitingLabel } from './witnessSystemEventDisplay.js';
import { committedSolutionSetFor } from './rewardFlyAnimation.js';
import { revealMenuWhenReady } from '../transitions/menuReadiness.js';
import { shouldPlayAtranorSound, shouldPlayLevelUpSound } from './levelUpSoundCue.js';
import {
  encounterSnapshotAdvanced,
  runEncounterAdvanceTransition,
} from './roomAdvanceOrchestrator.js';
import { assetUrl } from '../../assetUrl.js';
import {
  inventoryWithCollected,
  type CollectedInventoryChange,
  type CollectedSolutionInfo,
} from './collectedInventory.js';

const ENCOUNTER_IMAGE_ROOT = assetUrl('/game/encounterimages');

interface EncounterDataRecord {
  mEncounterID: number;
  mEncounterImageName: string;
  mEncounterTitle: string;
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => resolve();
    image.src = src;
  });
}

interface GameEnvironmentProps {
  deathPending?: boolean;
  deferReveal?: boolean;
  hideAvatarPortraitForHandoff?: boolean;
  initialAvatar: PersistedAvatar;
  initialEncounter: EncounterSnapshot;
  initialRoom?: EncounterRoomSnapshotDto | null;
  onAchievementCheck?: () => void;
  onAvatarDeath: (presetAvatar: PersistedAvatar) => void;
  onEncounterLoaded?: (encounterId: number) => void;
  onKickedFromParty?: () => void;
  onHome: () => void;
}

const encounterRevealStyle = (visible: boolean, delayMs = 120): CSSProperties => ({
  opacity: visible ? 1 : 0,
  transition: encounterFadeTransition,
  transitionDelay: visible ? `${delayMs}ms` : '0ms',
});

function delayStyle(visible: boolean, order: number): CSSProperties {
  return {
    ...fadeStyle(visible),
    transitionDelay: visible ? `${order * 120}ms` : '0ms',
  };
}

function encounterLookup(encounterId: number): EncounterDataRecord | null {
  const directKey = String(encounterId).padStart(5, '0');
  const records = gameEncounters() as Record<string, EncounterDataRecord>;
  return records[directKey] ?? records[String(encounterId)] ?? null;
}

function imagePath(imageName: string): string {
  const fileName = imageName.endsWith('.webp') ? imageName : `${imageName}.webp`;
  return `${ENCOUNTER_IMAGE_ROOT}/${fileName}`;
}

function experienceRequiredForNextLevel(level: number): number {
  return 7 * 2 ** (Math.max(1, level) - 1);
}

function progressionToLifetimeExperience(level: number, experience: number): number {
  let total = Math.max(0, experience);
  for (let currentLevel = 1; currentLevel < Math.max(1, level); currentLevel += 1) {
    total += experienceRequiredForNextLevel(currentLevel);
  }
  return total;
}


function applyRoomSnapshot(
  room: EncounterRoomSnapshotDto,
  setRoom: (room: EncounterRoomSnapshotDto | null) => void,
  setEncounter: (encounter: EncounterSnapshot) => void,
  setAvatar: (avatar: PersistedAvatar) => void,
  currentAvatar: PersistedAvatar,
  currentRoom: EncounterRoomSnapshotDto | null,
): boolean {
  if (currentRoom && room.updatedAt < currentRoom.updatedAt) {
    return false;
  }

  setRoom(room);
  setEncounter(room.activeEncounter);
  const localParticipant = room.participants.find((participant) => participant.isLocal);
  const applyServerInventory = shouldApplyServerInventory(room, localParticipant);
  if (localParticipant?.avatar) {
    setAvatar(normalizePersistedAvatar({
      ...currentAvatar,
      ...localParticipant.avatar,
      inventory: applyServerInventory
        ? (localParticipant.avatar.inventory ?? currentAvatar.inventory)
        : currentAvatar.inventory,
    }));
  }

  return true;
}

function currentPauseFocusState(
  loreOpen: boolean,
  inventoryOpen: boolean,
  skillbookOpen: boolean,
): 'none' | 'lore' | 'inventory' | 'skillbook' {
  if (loreOpen) return 'lore';
  if (inventoryOpen) return 'inventory';
  if (skillbookOpen) return 'skillbook';
  return 'none';
}

export function GameEnvironment({
  deferReveal = false,
  hideAvatarPortraitForHandoff = false,
  initialAvatar,
  initialEncounter,
  initialRoom = null,
  deathPending = false,
  onAchievementCheck,
  onAvatarDeath,
  onEncounterLoaded,
  onKickedFromParty,
  onHome,
}: GameEnvironmentProps) {
  const [visible, setVisible] = useState(!deferReveal);
  const [footerReadyToken, setFooterReadyToken] = useState(0);
  /** The encounter this player already continued from while others were still choosing. */
  const earlyContinueRef = useRef<string | null>(null);
  /**
   * Rewards and losses collected from the current result, shown in the
   * inventory at once; the server commits them when the round continues. Only
   * applied while the same encounter is shown, so the next encounter's
   * committed inventory takes over without counting anything twice.
   */
  const [collectedThisResult, setCollectedThisResult] = useState<{
    snapshotId: string;
    changes: CollectedInventoryChange[];
  } | null>(null);
  const footerReadyFiredRef = useRef(false);
  const [avatar, setAvatar] = useState(initialAvatar);
  const [encounter, setEncounter] = useState(initialEncounter);
  const [room, setRoom] = useState<EncounterRoomSnapshotDto | null>(initialRoom);

  useEffect(() => {
    onEncounterLoaded?.(encounter.encounterId);
  }, [encounter.encounterId, onEncounterLoaded]);
  const [continuePending, setContinuePending] = useState(false);
  const [loreOpen, setLoreOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  /** Equipment (D-056): the empty slot an item is being chosen for, and reopening the avatar card after. */
  const [equipPickSlot, setEquipPickSlot] = useState<number | null>(null);
  /**
   * The Skillbook or Inventory opened to swap a slot's solution (D-087). Kept
   * while the panel fades out, so it does not flash its whole content.
   */
  const [swapPick, setSwapPick] = useState<{
    slot: 'A' | 'B' | 'C' | 'D';
    panel: 'inventory' | 'skillbook';
    pickIds: number[];
  } | null>(null);
  /** The local avatar's overview over the picture (D-057). */
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [equipError, setEquipError] = useState<string | null>(null);
  const [skillbookOpen, setSkillbookOpen] = useState(false);
  const cancelPanelRevealRef = useRef<(() => void) | null>(null);
  const [homeVisible, setHomeVisible] = useState(false);
  const [helpToastMessage, setHelpToastMessage] = useState<string | null>(null);
  const [resultRollVisible, setResultRollVisible] = useState(false);
  const [diceButtonAsset, setDiceButtonAsset] = useState(
    () => assetUrl(diceButtonAssetPath(DEFAULT_DICE_ID)),
  );
  const dismissHelpToast = useCallback(() => {
    setHelpToastMessage(null);
  }, []);
  const avatarRef = useRef(avatar);
  const roomRef = useRef(room);
  const continueSubmitInFlightRef = useRef(false);
  const encounterTransitionInFlightRef = useRef(false);
  /** Prevents duplicate death handling and stops room poll from re-binding after death. */
  const deathLeaveHandledRef = useRef<string | null>(null);
  const userLeavingRef = useRef(false);
  const [holdResultRollReset, setHoldResultRollReset] = useState(false);
  const [localXpGainAmount, setLocalXpGainAmount] = useState(0);
  const [partyXpPulseByPlayer, setPartyXpPulseByPlayer] = useState<Record<string, number>>({});
  const resultBlockRef = useRef<ResultBlockHandle>(null);
  const seenXpEventKeysRef = useRef<Set<string>>(new Set());
  const playedLevelUpSoundsRef = useRef<Set<string>>(new Set());
  const previousAvatarProgressRef = useRef({
    level: initialAvatar.level,
    experience: initialAvatar.experience,
  });
  avatarRef.current = avatar;
  roomRef.current = room;

  const handleLocalAvatarDeath = useCallback(async (deadAvatar: PersistedAvatar) => {
    if (deathLeaveHandledRef.current === deadAvatar.id) {
      return;
    }
    deathLeaveHandledRef.current = deadAvatar.id;
    onAvatarDeath(normalizePersistedAvatar(deadAvatar));
  }, [onAvatarDeath]);

  const completeAvatarDeathFlow = useCallback(async (
    roomSnapshot: EncounterRoomSnapshotDto,
  ): Promise<void> => {
    const deadAvatar = localAvatarDeathPending(roomSnapshot);
    if (!deadAvatar) {
      return;
    }

    await handleLocalAvatarDeath(deadAvatar);
  }, [handleLocalAvatarDeath]);

  const playLevelUpSoundIfNeeded = useCallback((
    previousRoom: EncounterRoomSnapshotDto | null,
    nextRoom: EncounterRoomSnapshotDto,
  ) => {
    const key = shouldPlayLevelUpSound(
      previousRoom,
      nextRoom,
      playedLevelUpSoundsRef.current,
    );
    if (!key) {
      return;
    }

    playedLevelUpSoundsRef.current.add(key);
    window.setTimeout(() => {
      playSfx(LEVEL_UP_SOUND);
    }, ENCOUNTER_ACTIONS_REVEAL_DELAY_MS);
  }, []);

  const playedAtranorSoundsRef = useRef<Set<string>>(new Set());
  const playAtranorSoundIfNeeded = useCallback((
    previousRoom: EncounterRoomSnapshotDto | null,
    nextRoom: EncounterRoomSnapshotDto,
  ) => {
    const key = shouldPlayAtranorSound(previousRoom, nextRoom, playedAtranorSoundsRef.current);
    if (!key) {
      return;
    }

    playedAtranorSoundsRef.current.add(key);
    playSfx(ATRANOR_SOUND);
  }, []);

  const applySnapshotOnly = useCallback((nextRoom: EncounterRoomSnapshotDto) => {
    applyRoomSnapshot(
      nextRoom,
      setRoom,
      setEncounter,
      setAvatar,
      avatarRef.current,
      roomRef.current,
    );
  }, []);

  const previousRoomForSoundRef = useRef<EncounterRoomSnapshotDto | null>(null);

  useEffect(() => {
    if (!room) {
      return;
    }

    playLevelUpSoundIfNeeded(previousRoomForSoundRef.current, room);
    playAtranorSoundIfNeeded(previousRoomForSoundRef.current, room);
    previousRoomForSoundRef.current = room;
  }, [room, playLevelUpSoundIfNeeded, playAtranorSoundIfNeeded]);

  const roomAdvanceHooks = useMemo(() => ({
    applySnapshotOnly,
    playDismissAnimations: async () => {
      setHoldResultRollReset(true);
      try {
        await resultBlockRef.current?.playDismissAnimations().catch(() => undefined);
      } finally {
        setHoldResultRollReset(false);
      }
    },
    setTransitionInFlight: (inFlight: boolean) => {
      encounterTransitionInFlightRef.current = inFlight;
    },
    onAdvanceComplete: () => {
      setResultRollVisible(false);
    },
  }), [applySnapshotOnly]);

  const localParticipant = room?.participants.find((participant) => participant.isLocal);
  const serverResolution = localParticipant?.preparedResult ?? localParticipant?.resolutionSummary;

  useEffect(() => {
    const previous = previousAvatarProgressRef.current;
    const previousLifetimeExperience = progressionToLifetimeExperience(
      previous.level,
      previous.experience,
    );
    const currentLifetimeExperience = progressionToLifetimeExperience(
      avatar.level,
      avatar.experience,
    );
    const gainedExperience = currentLifetimeExperience - previousLifetimeExperience;
    if (gainedExperience > 0) {
      setLocalXpGainAmount(gainedExperience);
      window.setTimeout(() => setLocalXpGainAmount(0), 900);
    }
    previousAvatarProgressRef.current = {
      level: avatar.level,
      experience: avatar.experience,
    };
  }, [avatar.level, avatar.experience]);

  useEffect(() => {
    if (!room) {
      return;
    }
    const activeParticipantCount = room.participants.filter(
      (participant) => participant.choiceState !== 'disengaged',
    ).length;

    for (const participant of room.participants) {
      const summaryExperience = participant.resolutionSummary?.gainedExperience ?? 0;
      const preparedExperience = participant.preparedResult?.gainedExperience ?? 0;
      const gainedExperience = summaryExperience > 0
        ? summaryExperience
        : (
            activeParticipantCount <= 1
              ? preparedExperience
              : 0
          );
      if (gainedExperience <= 0) {
        continue;
      }

      const eventKey = `${room.activeEncounter.snapshotId}:${participant.playerId}:${gainedExperience}`;
      if (seenXpEventKeysRef.current.has(eventKey)) {
        continue;
      }
      seenXpEventKeysRef.current.add(eventKey);

      if (!participant.isLocal) {
        setPartyXpPulseByPlayer((current) => ({
          ...current,
          [participant.playerId]: Date.now(),
        }));
      }
    }
  }, [room]);

  const encounterData = useMemo(
    () => encounterLookup(encounter.encounterId),
    [encounter.encounterId],
  );
  const title = encounter.encounterTitle ?? encounterData?.mEncounterTitle ?? 'Encounter';
  const encounterImageName = encounter.encounterImageName
    ?? encounterData?.mEncounterImageName
    ?? 'im_encounter_placeholder_bg_new';
  const preparedEncounterId = encounter.preparedEncounter?.encounterId;
  const preparedEncounterData = useMemo(
    () => (preparedEncounterId ? encounterLookup(preparedEncounterId) : null),
    [preparedEncounterId],
  );
  const nextEncounterImageSrc = preparedEncounterData?.mEncounterImageName
    ? imagePath(preparedEncounterData.mEncounterImageName)
    : undefined;

  useEffect(() => {
    let cancelled = false;

    void fetchPlayer(null).then((player) => {
      if (cancelled) {
        return;
      }

      const diceId = player.selectedDiceId;

      setDiceButtonAsset(
        isDiceId(diceId)
          ? assetUrl(diceButtonAssetPath(diceId))
          : assetUrl(diceButtonAssetPath(DEFAULT_DICE_ID)),
      );
    }).catch(() => {
      // Keep the default die skin when player data is unavailable.
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (nextEncounterImageSrc) {
      void preloadImage(nextEncounterImageSrc);
    }
  }, [nextEncounterImageSrc]);

  useEffect(() => {
    setResultRollVisible(false);
  }, [encounter.snapshotId]);

  useEffect(() => {
    if (deferReveal) {
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), 0);
    return () => window.clearTimeout(timer);
  }, [deferReveal]);

  // Once the game has finished fading in, rattle the footer buttons once to
  // signal that the encounter is ready to be played.
  useEffect(() => {
    if (!visible || footerReadyFiredRef.current) {
      return undefined;
    }
    footerReadyFiredRef.current = true;
    const timer = window.setTimeout(() => {
      setFooterReadyToken(Date.now());
    }, FADE_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [visible]);

  useEffect(() => {
    let cancelled = false;
    const stopWaiting = new AbortController();

    async function bootstrapRoom(): Promise<void> {
      if (initialRoom) {
        applyRoomSnapshot(
          initialRoom,
          setRoom,
          setEncounter,
          setAvatar,
          avatarRef.current,
          roomRef.current,
        );
        return;
      }

      try {
        const nextRoom = await ensureSoloLeaderRoom(avatarRef.current.id);
        if (cancelled) {
          return;
        }
        applyRoomSnapshot(
          nextRoom,
          setRoom,
          setEncounter,
          setAvatar,
          avatarRef.current,
          roomRef.current,
        );
      } catch (error) {
        console.error('Failed to initialize encounter room', error);
      }
    }

    void bootstrapRoom();

    // Room updates (2026-11-19): one waiting request at a time. The server
    // answers as soon as the room looks different from the version this screen
    // shows, so choices, Continue and the next encounter arrive at once. Every
    // answer is checked the same way the old 3 s poll did.
    const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
    let shownVersion: string | undefined;

    async function followRoom(): Promise<void> {
      while (!cancelled) {
        const shownRoomId = roomRef.current?.roomId;
        let applied = false;
        try {
          const { room: nextRoom, partyEjection, version } = await fetchActiveRoomState(
            avatarRef.current.id,
            shownVersion && shownRoomId
              ? { version: shownVersion, roomId: shownRoomId, signal: stopWaiting.signal }
              : undefined,
          );
          if (cancelled) {
            return;
          }

          if (
            partyEjection?.reason === 'kicked'
            && !userLeavingRef.current
            && onKickedFromParty
          ) {
            onKickedFromParty();
            return;
          }

          if (
            nextRoom
            && !continueSubmitInFlightRef.current
            && deathLeaveHandledRef.current !== avatarRef.current.id
          ) {
            const baseline = roomRef.current;
            if (!baseline) {
              applySnapshotOnly(nextRoom);
              applied = true;
            } else if (encounterTransitionInFlightRef.current) {
              if (nextRoom.activeEncounter.snapshotId === baseline.activeEncounter.snapshotId) {
                applySnapshotOnly(nextRoom);
                applied = true;
              }
            } else if (encounterSnapshotAdvanced(baseline, nextRoom)) {
              await runEncounterAdvanceTransition(baseline, nextRoom, roomAdvanceHooks);
              applied = true;
            } else {
              applySnapshotOnly(nextRoom);
              applied = true;
            }

            void completeAvatarDeathFlow(nextRoom);
          }
          // Only a version this screen really shows may be waited on; otherwise
          // ask again shortly, as the old poll did.
          shownVersion = applied ? version : undefined;
        } catch {
          if (cancelled) {
            return;
          }
          shownVersion = undefined;
          await pause(ROOM_POLL_MS);
          continue;
        }
        await pause(applied ? 120 : 600);
      }
    }

    void followRoom();

    return () => {
      cancelled = true;
      stopWaiting.abort();
    };
  }, [
    applySnapshotOnly,
    handleLocalAvatarDeath,
    completeAvatarDeathFlow,
    initialRoom,
    onKickedFromParty,
    roomAdvanceHooks,
  ]);

  useEffect(() => {
    if (!room) {
      return;
    }
    const focusState = currentPauseFocusState(loreOpen, inventoryOpen, skillbookOpen);
    if (localParticipant?.focusState === focusState) {
      return;
    }
    void submitRoomFocus(avatarRef.current.id, focusState)
      .then((nextRoom) => {
        applyRoomSnapshot(
          nextRoom,
          setRoom,
          setEncounter,
          setAvatar,
          avatarRef.current,
          roomRef.current,
        );
      })
      .catch(() => undefined);
  }, [loreOpen, inventoryOpen, skillbookOpen, room?.roomId, localParticipant?.focusState]);

  async function syncEncounterRoom(): Promise<EncounterRoomSnapshotDto | null> {
    const room = await ensureSoloLeaderRoom(avatarRef.current.id);
    applyRoomSnapshot(
      room,
      setRoom,
      setEncounter,
      setAvatar,
      avatarRef.current,
      roomRef.current,
    );
    return room;
  }

  function actorReadyToCommitSystemEvent(
    currentRoom: EncounterRoomSnapshotDto,
  ): boolean {
    if (currentRoom.roomState !== 'system_event' || !currentRoom.systemEvent?.isLocalActor) {
      return false;
    }

    const localActor = currentRoom.participants.find((participant) => participant.isLocal);
    return (
      localActor?.choiceState === 'ready_to_continue'
      && localActor.preparedResult !== undefined
    );
  }

  function canAcknowledgeRoomContinue(currentRoom: EncounterRoomSnapshotDto): boolean {
    return (
      currentRoom.roomState === 'waiting_continue'
      || currentRoom.roomState === 'advancing'
      || actorReadyToCommitSystemEvent(currentRoom)
    );
  }

  /** Submit continue (ready). Dismiss runs only when the server advances the encounter snapshot. */
  async function acknowledgeRoomContinue(
    currentRoom: EncounterRoomSnapshotDto,
  ): Promise<EncounterRoomSnapshotDto> {
    const transitionBaseline = currentRoom;

    let roomAfterContinue: EncounterRoomSnapshotDto;
    continueSubmitInFlightRef.current = true;
    try {
      roomAfterContinue = await submitRoomContinue(avatarRef.current.id);
    } finally {
      continueSubmitInFlightRef.current = false;
    }

    if (localAvatarDeathPending(roomAfterContinue)) {
      await completeAvatarDeathFlow(roomAfterContinue);
      return roomAfterContinue;
    }

    if (
      canAdvanceRoomHint(roomAfterContinue)
      && (
        roomAfterContinue.roomState === 'waiting_continue'
        || roomAfterContinue.roomState === 'advancing'
      )
      && !encounterSnapshotAdvanced(transitionBaseline, roomAfterContinue)
    ) {
      try {
        const refreshed = await fetchActiveRoom(avatarRef.current.id);
        if (refreshed) {
          roomAfterContinue = refreshed;
        }
      } catch (refreshError) {
        console.error('Continue advance refresh failed', refreshError);
      }
    }

    const shouldChainSystemEventAdvance = (
      transitionBaseline.roomState === 'system_event'
      && roomAfterContinue.roomState === 'waiting_continue'
      && canAdvanceRoomHint(roomAfterContinue)
      && !encounterSnapshotAdvanced(transitionBaseline, roomAfterContinue)
    );

    if (shouldChainSystemEventAdvance) {
      continueSubmitInFlightRef.current = true;
      try {
        roomAfterContinue = await submitRoomContinue(avatarRef.current.id);
      } catch (chainError) {
        console.error('System-event advance chain failed; refreshing room', chainError);
        const refreshed = await fetchActiveRoom(avatarRef.current.id);
        if (refreshed) {
          roomAfterContinue = refreshed;
        }
      } finally {
        continueSubmitInFlightRef.current = false;
      }
    }

    await runEncounterAdvanceTransition(transitionBaseline, roomAfterContinue, roomAdvanceHooks);
    await completeAvatarDeathFlow(roomAfterContinue);
    return roomAfterContinue;
  }

  /**
   * Lore, Inventory and Skillbook open only once their pictures are decoded
   * (the first opening otherwise stutters); the button pulses meanwhile.
   * Closing is immediate, and one panel opening closes the others.
   */
  function toggleGamePanel(panel: 'lore' | 'inventory' | 'skillbook'): void {
    const isOpen = { lore: loreOpen, inventory: inventoryOpen, skillbook: skillbookOpen }[panel];
    cancelPanelRevealRef.current?.();
    cancelPanelRevealRef.current = null;
    if (isOpen) {
      ({ lore: setLoreOpen, inventory: setInventoryOpen, skillbook: setSkillbookOpen })[panel](false);
      return;
    }
    cancelPanelRevealRef.current = revealMenuWhenReady(
      `game:${panel}`,
      () => document.querySelector(`[data-morkahja-menu="game-${panel}"]`),
      () => {
        cancelPanelRevealRef.current = null;
        setLoreOpen(panel === 'lore');
        setInventoryOpen(panel === 'inventory');
        setSkillbookOpen(panel === 'skillbook');
      },
    );
  }

  /** False when continuing failed and the player has to try again. */
  async function handleContinueEncounter(
    action: EncounterAction,
    _selectedRoll: number | null,
    selectedSolutionId: number | null,
  ): Promise<boolean> {
    if (continuePending || deathPending) {
      return true;
    }

    setContinuePending(true);

    try {
      let currentRoom = roomRef.current;
      if (!currentRoom) {
        currentRoom = await syncEncounterRoom();
      }

      if (!currentRoom) {
        endFramePhase(NEXT_PHASE);
        return false;
      }

      if (canAcknowledgeRoomContinue(currentRoom)) {
        await acknowledgeRoomContinue(currentRoom);
        onAchievementCheck?.();
        return true;
      }

      if (currentRoom.roomState === 'system_event' && witnessSystemEventDisplay(currentRoom).isWitness) {
        return true;
      }

      // Others still choose: continue as soon as the room takes it.
      if (currentRoom.roomState === 'active_encounter' && localOutcomeCommitted(currentRoom)) {
        earlyContinueRef.current = currentRoom.activeEncounter.snapshotId;
        return true;
      }

      if (
        currentRoom.roomState === 'system_event'
        && (
          currentRoom.systemEvent?.isLocalActor === true
          || localOutcomeCommitted(currentRoom)
        )
      ) {
        return true;
      }

      const nextRoom = await submitRoomChoice(
        avatarRef.current.id,
        action,
        selectedSolutionId ?? undefined,
        committedSolutionSetFor(currentRoom.activeEncounter.snapshotId),
      );
      applySnapshotOnly(nextRoom);

      onAchievementCheck?.();
      return true;
    } catch (error) {
      console.error('Continue encounter failed', error);
      // No next encounter is coming: its timer line goes.
      endFramePhase(NEXT_PHASE);
      if (
        isApiErrorCode(error, 'INVALID_ROOM_STATE')
        || isApiErrorCode(error, 'NOT_READY_TO_CONTINUE')
      ) {
        try {
          const nextRoom = await fetchActiveRoom(avatarRef.current.id);
          if (nextRoom) {
            applySnapshotOnly(nextRoom);
          }
        } catch {
          // Room poll will reconcile state shortly.
        }
        return false;
      }
      setHelpToastMessage(userFacingApiErrorMessage(error, 'Could not continue. Try again.'));
      return false;
    } finally {
      setContinuePending(false);
    }
  }

  // A player who was done before the others; tried again with every room update until it works.
  useEffect(() => {
    if (
      !room
      || continuePending
      || earlyContinueRef.current !== room.activeEncounter.snapshotId
      || !localNeedsContinueAck(room)
    ) {
      return;
    }
    void handleContinueEncounter('dice', null, null).then((continued) => {
      if (continued) {
        earlyContinueRef.current = null;
      }
    });
  }, [room]);

  function handleItemCollected(change: CollectedInventoryChange): void {
    const snapshotId = encounter.snapshotId;
    setCollectedThisResult((current) => ({
      snapshotId,
      changes: current?.snapshotId === snapshotId ? [...current.changes, change] : [change],
    }));
  }

  const collectedChanges = collectedThisResult?.snapshotId === encounter.snapshotId
    ? collectedThisResult.changes
    : [];
  const displayInventory = useMemo(
    () => inventoryWithCollected(
      avatar.inventory,
      collectedChanges,
      (solutionId) => (gameSolutions() as Record<string, CollectedSolutionInfo | undefined>)[String(solutionId)],
    ),
    [avatar.inventory, collectedChanges],
  );
  const displayAvatar = useMemo(
    () => (displayInventory === avatar.inventory ? avatar : { ...avatar, inventory: displayInventory }),
    [avatar, displayInventory],
  );

  // Tips only while playing alone, so reading never holds up a party (D-092).
  useTutorialHold((room?.participants.filter((participant) => participant.choiceState !== 'disengaged').length ?? 0) > 1);
  useEffect(() => markTutorialSeen('played'), []);

  const helpCalled = room?.helpCalledForEncounter ?? false;
  const partyFull = (room?.participants.filter(
    (participant) => participant.choiceState !== 'disengaged',
  ).length ?? 0) >= 3;

  async function handleCallForHelp(): Promise<void> {
    if (helpCalled || partyFull) {
      return;
    }

    try {
      const result = await requestRoomHelp(avatar.id);
      if (result.invitedCount === 0) {
        setHelpToastMessage('No one could hear you.');
      } else {
        const adventurerLabel = result.invitedCount === 1 ? 'adventurer has' : 'adventurers have';
        setHelpToastMessage(
          `You called for help, ${result.invitedCount} ${adventurerLabel} heard you.`,
        );
      }

      const nextRoom = await fetchActiveRoom(avatarRef.current.id);
      if (nextRoom) {
        applyRoomSnapshot(
          nextRoom,
          setRoom,
          setEncounter,
          setAvatar,
          avatarRef.current,
          roomRef.current,
        );
      }
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        const nextRoom = await fetchActiveRoom(avatarRef.current.id);
        if (nextRoom) {
          applyRoomSnapshot(
            nextRoom,
            setRoom,
            setEncounter,
            setAvatar,
            avatarRef.current,
            roomRef.current,
          );
        }
        return;
      }
      setHelpToastMessage('No one could hear you.');
    }
  }

  async function handleKickParticipant(targetPlayerId: string): Promise<void> {
    try {
      const nextRoom = await kickRoomParticipant(avatarRef.current.id, targetPlayerId);
      applyRoomSnapshot(
        nextRoom,
        setRoom,
        setEncounter,
        setAvatar,
        avatarRef.current,
        roomRef.current,
      );
    } catch (error) {
      console.error('Failed to kick party member', error);
    }
  }

  async function handleSlotStateChange(
    slotIndex: number,
    slotState: SlotStateDto,
  ): Promise<void> {
    try {
      const nextRoom = await submitRoomSlotState(avatarRef.current.id, slotIndex, slotState);
      applyRoomSnapshot(
        nextRoom,
        setRoom,
        setEncounter,
        setAvatar,
        avatarRef.current,
        roomRef.current,
      );
    } catch (error) {
      console.error('Failed to update party slot state', error);
    }
  }

  async function handleHome(): Promise<void> {
    userLeavingRef.current = true;
    setVisible(false);
    await waitForFade();
    try {
      await processRoomAway(avatarRef.current.id);
      await leaveAllEncounterRooms();
    } catch (error) {
      console.error('Failed to leave all rooms on home', error);
    }
    onHome();
  }

  const bottomDelay: CSSProperties = {
    ...fadeStyle(visible),
    transitionDelay: visible ? '160ms' : '0ms',
  };

  const witnessDisplay = witnessSystemEventDisplay(room);
  const systemEvent = room?.systemEvent;
  const systemEventActor = witnessDisplay.actor;
  const witnessActorOutcome = witnessDisplay.outcome;
  const isWitnessingLabel = witnessDisplay.showWaitingLabel;
  const showWitnessResult = witnessDisplay.showActorResult;
  const witnessEncounterId = systemEvent?.encounterId ?? encounter.encounterId;
  const displayResolution = witnessDisplay.isWitness
    ? witnessActorOutcome
    : serverResolution;
  const displayAvatarLevel = witnessActorOutcome
    ? (systemEventActor?.avatar.level ?? avatar.level)
    : avatar.level;

  const waitingForResolution = room?.roomState === 'advancing';
  const showServerResult = witnessDisplay.isWitness
    ? showWitnessResult
    : displayResolution !== undefined && (
      room?.roomState === 'waiting_continue' ||
      room?.roomState === 'advancing' ||
      localParticipant?.preparedResult !== undefined ||
      localParticipant?.resolutionSummary !== undefined
    );
  const outcomeRollForDisplay = witnessDisplay.isWitness
    ? witnessActorOutcome?.selectedRoll
    : undefined;
  const outcomeResolutionAction = witnessDisplay.isWitness
    ? systemEventActor?.selectedAction
    : undefined;
  const deferRewardDismiss = witnessDisplay.isWitness
    ? witnessDisplay.showActorResult
    : shouldDeferRewardDismiss(room, resultRollVisible);
  const localHasContinuePressed = room ? localContinuePressed(room) : false;
  const actorShowContinue = room?.systemEvent?.isLocalActor === true
    ? actorCanPressContinue(room) || localWaitingForRoomAdvance(room)
    : true;
  const continueGlow = continueGlowClassForRoom(room);
  const continueWaitingAfterPress = localWaitingForRoomAdvance(room);
  const roomLoreGemEarned = encounter.loreGemOffer?.eligible === true
    && room?.loreGemActivated === true
    && room.loreGemActivatedSnapshotId === encounter.snapshotId
    && localParticipant?.choiceState !== 'disengaged';
  const loreGemCollected = localParticipant?.loreGemCollected === true || roomLoreGemEarned;
  function applyEncounterRoomSnapshot(nextRoom: EncounterRoomSnapshotDto): void {
    applySnapshotOnly(nextRoom);
  }

  function openOverview(): void {
    cancelPanelRevealRef.current?.();
    cancelPanelRevealRef.current = null;
    setLoreOpen(false);
    setInventoryOpen(false);
    setSkillbookOpen(false);
    setEquipPickSlot(null);
    setEquipError(null);
    setOverviewOpen((open) => !open);
  }

  /** Another solution for a slot (D-087): a panel with only what can replace it. */
  function openSolutionSwap(slot: 'A' | 'B' | 'C' | 'D'): void {
    const pickIds = swapOptions({ encounter, inventory: avatar.inventory, slot, locked: localParticipant?.setPicks });
    const named = encounter[`primarySolution${slot}`];
    const shown = faceForSlot({ encounter, inventory: avatar.inventory, slot })?.solutionId;
    // The alternatives decide the panel; the named solution can be of the other kind.
    const kindId = [...pickIds, shown].find((id) => id !== undefined && id !== named);
    const solutions = gameSolutions() as Record<string, { mSolutionInventoryType: number } | undefined>;
    const panel = solutions[String(kindId)]?.mSolutionInventoryType === 1 ? 'skillbook' : 'inventory';
    setEquipPickSlot(null);
    setSwapPick({ slot, panel, pickIds });
    toggleGamePanel(panel);
  }

  async function swapIntoSlot(slot: 'A' | 'B' | 'C' | 'D', solutionId: number): Promise<void> {
    setInventoryOpen(false);
    setSkillbookOpen(false);
    try {
      applySnapshotOnly(await swapRoomSolution(avatar.id, slot, solutionId));
    } catch (error) {
      setHelpToastMessage(userFacingApiErrorMessage(error, 'Could not swap the solution.'));
    }
  }

  const solutionPick: InventoryPickMode | null = swapPick === null
    ? null
    : {
        title: swapPick.panel === 'skillbook' ? 'Choose a skill' : 'Choose an item',
        emptyText: 'Nothing to swap.',
        pickIds: swapPick.pickIds,
        onPick: (solutionId) => {
          void swapIntoSlot(swapPick.slot, solutionId);
        },
      };

  function openEquipmentPicker(slot: number): void {
    setSwapPick(null);
    setEquipError(null);
    setOverviewOpen(false);
    setEquipPickSlot(slot);
    if (!inventoryOpen) {
      toggleGamePanel('inventory');
    }
  }

  /** Back from the inventory to the overview. */
  function closeEquipmentPicker(): void {
    setEquipPickSlot(null);
    setInventoryOpen(false);
    setOverviewOpen(true);
  }

  async function equipIntoSlot(slot: number, solutionId: number): Promise<void> {
    closeEquipmentPicker();
    try {
      const inventory = await equipAvatarItem(avatar.id, slot, solutionId);
      setAvatar((current) => ({ ...current, inventory }));
      setItemUsedUp(false);
    } catch (error) {
      setEquipError(userFacingApiErrorMessage(error, 'Could not equip the item.'));
    }
  }

  const equippedNow = shownEquipmentSlots(displayInventory);

  /*
   * A free slot (Babuni, 2026-11-26): no popup that takes the game from the
   * player. While a slot is empty and an item could fill it, a "Free slot"
   * tag blinks on the avatar; in the avatar's card it moves to that slot.
   * When an equipped item was used up in play, the card also says so.
   */
  const freeSlot = nextEmptyEquipSlot(
    displayInventory,
    gameSolutions() as Record<string, { mSolutionInventoryType: number; mSolutionType: number } | undefined>,
  );
  // Adjusted during render when the slots change (React's pattern for
  // reacting to a changed value, without an effect).
  const equippedKey = equippedNow.join(',');
  const [previousEquippedKey, setPreviousEquippedKey] = useState(equippedKey);
  const [itemUsedUp, setItemUsedUp] = useState(false);
  if (previousEquippedKey !== equippedKey) {
    const before = previousEquippedKey.split(',');
    setPreviousEquippedKey(equippedKey);
    if (before.some((id, index) => id !== '' && equippedNow[index] === null)) {
      setItemUsedUp(true);
    }
  }
  const freeSlotNotice = freeSlot === null
    ? null
    : itemUsedUp
      ? 'Your equipped item is used up. Tap the free slot to equip a new one.'
      : 'A slot is free. Tap it to equip an item.';
  const overviewChoice = participantChoiceDetails(
    localParticipant,
    encounter,
    room?.roomState,
    room?.systemEvent?.actorPlayerId,
  );
  const inventoryPick: InventoryPickMode | null = equipPickSlot === null
    ? (swapPick?.panel === 'inventory' ? solutionPick : null)
    : {
        title: 'Choose an item',
        emptyText: 'No item to equip.',
        pickable: (entry) => {
          const solution = (gameSolutions() as Record<string, { mSolutionInventoryType: number; mSolutionType: number }>)[
            String(entry.solutionId)
          ];
          return isEquippableSolution(solution) && canPickForSlot(displayInventory, equipPickSlot, entry.solutionId);
        },
        onPick: (solutionId) => {
          void equipIntoSlot(equipPickSlot, solutionId);
        },
      };

  return (
    <div aria-label="Game Environment" style={fadeStyle(visible)}>
      {helpToastMessage ? (
        <GameMessageToast
          message={helpToastMessage}
          onDismiss={dismissHelpToast}
        />
      ) : null}
      <GameLayout
        encounterZone={(
          <div
            style={{
              ...encounterZoneContentStyle(),
              ...delayStyle(visible, 0),
              ...encounterRevealStyle(visible, ENCOUNTER_ACTIONS_REVEAL_DELAY_MS),
            }}
          >
            <EncounterImageBlock
              avatarId={avatar.id}
              avatarLevel={displayAvatarLevel}
              avatarRace={avatar.race}
              diceButtonAsset={diceButtonAsset}
              continueGlowClass={continueGlow}
              continuePending={continuePending || deathPending || waitingForResolution}
              continueWaitingAfterPress={continueWaitingAfterPress}
              deferRewardDismiss={deferRewardDismiss}
              waitsForOthers={othersHoldAdvance(room)}
              encounter={encounter}
              holdResultRollReset={holdResultRollReset}
              loreGemCollected={loreGemCollected}
              lockedSetPicks={localParticipant?.setPicks}
              lockedDiceRolls={localParticipant?.setDiceRolls}
              onRoomSnapshot={applyEncounterRoomSnapshot}
              isSystemEventActor={room?.systemEvent?.isLocalActor === true}
              imageSrc={imagePath(encounterImageName)}
              inventory={avatar.inventory}
              specialization={avatar.specialization}
              displayInventory={displayInventory}
              onItemCollected={handleItemCollected}
              inventoryOpen={inventoryOpen}
              inventoryPick={inventoryPick}
              skillbookPick={swapPick?.panel === 'skillbook' ? solutionPick : null}
              onSwapSolution={openSolutionSwap}
              avatarOverview={overviewOpen ? {
                title: AVATAR_CARD_PLATE,
                onClose: () => setOverviewOpen(false),
                content: (
                  <AvatarOverviewContent
                    avatar={displayAvatar}
                    choiceDetails={overviewChoice ? <ChoiceDetailSections columns details={overviewChoice} /> : null}
                    inventory={displayInventory}
                    notice={equipError ?? freeSlotNotice}
                    onEquipSlot={openEquipmentPicker}
                    equipmentInFooter
                    showPortrait={false}
                    tooltipBoundsSelector={GAME_SCREEN_SELECTOR}
                  />
                ),
                // Main menu at the bottom left (a word button since 2026-11-24), the equipment at the bottom right (Babuni, 2026-11-24).
                footer: (
                  <AvatarOverviewFooter
                    left={(
                      <WordButton
                        ariaLabel="Back to the main menu"
                        onClick={() => {
                          setOverviewOpen(false);
                          void handleHome();
                        }}
                        pressKey="overview-home"
                        word="Main menu"
                      />
                    )}
                    right={(
                      <OverviewEquipment
                        freeSlotIndex={freeSlot}
                        inventory={displayInventory}
                        onEquipSlot={openEquipmentPicker}
                        // Measured against the card, whose bottom row this is, so
                        // an item's tooltip opens upward (Babuni, 2026-11-24).
                        tooltipBoundsSelector={AVATAR_OVERVIEW_PANEL_SELECTOR}
                      />
                    )}
                  />
                ),
              } : null}
              localContinuePressed={localHasContinuePressed}
              loreOpen={loreOpen}
              onContinue={handleContinueEncounter}
              onResultsVisibleChange={setResultRollVisible}
              resultBlockRef={resultBlockRef}
              roomState={room?.roomState ?? 'active_encounter'}
              serverResolution={showServerResult ? displayResolution : undefined}
              serverCommittedAction={localParticipant?.selectedAction}
              witnessSuppressLocalResolution={witnessDisplay.isWitness}
              isWitnessingLabel={isWitnessingLabel}
              showWitnessResult={showWitnessResult}
              witnessCanContinue={witnessDisplay.witnessCanContinue}
              actorShowContinue={actorShowContinue}
              witnessEncounterId={witnessEncounterId}
              witnessOutcome={witnessActorOutcome ?? null}
              witnessAvatarLevel={systemEventActor?.avatar.level}
              systemEventActorName={
                systemEventActor?.avatar
                  ? formatAvatarDisplayName(systemEventActor.avatar)
                  : undefined
              }
              witnessLabelText={witnessWaitingLabel(
                room?.systemEvent?.kind,
                systemEventActor?.avatar
                  ? formatAvatarDisplayName(systemEventActor.avatar)
                  : undefined,
                systemEventActor?.avatar.race,
              )}
              outcomeRoll={outcomeRollForDisplay}
              outcomeResolutionAction={outcomeResolutionAction}
              skillbookOpen={skillbookOpen}
              onClosePanels={() => {
                cancelPanelRevealRef.current?.();
                cancelPanelRevealRef.current = null;
                setInventoryOpen(false);
                setSkillbookOpen(false);
                if (equipPickSlot !== null) {
                  closeEquipmentPicker();
                }
              }}
              title={title}
            />
          </div>
        )}
        partyZone={(
          <div style={{ width: '100%', height: '100%', ...bottomDelay }}>
            <PartyZone
              avatar={displayAvatar}
              freeSlotAway={overviewOpen || equipPickSlot !== null}
              freeSlotVisible={freeSlot !== null}
              hideAvatarPortraitForHandoff={hideAvatarPortraitForHandoff}
              homeVisible={homeVisible}
              onAvatarDetailsVisibleChange={setHomeVisible}
              onHome={() => {
                void handleHome();
              }}
              onOpenOverview={openOverview}
              onKickParticipant={(targetPlayerId) => {
                void handleKickParticipant(targetPlayerId);
              }}
              onSlotStateChange={(slotIndex, slotState) => {
                void handleSlotStateChange(slotIndex, slotState);
              }}
              room={room}
              roomState={room?.roomState}
              localXpGainAmount={localXpGainAmount}
              partyXpPulseByPlayer={partyXpPulseByPlayer}
            />
          </div>
        )}
        actionMenuZone={(
          <div style={bottomDelay}>
            <ActionMenuZone
              onInventoryToggle={() => {
                setEquipPickSlot(null);
                setSwapPick(null);
                setOverviewOpen(false);
                toggleGamePanel('inventory');
              }}
              onSkillbookToggle={() => {
                setEquipPickSlot(null);
                setSwapPick(null);
                setOverviewOpen(false);
                toggleGamePanel('skillbook');
              }}
              onLoreToggle={() => {
                setEquipPickSlot(null);
                setOverviewOpen(false);
                toggleGamePanel('lore');
              }}
              helpCalled={helpCalled}
              partyFull={partyFull}
              onCallForHelp={() => {
                void handleCallForHelp();
              }}
              readyRattleToken={footerReadyToken}
            />
          </div>
        )}
      />
    </div>
  );
}

export default GameEnvironment;
