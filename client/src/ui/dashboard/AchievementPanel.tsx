import type { CSSProperties } from 'react';
import HelpTip from '../common/HelpTip.js';
import type {
  AchievementProgressDto,
  DailyRewardStatusDto,
} from '@shared/contracts';
import {
  protectedImageProps,
  protectedOverlaySurfaceProps,
  protectedOverlayTextStyle,
} from '../protectedImage.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';
import { assetUrl } from '../../assetUrl.js';
import { simpleFrameClipPath, simpleFrameStyle } from '../common/simpleFrame.js';

const GEMS_ICON = assetUrl('/UI/03_DASHBOARD/im_gems.webp');

const panelBodyStyle: CSSProperties = {
  display: 'grid',
  gap: 14,
  ...protectedOverlayTextStyle,
};

const achievementCardStyle: CSSProperties = {
  display: 'grid',
  gap: 12,
  padding: '14px 12px',
  ...simpleFrameStyle({ background: 'rgba(18, 10, 7, 0.72)', opacity: 0.5 }),
  ...protectedOverlayTextStyle,
};

const iconStackStyle: CSSProperties = {
  position: 'relative',
  width: 72,
  height: 72,
  margin: '0 auto',
};

const baseIconStyle: CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  filter: 'drop-shadow(0 0 12px rgba(255, 204, 102, 0.45))',
};

const rankOverlayStyle: CSSProperties = {
  position: 'absolute',
  left: '50%',
  top: '50%',
  width: 'calc(100% + 10px)',
  height: 'calc(100% + 10px)',
  transform: 'translate(-50%, -50%)',
  objectFit: 'contain',
  filter: 'drop-shadow(0 0 12px rgba(255, 204, 102, 0.45)) drop-shadow(0 4px 8px rgba(0, 0, 0, 0.65))',
};

const achievementTitleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.2rem',
  textAlign: 'center',
  fontFamily: 'Breathe Fire, Georgia, serif',
  letterSpacing: '0.05em',
};

const achievementTextStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.88)',
  fontSize: '0.92rem',
  lineHeight: 1.4,
  textAlign: 'center',
};

const progressTrackStyle: CSSProperties = {
  // A small frame with cut corners (Babuni's direction), the fill inside it.
  height: 16,
  boxSizing: 'border-box',
  padding: 3,
  ...simpleFrameStyle({ background: 'rgba(40, 24, 10, 0.7)', opacity: 0.85, scale: 0.55 }),
  overflow: 'hidden',
};

const progressFillStyle: CSSProperties = {
  height: '100%',
  clipPath: simpleFrameClipPath(1, 3),
  background: 'linear-gradient(90deg, rgba(255, 140, 72, 0.95), rgba(255, 204, 102, 0.98))',
  boxShadow: '0 0 10px rgba(255, 204, 102, 0.55)',
  transition: 'width 420ms ease',
};

const progressLabelStyle: CSSProperties = {
  margin: 0,
  color: 'rgba(247, 239, 224, 0.72)',
  fontSize: '0.78rem',
  textAlign: 'center',
  letterSpacing: '0.04em',
};

const dailyRewardCardStyle: CSSProperties = {
  ...achievementCardStyle,
  gap: 10,
};

const dailyRewardHeadingStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  flexWrap: 'wrap',
};

const dailyRewardTitleStyle: CSSProperties = {
  ...achievementTitleStyle,
  textAlign: 'left',
};

const dailyRewardGemsStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  margin: 0,
  color: '#ffcc66',
  fontSize: '1rem',
  fontWeight: 700,
  fontFamily: 'Georgia, serif',
  letterSpacing: '0.03em',
  textShadow: '0 0 8px rgba(255, 204, 102, 0.45), 0 2px 6px rgba(0, 0, 0, 0.85)',
};

const dailyRewardGemsIconStyle: CSSProperties = {
  width: 28,
  height: 28,
  objectFit: 'contain',
  filter: 'drop-shadow(0 0 8px rgba(255, 204, 102, 0.55)) drop-shadow(0 4px 6px rgba(0, 0, 0, 0.45))',
};

const claimButtonStyle: CSSProperties = {
  minHeight: 36,
  ...simpleFrameStyle({ background: 'rgba(51, 0, 0, 0.82)', opacity: 0.94 }),
  color: '#ffcc66',
  cursor: 'pointer',
  fontFamily: 'Georgia, serif',
  fontSize: '0.95rem',
};

