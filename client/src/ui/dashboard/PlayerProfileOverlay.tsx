import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { revealMenuWhenReady } from '../transitions/menuReadiness.js';
import type {
  DiceId,
  PlayerProfileAvatarDto,
  PlayerProfileResponse,
  UnlockedTitleOptionDto,
  WallOfFameEntryDto,
} from '@shared/contracts';
import { DICE_CATALOG, SOLD_DICE_IDS } from '@shared/diceCatalog.js';
import { fetchPlayerProfile, selectDice, setAvatarDisplayTitle } from '../../api/http.js';
import { protectedImageProps } from '../protectedImage.js';
import { formatAvatarDisplayName } from '../avatar/avatarDisplayName.js';
import AvatarPortraitStack from '../avatar/AvatarPortraitStack.js';
import {
  protectedOverlaySurfaceProps,
  protectedOverlayTextStyle,
} from '../protectedImage.js';
import { ClosePanelButton } from '../common/ClosePanelButton.js';
import { PanelButton } from '../common/PanelButton.js';
import DiceShopOverlay from './DiceShopOverlay.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';
import { assetUrl } from '../../assetUrl.js';
import { LineFrame, framedStyle } from '../common/LineFrame.js';
import { simpleFrameStyle, simpleFrameVariant } from '../common/simpleFrame.js';
import { FramedSelect } from '../common/FramedSelect.js';

const OVERLAY_FADE_MS = 300;

const backdropStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 6,
  display: 'grid',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  background: 'rgba(8, 4, 2, 0.72)',
  transition: `opacity ${OVERLAY_FADE_MS}ms ease`,
  pointerEvents: 'auto',
};

const panelStyle: CSSProperties = {
  // Padding included, so the panel fits inside a phone screen.
  width: 'min(100%, 456px)',
  maxHeight: 'min(86vh, 620px)',
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr)',
  gap: 12,
  padding: '20px 18px 16px',
  border: '1px solid rgba(255, 204, 102, 0.62)',
  borderRadius: 14,
  background: 'rgba(12, 7, 5, 0.92)',
  boxShadow: '0 18px 40px rgba(0, 0, 0, 0.55)',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
  overflow: 'hidden',
  ...protectedOverlayTextStyle,
  boxSizing: 'border-box',
};

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
};

const titleGroupStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  justifyContent: 'center',
  gap: '0.45rem 0.65rem',
  minWidth: 0,
  flex: '1 1 auto',
};

const titleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.45rem',
  fontWeight: 400,
  fontFamily: 'Breathe Fire, Georgia, serif',
  letterSpacing: '0.06em',
};

const bodyStyle: CSSProperties = {
  minHeight: 0,
  overflowY: 'auto',
  display: 'grid',
  gap: 16,
  alignContent: 'start',
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
};

const headerPlayerNameStyle: CSSProperties = {
  margin: 0,
  color: '#f7efe0',
  fontSize: '1.05rem',
  fontWeight: 400,
  fontFamily: 'Georgia, serif',
  letterSpacing: '0.02em',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  maxWidth: 'min(48vw, 200px)',
};

const playerMetaStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.82)',
  fontSize: '0.9rem',
};

const sectionTitleStyle: CSSProperties = {
  margin: '4px 0 0',
  color: '#ffcc66',
  fontSize: '0.92rem',
  fontWeight: 400,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
};

const currentSlotsStyle: CSSProperties = {
  display: 'grid',
  gap: 10,
};

const slotCardStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '104px minmax(0, 1fr) auto',
  gap: 14,
  alignItems: 'center',
  padding: '12px 14px',
  ...simpleFrameStyle({ background: 'rgba(8, 5, 4, 0.55)', opacity: 0.5 }),
};

const emptySlotStyle: CSSProperties = {
  ...slotCardStyle,
  ...simpleFrameVariant({ background: 'rgba(8, 5, 4, 0.55)', opacity: 0.28 }),
};

const slotPortraitStyle: CSSProperties = {
  width: 104,
  height: 124,
  flexShrink: 0,
};

const slotDetailsStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: 6,
  minWidth: 0,
};

const slotNameStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.05rem',
  fontFamily: 'Breathe Fire, Georgia, serif',
  lineHeight: 1.2,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const slotRaceRoleStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.78)',
  fontSize: '0.84rem',
  lineHeight: 1.35,
  letterSpacing: '0.04em',
};

const slotLevelStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.82)',
  fontSize: '0.9rem',
  lineHeight: 1.35,
};

const titleSelectWrapStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
  justifyItems: 'end',
  alignSelf: 'stretch',
  justifyContent: 'center',
};

const titleSelectLabelStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(255, 204, 102, 0.72)',
  fontSize: '0.72rem',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
};

const titleSelectStyle: CSSProperties = {
  // The button around the framed dropdown (FramedSelect draws the frame).
  width: '100%',
  minWidth: 96,
  maxWidth: 132,
};

const emptySlotPortraitStyle: CSSProperties = {
  ...slotPortraitStyle,
  ...simpleFrameStyle({ background: 'rgba(8, 5, 4, 0.35)', opacity: 0.5, scale: 0.8 }),
};

const emptySlotLabelStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.45)',
  fontSize: '0.9rem',
};

const diceGridStyle: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 10,
};

const diceButtonBaseStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
  justifyItems: 'center',
  padding: 8,
  ...simpleFrameStyle({ background: 'rgba(8, 5, 4, 0.55)', opacity: 0.5 }),
  cursor: 'pointer',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
};

const diceButtonSelectedStyle: CSSProperties = {
  ...simpleFrameVariant({ background: 'rgba(8, 5, 4, 0.55)', opacity: 1, color: '#ffcc66' }),
};

const dicePreviewStyle: CSSProperties = {
  width: 56,
  height: 56,
  objectFit: 'contain',
};

const diceLabelStyle: CSSProperties = {
  margin: 0,
  fontSize: '0.72rem',
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  color: 'rgba(247, 239, 224, 0.82)',
};

const diceAddPanelButtonStyle: CSSProperties = {
  padding: 0,
};

const diceAddButtonVisualStyle: CSSProperties = {
  display: 'grid',
  gap: 6,
  justifyItems: 'center',
  padding: 8,
  ...simpleFrameStyle({ background: 'rgba(8, 5, 4, 0.55)', opacity: 0.59 }),
  color: '#ffcc66',
  minWidth: 72,
  boxSizing: 'border-box',
  fontFamily: 'Georgia, serif',
};

const diceAddIconStyle: CSSProperties = {
  width: 56,
  height: 56,
  display: 'grid',
  placeItems: 'center',
  fontSize: '1.75rem',
  lineHeight: 1,
};

const fameListStyle: CSSProperties = {
  display: 'grid',
  gap: 10,
};

const fameCardStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '56px minmax(0, 1fr)',
  gap: 10,
  alignItems: 'center',
  padding: '10px 12px',
  ...simpleFrameStyle({ background: 'rgba(24, 8, 6, 0.62)', color: 'rgb(180, 90, 70)', opacity: 0.5 }),
};

const famePortraitStyle: CSSProperties = {
  width: 56,
  height: 64,
};

const fameNameStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '0.98rem',
  fontFamily: 'Breathe Fire, Georgia, serif',
};

const fameMetaStyle: CSSProperties = {
  margin: '4px 0 0',
  color: 'rgba(247, 239, 224, 0.82)',
  fontSize: '0.84rem',
  lineHeight: 1.4,
};

const fameDateStyle: CSSProperties = {
  margin: '2px 0 0',
  color: 'rgba(247, 239, 224, 0.62)',
  fontSize: '0.8rem',
  lineHeight: 1.35,
};

const messageStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.78)',
  fontSize: '0.9rem',
};

const errorMessageStyle: CSSProperties = {
  ...messageStyle,
  color: '#ffb4a8',
};

function formatProfileDate(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return 'Unknown';
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(timestamp));
}

