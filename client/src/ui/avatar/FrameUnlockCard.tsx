import { useState, type CSSProperties } from 'react';
import { portraitIdFromFile } from '@shared/avatarEdit.js';
import { editAvatarLook, type PersistedAvatar } from '../../api/http.js';
import { userFacingApiErrorMessage } from '../../api/httpErrorMessage.js';
import { assetUrl } from '../../assetUrl.js';
import { LineFrame, framedStyle } from '../common/LineFrame.js';
import { WordButton } from '../common/WordButton.js';
import { protectedImageProps, protectedOverlaySurfaceProps, protectedOverlayTextStyle } from '../protectedImage.js';
import AvatarPortraitStack from './AvatarPortraitStack.js';
import type { FrameRecord } from './avatarFrameList.js';

const backdropStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 30,
  display: 'grid',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  background: 'rgba(8, 4, 2, 0.8)',
};

const panelStyle: CSSProperties = {
  ...protectedOverlayTextStyle,
  boxSizing: 'border-box',
  width: 'min(100%, 456px)',
  maxHeight: '100%',
  overflowY: 'auto',
  display: 'grid',
  justifyItems: 'center',
  gap: 14,
  padding: '28px 24px 24px',
  background: 'rgba(12, 7, 5, 0.95)',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
  textAlign: 'center',
};

const headingStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: '1.7rem',
  fontWeight: 400,
  letterSpacing: '0.04em',
  lineHeight: 1.2,
};

const nameStyle: CSSProperties = { ...headingStyle, fontSize: '1.3rem' };
const pictureStyle: CSSProperties = { width: 'min(64vw, 40vh, 280px)', aspectRatio: '1 / 1' };
const textStyle: CSSProperties = { margin: 0, fontSize: '1.05rem', lineHeight: 1.45 };
const buttonsStyle: CSSProperties = { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: 4 };

/** `alpha_player` → "Alpha Player". */
function achievementName(id: string): string {
  return id.split('_').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

/**
 * "New Frame Unlocked" (D-091): one achievement frame, with the avatar played
 * last inside it. A frame waiting here has its free equip left; equipping it
 * answers the screen on the server, Continue keeps the free equip for later.
 */
export function FrameUnlockCard({ frame, avatar, onEquipped, onContinue }: {
  frame: FrameRecord;
  avatar: PersistedAvatar | null;
  onEquipped: (avatar: PersistedAvatar) => void;
  onContinue: () => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = `frame_${frame.frameID}.webp`;
  const portraitId = portraitIdFromFile(avatar?.portrait);

  async function equip(target: PersistedAvatar, portrait: number): Promise<void> {
    setPending(true);
    setError(null);
    try {
      await editAvatarLook(target.id, { portraitId: portrait, frameId: frame.frameID, name: target.name }, 0);
      onEquipped({ ...target, frame: file });
    } catch (caught) {
      setError(userFacingApiErrorMessage(caught, 'Could not equip the frame.'));
      setPending(false);
    }
  }

  return (
    <div role="presentation" {...protectedOverlaySurfaceProps} style={backdropStyle}>
      <section
        aria-labelledby="frame-unlock-title"
        aria-modal="true"
        data-frame-unlock={frame.frameID}
        role="dialog"
        {...protectedOverlaySurfaceProps}
        style={framedStyle(panelStyle)}
      >
        <LineFrame background={panelStyle.background} />
        <h2 id="frame-unlock-title" style={headingStyle}>New Frame Unlocked</h2>
        <div style={pictureStyle}>
          {avatar ? (
            <AvatarPortraitStack frame={file} portrait={avatar.portrait} />
          ) : (
            <img
              alt=""
              {...protectedImageProps}
              src={assetUrl(`/UI/02_AvatarCreation/Frames/${file}`)}
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          )}
        </div>
        {frame.frameName ? <h3 style={nameStyle}>{frame.frameName}</h3> : null}
        <p style={textStyle}>
          Awarded for reaching the highest rank of {achievementName(frame.frameAchievement ?? '')}.
        </p>
        {error ? <p role="alert" style={{ ...textStyle, color: '#ffb0a8' }}>{error}</p> : null}
        <div style={buttonsStyle}>
          {avatar && portraitId !== null && avatar.frame !== file ? (
            <WordButton
              disabled={pending}
              onClick={() => void equip(avatar, portraitId)}
              pressKey={`frame-unlock-equip-${frame.frameID}`}
              word="Equip — free"
            />
          ) : null}
          <WordButton
            disabled={pending}
            onClick={onContinue}
            pressKey={`frame-unlock-continue-${frame.frameID}`}
            word="Continue"
          />
        </div>
      </section>
    </div>
  );
}

export default FrameUnlockCard;