const claimButtonDisabledStyle: CSSProperties = {
  ...claimButtonStyle,
  opacity: 0.5,
  cursor: 'default',
};

function progressLabel(achievement: AchievementProgressDto): string {
  if (achievement.achievementId === 'firestarter') {
    if (achievement.bandEnd === null) {
      return `${achievement.progress} combined levels — max rank reached`;
    }

    if (achievement.rank >= 2) {
      return `${achievement.progress} / ${achievement.bandEnd} combined levels`;
    }

    return `${achievement.progress} / ${achievement.bandEnd} avatars`;
  }

  if (
    achievement.achievementId === 'combatant'
    || achievement.achievementId === 'trickster'
    || achievement.achievementId === 'helper'
    || achievement.achievementId === 'envoy'
  ) {
    const label = achievement.achievementId === 'combatant'
      ? 'combat encounters'
      : achievement.achievementId === 'trickster'
        ? 'trick encounters'
        : achievement.achievementId === 'envoy'
          ? 'social encounters'
          : 'help encounters';

    if (achievement.bandEnd === null) {
      return `${achievement.progress} ${label} — max rank reached`;
    }

    return `${achievement.progress} / ${achievement.bandEnd} ${label}`;
  }

  if (achievement.achievementId === 'blessed') {
    if (achievement.bandEnd === null) {
      return `${achievement.progress} lucky rolls — max rank reached`;
    }

    return `${achievement.progress} / ${achievement.bandEnd} lucky rolls`;
  }

  if (achievement.achievementId === 'contributor') {
    if (achievement.bandEnd === null) {
      return `${achievement.progress} gems donated — max rank reached`;
    }

    return `${achievement.progress} / ${achievement.bandEnd} gems donated`;
  }

  if (achievement.achievementId === 'homecoming') {
    // The bar counts one avatar's encounters toward its homeland (Babuni, 2026-11-26).
    if (achievement.bandEnd === null) {
      return 'Every homeland reached';
    }

    const earned = achievement.rank > 0 ? ` · ${achievement.rank} of 3 homelands` : '';
    return `${achievement.progress} / ${achievement.bandEnd} encounters with one avatar${earned}`;
  }

  if (achievement.achievementId === 'spiritguide') {
    if (achievement.bandEnd === null) {
      return `${achievement.progress} soul-links — max rank reached`;
    }

    return `${achievement.progress} / ${achievement.bandEnd} soul-links`;
  }

  if (achievement.achievementId === 'alpha_player') {
    // Once sealed, the earned rank is the player's highest (D-090).
    if (achievement.globallyLocked) {
      return `Completed — ${achievement.title}`;
    }

    if (achievement.bandEnd === null) {
      return `${achievement.progress} points — max rank reached`;
    }

    const places = typeof achievement.legendbornPlacesLeft === 'number'
      ? ` · ${achievement.legendbornPlacesLeft} of 100 Legendborn places left`
      : '';
    return `${achievement.progress} / ${achievement.bandEnd} points${places}`;
  }

  if (achievement.bandEnd === null) {
    return `${achievement.progress} encounters — max rank reached`;
  }

  return `${achievement.progress} / ${achievement.bandEnd} encounters`;
}

/** How Alpha Player is earned and what it is worth (Babuni, D-068 and D-090), behind the card's "?". */
function alphaPlayerHelpText(achievement: AchievementProgressDto): string {
  if (achievement.globallyLocked) {
    return `Your rank adds ${achievement.rank * 20} gems whenever you claim the Hearth Blessing. It stays yours forever.`;
  }
  return 'Earn points through avatar level-ups (+1), deaths (+1), completed soul-link gifts (+5) and new ranks in other achievements (+1). '
    + 'Ranks at 20, 40, 80 and 160 points. Every rank adds 20 gems whenever you claim the Hearth Blessing. '
    + `Only the first 100 adventurers become Legendborn, with 80 gems per claim; ${achievement.legendbornPlacesLeft ?? 100} places are left. `
    + 'When the hundredth rises, the achievement is sealed. Every rank earned before that remains yours forever.';
}

const titleRowStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: 8,
};