function CurrentAvatarSlot({
  avatar,
  titleSavePending,
  unlockedTitles,
  onTitleChange,
}: {
  avatar: PlayerProfileAvatarDto;
  titleSavePending: boolean;
  unlockedTitles: UnlockedTitleOptionDto[];
  onTitleChange: (avatarId: string, displayTitle: string | null) => void;
}) {
  const selectedTitle = avatar.displayTitle ?? '';
  const hasCurrentTitle = selectedTitle.length > 0;
  const currentTitleListed = !hasCurrentTitle
    || unlockedTitles.some((option) => option.title === selectedTitle);

  return (
    <article style={slotCardStyle}>
      <div style={slotPortraitStyle}>
        <AvatarPortraitStack frame={avatar.frame} portrait={avatar.portrait} />
      </div>
      <div style={slotDetailsStyle}>
        <p style={slotNameStyle}>{formatAvatarDisplayName(avatar)}</p>
        <p style={slotRaceRoleStyle}>
          {avatar.race} {avatar.role}
        </p>
        <p style={slotLevelStyle}>Level {avatar.level}</p>
      </div>
      <div style={titleSelectWrapStyle}>
        <span style={titleSelectLabelStyle}>Title</span>
        <FramedSelect
          ariaLabel={`Select title for ${avatar.name}`}
          disabled={titleSavePending}
          onChange={(nextTitle) => {
            onTitleChange(avatar.id, nextTitle.length > 0 ? nextTitle : null);
          }}
          options={[
            { value: '', label: 'No title' },
            ...(!currentTitleListed && hasCurrentTitle ? [{ value: selectedTitle, label: selectedTitle }] : []),
            ...unlockedTitles.map((option) => ({ value: option.title, label: option.title })),
          ]}
          style={titleSelectStyle}
          value={currentTitleListed || hasCurrentTitle ? selectedTitle : ''}
        />
      </div>
    </article>
  );
}

function EmptyAvatarSlot() {
  return (
    <article style={emptySlotStyle}>
      <div aria-hidden="true" style={emptySlotPortraitStyle} />
      <div style={slotDetailsStyle}>
        <p style={emptySlotLabelStyle}>Empty slot</p>
      </div>
    </article>
  );
}

function WallOfFameCard({ entry }: { entry: WallOfFameEntryDto }) {
  const encounterLabel = entry.encountersPlayed === 1 ? 'encounter' : 'encounters';

  return (
    <article style={fameCardStyle}>
      <div style={famePortraitStyle}>
        <AvatarPortraitStack frame={entry.frame} portrait={entry.portrait} />
      </div>
      <div>
        <p style={fameNameStyle}>{entry.name}</p>
        <p style={fameMetaStyle}>
          Level {entry.level} · {entry.encountersPlayed} {encounterLabel} · Deceased
        </p>
        <p style={fameDateStyle}>Fallen {formatProfileDate(entry.diedAt)}</p>
      </div>
    </article>
  );
}

