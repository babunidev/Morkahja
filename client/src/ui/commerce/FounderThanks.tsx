import { type CSSProperties } from 'react';
import { FOUNDER_DICE_ID, diceButtonAssetPath } from '@shared/diceCatalog.js';
import { FOUNDER_FRAME_FILE } from '@shared/founder.js';
import { assetUrl } from '../../assetUrl.js';
import { ClosePanelButton } from '../common/ClosePanelButton.js';
import { LineFrame, framedStyle } from '../common/LineFrame.js';
import { protectedImageProps, protectedOverlayTextStyle } from '../protectedImage.js';

const backdropStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 24,
  display: 'grid',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  background: 'rgba(8, 4, 2, 0.72)',
};

const panelStyle: CSSProperties = {
  ...protectedOverlayTextStyle,
  boxSizing: 'border-box',
  width: 'min(100%, 476px)',
  maxHeight: '100%',
  overflowY: 'auto',
  display: 'grid',
  justifyItems: 'center',
  gap: 18,
  padding: '30px 28px 26px',
  background: 'rgba(12, 7, 5, 0.94)',
  color: '#f7efe0',
  fontFamily: 'Georgia, serif',
  textAlign: 'center',
};

const picturesStyle: CSSProperties = { display: 'grid', placeItems: 'center', width: 176, height: 176 };
const frameImageStyle: CSSProperties = { gridArea: '1 / 1', width: 176, height: 176, objectFit: 'contain' };
const dieImageStyle: CSSProperties = { gridArea: '1 / 1', width: 96, height: 96, objectFit: 'contain' };

const titleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontFamily: 'Breathe Fire, Georgia, serif',
  fontSize: '1.9rem',
  fontWeight: 400,
  letterSpacing: '0.04em',
  lineHeight: 1.2,
};

const textStyle: CSSProperties = { margin: 0, fontSize: '1.2rem', lineHeight: 1.5 };

/**
 * Babuni's thank you after buying the founder package. It stays until closed.
 * It can appear before the package is granted, so it doesn't say what is unlocked.
 */
export function FounderThanks({ onClose }: { onClose: () => void }) {
  return (
    <div role="presentation" style={backdropStyle}>
      <section
        aria-labelledby="founder-thanks-title"
        aria-modal="true"
        data-founder-thanks=""
        role="dialog"
        style={framedStyle(panelStyle)}
      >
        <LineFrame background={panelStyle.background} />
        <div style={picturesStyle}>
          <img alt="" {...protectedImageProps} src={assetUrl(`/UI/02_AvatarCreation/Frames/${FOUNDER_FRAME_FILE}`)} style={frameImageStyle} />
          <img alt="" {...protectedImageProps} src={assetUrl(diceButtonAssetPath(FOUNDER_DICE_ID))} style={dieImageStyle} />
        </div>
        <h2 id="founder-thanks-title" style={titleStyle}>Thank you, founder!</h2>
        <p style={textStyle}>
          You are helping me bring Morkahja to life. With your support I can create so much more for this world.
          Thank you from the bottom of my heart!
        </p>
        <p style={{ ...textStyle, color: '#ffcc66' }}>— Babuni</p>
        <ClosePanelButton onClose={onClose} pressKey="founder-thanks-close" />
      </section>
    </div>
  );
}

export default FounderThanks;