function AchievementCard({ achievement }: { achievement: AchievementProgressDto }) {
  const progressPercent = Math.round((achievement.progressInBand ?? 0) * 100);

  return (
    <article {...protectedOverlaySurfaceProps} style={achievementCardStyle}>
      <div style={iconStackStyle}>
        <img
          alt=""
          aria-hidden="true"
          {...protectedImageProps}
          src={assetUrl(achievement.baseIconUrl)}
          style={baseIconStyle}
        />
        {achievement.rankOverlayUrl ? (
          <img
            alt=""
            aria-hidden="true"
            {...protectedImageProps}
            src={assetUrl(achievement.rankOverlayUrl)}
            style={rankOverlayStyle}
          />
        ) : null}
      </div>
      <div style={titleRowStyle}>
        <h3 style={achievementTitleStyle}>
          {achievement.chainTitle && achievement.rank <= 0
            ? achievement.chainTitle
            : achievement.title}
        </h3>
        {achievement.achievementId === 'alpha_player' ? (
          <HelpTip label="About Alpha Player" text={alphaPlayerHelpText(achievement)} />
        ) : null}
      </div>
      <p style={achievementTextStyle}>
        {achievement.text}
      </p>
      <div
        aria-label={achievement.bandEnd === null ? 'Completed' : 'Progress toward next rank'}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={progressPercent}
        role="progressbar"
        style={progressTrackStyle}
      >
        <div
          style={{
            ...progressFillStyle,
            width: `${progressPercent}%`,
          }}
        />
      </div>
      <p style={progressLabelStyle}>{progressLabel(achievement)}</p>
    </article>
  );
}

function DailyRewardCard({
  claimPending,
  dailyReward,
  onClaim,
}: {
  claimPending: boolean;
  dailyReward: DailyRewardStatusDto;
  onClaim: () => void;
}) {
  const canClaim = dailyReward.claimable && !claimPending;

  const gemReward = dailyReward.gemReward;

  return (
    <section style={dailyRewardCardStyle}>
      <div style={dailyRewardHeadingStyle}>
        <h3 style={dailyRewardTitleStyle}>Hearth Blessing</h3>
        <p aria-label={`${gemReward} yellow red gems per claim`} style={dailyRewardGemsStyle}>
          <img
            alt=""
            aria-hidden="true"
            {...protectedImageProps}
            src={GEMS_ICON}
            style={dailyRewardGemsIconStyle}
          />
          <span>{gemReward}</span>
        </p>
      </div>
      <p style={progressLabelStyle}>
        {dailyReward.encountersPlayed}/{dailyReward.encountersRequired} encounters toward Hearth Blessing
        {dailyReward.claimedToday ? ' — claimed' : ''}
      </p>
      <button
        disabled={!canClaim}
        onClick={() => {
          if (!canClaim) {
            return;
          }

          playSfx(DEFAULT_BUTTON_SOUND);
          onClaim();
        }}
        style={canClaim ? claimButtonStyle : claimButtonDisabledStyle}
        type="button"
      >
        {claimPending
          ? 'Claiming…'
          : dailyReward.claimedToday
            ? 'Claimed today'
            : dailyReward.claimable
              ? `Claim Hearth Blessing (${dailyReward.gemReward} gem${dailyReward.gemReward === 1 ? '' : 's'})`
              : 'Hearth Blessing not ready yet'}
      </button>
    </section>
  );
}

function isRenderableAchievement(
  achievement: AchievementProgressDto | null | undefined,
): achievement is AchievementProgressDto {
  return Boolean(
    achievement
    && typeof achievement.achievementId === 'string'
    && typeof achievement.baseIconUrl === 'string',
  );
}

export function AchievementPanel({
  achievements,
  claimPending,
  dailyReward,
  onClaimDailyReward,
}: {
  achievements: AchievementProgressDto[];
  claimPending: boolean;
  dailyReward: DailyRewardStatusDto | null;
  onClaimDailyReward: () => void;
}) {
  const visibleAchievements = Array.isArray(achievements)
    ? achievements.filter(isRenderableAchievement)
    : [];

  return (
    <div {...protectedOverlaySurfaceProps} style={panelBodyStyle}>
      {visibleAchievements.map((achievement) => (
        <AchievementCard achievement={achievement} key={achievement.achievementId} />
      ))}
      {dailyReward ? (
        <DailyRewardCard
          claimPending={claimPending}
          dailyReward={dailyReward}
          onClaim={onClaimDailyReward}
        />
      ) : null}
    </div>
  );
}

export default AchievementPanel;