export function PlayerProfileOverlay({
  fallbackPlayerName,
  onAvatarsChanged,
  onClose,
  onContentUnlocked,
  open,
  playerId,
}: {
  fallbackPlayerName: string;
  onAvatarsChanged?: () => void;
  onClose: () => void;
  onContentUnlocked?: () => void;
  open: boolean;
  playerId: string;
}) {
  const [visible, setVisible] = useState(false);
  const [profile, setProfile] = useState<PlayerProfileResponse | null>(null);
  const [loadPending, setLoadPending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [titleSaveError, setTitleSaveError] = useState<string | null>(null);
  const [titleSavePendingId, setTitleSavePendingId] = useState<string | null>(null);
  const [diceSavePending, setDiceSavePending] = useState(false);
  const [diceSaveError, setDiceSaveError] = useState<string | null>(null);
  const [diceShopOpen, setDiceShopOpen] = useState(false);

  const refreshProfile = useCallback(async (): Promise<void> => {
    setLoadPending(true);

    try {
      const response = await fetchPlayerProfile();
      setProfile(response);
      setLoadError(null);
    } catch (error) {
      setProfile(null);
      setLoadError(error instanceof Error ? error.message : 'Could not load profile');
    } finally {
      setLoadPending(false);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setVisible(false);
      setProfile(null);
      setLoadError(null);
      setTitleSaveError(null);
      setTitleSavePendingId(null);
      setDiceSavePending(false);
      setDiceSaveError(null);
      setDiceShopOpen(false);
      setLoadPending(false);
      return;
    }

    // Shown once the pictures inside are loaded; the opening button pulses meanwhile.
    const cancelReveal = revealMenuWhenReady(
      'nav:Profile',
      () => document.querySelector('[data-morkahja-menu="profile"]'),
      () => {
        setVisible(true);
      },
    );

    return () => {
      cancelReveal();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    void refreshProfile();
  }, [open, refreshProfile]);

  const currentSlots = useMemo(
    () => Array.from({ length: 3 }, (_, index) => profile?.avatars[index] ?? null),
    [profile?.avatars],
  );

  const unlockedTitles = profile?.unlockedTitles ?? [];
  const unlockedDiceIds = profile?.unlockedDiceIds ?? [];
  const selectedDiceId = profile?.selectedDiceId ?? 'a';
  const unlockedDiceCatalog = DICE_CATALOG.filter((entry) => (
    unlockedDiceIds.includes(entry.id)
  ));
  // The founder die is never sold alone, so it doesn't count here.
  const canUnlockMoreDice = SOLD_DICE_IDS.some((id) => !unlockedDiceIds.includes(id));

  async function handleDiceSelect(diceId: DiceId): Promise<void> {
    if (diceSavePending || diceId === selectedDiceId) {
      return;
    }

    setDiceSavePending(true);
    setDiceSaveError(null);
    playSfx(DEFAULT_BUTTON_SOUND);

    try {
      const result = await selectDice(diceId);

      setProfile((current) => {
        if (!current) {
          return current;
        }

        return {
          ...current,
          selectedDiceId: result.selectedDiceId,
          unlockedDiceIds: result.unlockedDiceIds,
        };
      });
    } catch (error) {
      setDiceSaveError(
        error instanceof Error ? error.message : 'Could not update selected die',
      );
    } finally {
      setDiceSavePending(false);
    }
  }

  async function handleTitleChange(
    avatarId: string,
    displayTitle: string | null,
  ): Promise<void> {
    setTitleSavePendingId(avatarId);
    setTitleSaveError(null);
    playSfx(DEFAULT_BUTTON_SOUND);

    try {
      const result = await setAvatarDisplayTitle(avatarId, displayTitle);

      setProfile((current) => {
        if (!current) {
          return current;
        }

        return {
          ...current,
          avatars: current.avatars.map((avatar) => (
            avatar.id === avatarId
              ? {
                  ...avatar,
                  displayTitle: result.avatar.displayTitle ?? null,
                }
              : avatar
          )),
        };
      });
      onAvatarsChanged?.();
    } catch (error) {
      setTitleSaveError(
        error instanceof Error ? error.message : 'Could not update avatar title',
      );
    } finally {
      setTitleSavePendingId(null);
    }
  }

  if (!open) {
    return null;
  }

  const displayName = profile?.playerName?.trim() || fallbackPlayerName.trim() || 'Adventurer';

  return (
    <>
    <div
      data-morkahja-menu="profile"
      aria-label="Player profile"
      onClick={onClose}
      role="presentation"
      {...protectedOverlaySurfaceProps}
      style={{
        ...backdropStyle,
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <section
        aria-labelledby="player-profile-overlay-title"
        onClick={(event) => {
          event.stopPropagation();
        }}
        {...protectedOverlaySurfaceProps}
        style={framedStyle(panelStyle)}
      >
        <LineFrame background={panelStyle.background} />
        <header style={headerStyle}>
          <div style={titleGroupStyle}>
            <h2 id="player-profile-overlay-title" style={titleStyle}>
              PROFILE
            </h2>
            <p aria-label={`Player name: ${displayName}`} style={headerPlayerNameStyle}>
              {displayName}
            </p>
          </div>
          <ClosePanelButton onClose={onClose} pressKey="profile-close" />
        </header>
        <div data-player-profile-scroll="" style={bodyStyle}>
          <style>
            {'[data-player-profile-scroll]::-webkit-scrollbar { display: none; }'}
          </style>
          <p style={playerMetaStyle}>
            Joined {profile ? formatProfileDate(profile.joinedAt) : '…'}
          </p>
          {loadError ? <p style={errorMessageStyle}>{loadError}</p> : null}
          {titleSaveError ? <p style={errorMessageStyle}>{titleSaveError}</p> : null}
          {diceSaveError ? <p style={errorMessageStyle}>{diceSaveError}</p> : null}
          {loadPending && !profile ? (
            <p style={messageStyle}>Loading profile…</p>
          ) : (
            <>
              <div>
                <h3 style={sectionTitleStyle}>Current avatars</h3>
                <div style={currentSlotsStyle}>
                  {currentSlots.map((avatar, index) => (
                    avatar ? (
                      <CurrentAvatarSlot
                        avatar={avatar}
                        key={avatar.id}
                        onTitleChange={(avatarId, displayTitle) => {
                          void handleTitleChange(avatarId, displayTitle);
                        }}
                        titleSavePending={titleSavePendingId === avatar.id}
                        unlockedTitles={unlockedTitles}
                      />
                    ) : (
                      <EmptyAvatarSlot key={`empty-slot-${index}`} />
                    )
                  ))}
                </div>
              </div>
              <div>
                <h3 style={sectionTitleStyle}>Dice</h3>
                {unlockedDiceCatalog.length === 0 ? (
                  <p style={messageStyle}>No dice unlocked yet.</p>
                ) : null}
                <div style={diceGridStyle}>
                  {unlockedDiceCatalog.map((entry) => {
                    const selected = entry.id === selectedDiceId;

                    return (
                      <button
                        aria-label={`Use ${entry.label}`}
                        aria-pressed={selected}
                        disabled={diceSavePending}
                        key={entry.id}
                        onClick={() => {
                          void handleDiceSelect(entry.id);
                        }}
                        style={{
                          ...diceButtonBaseStyle,
                          ...(selected ? diceButtonSelectedStyle : {}),
                          opacity: diceSavePending && !selected ? 0.7 : 1,
                        }}
                        type="button"
                      >
                        <img
                          alt=""
                          aria-hidden="true"
                          {...protectedImageProps}
                          src={assetUrl(entry.assetPath)}
                          style={dicePreviewStyle}
                        />
                        <span style={diceLabelStyle}>{entry.label}</span>
                      </button>
                    );
                  })}
                  {canUnlockMoreDice ? (
                    <PanelButton
                      aria-label="Unlock more dice"
                      onClick={() => {
                        playSfx(DEFAULT_BUTTON_SOUND);
                        setDiceShopOpen(true);
                      }}
                      pressKey="profile-open-dice-shop"
                      style={diceAddPanelButtonStyle}
                      visualStyle={diceAddButtonVisualStyle}
                    >
                      <span style={diceAddIconStyle}>+</span>
                      <span style={diceLabelStyle}>Add</span>
                    </PanelButton>
                  ) : null}
                </div>
              </div>
              <div>
                <h3 style={sectionTitleStyle}>Hall of Fame</h3>
                {(profile?.wallOfFame ?? []).length === 0 ? (
                  <p style={messageStyle}>No fallen avatars yet.</p>
                ) : (
                  <div style={fameListStyle}>
                    {(profile?.wallOfFame ?? []).map((entry) => (
                      <WallOfFameCard entry={entry} key={entry.id} />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
    <DiceShopOverlay
      onClose={() => {
        setDiceShopOpen(false);
      }}
      onContentUnlocked={onContentUnlocked}
      onPlayerUpdated={() => {
        void refreshProfile();
      }}
      open={diceShopOpen}
      playerId={playerId}
    />
    </>
  );
}

export default PlayerProfileOverlay;
