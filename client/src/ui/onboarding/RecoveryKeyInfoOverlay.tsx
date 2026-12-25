import { useEffect, useState, type CSSProperties } from 'react';
import { ClosePanelButton } from '../common/ClosePanelButton.js';
import { PanelButton } from '../common/PanelButton.js';
import { simpleFrameStyle } from '../common/simpleFrame.js';
import {
  protectedOverlaySurfaceProps,
  protectedOverlayTextStyle,
} from '../protectedImage.js';
import { LineFrame, framedStyle } from '../common/LineFrame.js';

const OVERLAY_FADE_MS = 300;

const backdropStyle: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 12,
  display: 'grid',
  placeItems: 'center',
  padding: 'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))',
  background: 'rgba(8, 4, 2, 0.72)',
  transition: `opacity ${OVERLAY_FADE_MS}ms ease`,
  pointerEvents: 'auto',
};

const panelStyle: CSSProperties = {
  // Padding included, so the panel fits inside a phone screen.
  width: 'min(100%, 520px)',
  maxHeight: '100%',
  display: 'grid',
  gridTemplateRows: 'auto minmax(0, 1fr) auto',
  gap: 12,
  padding: '20px 18px 16px',
  border: '1px solid rgba(255, 204, 102, 0.62)',
  borderRadius: 14,
  background: 'rgba(12, 7, 5, 0.94)',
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

const titleStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.35rem',
  fontWeight: 400,
  fontFamily: 'Breathe Fire, Georgia, serif',
  letterSpacing: '0.06em',
  lineHeight: 1.2,
};

const bodyStyle: CSSProperties = {
  display: 'grid',
  gap: 12,
  margin: 0,
  padding: 0,
  color: 'rgba(247, 239, 224, 0.94)',
  fontSize: '1.08rem',
  lineHeight: 1.5,
  textAlign: 'center',
  overflowY: 'auto',
};

const paragraphStyle: CSSProperties = {
  margin: 0,
};

const importantStyle: CSSProperties = {
  color: '#ffcc66',
  fontWeight: 700,
  textDecoration: 'underline',
  textDecorationThickness: 2,
  textUnderlineOffset: 3,
};

const fileNameStyle: CSSProperties = {
  display: 'block',
  margin: '6px 0 0',
  color: '#ffcc66',
  fontWeight: 700,
  fontSize: '1.15rem',
  wordBreak: 'break-word',
};

const understandButtonVisualStyle: CSSProperties = {
  minHeight: 48,
  minWidth: 200,
  padding: '10px 24px',
  ...simpleFrameStyle({ background: 'rgba(51, 0, 0, 0.82)', opacity: 0.91 }),
  color: '#ffcc66',
  fontFamily: 'Georgia, serif',
  fontSize: '1.05rem',
  letterSpacing: '0.03em',
  boxSizing: 'border-box',
};

const footerStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  paddingTop: 4,
};

export function RecoveryKeyInfoOverlay({
  onClose,
  onUnderstood,
  open,
  recoveryFileName,
}: {
  onClose: () => void;
  /** "I understand": ticks the recovery key box on the sign-up screen. */
  onUnderstood: () => void;
  open: boolean;
  recoveryFileName: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!open) {
      setVisible(false);
      return;
    }

    const showTimer = window.setTimeout(() => {
      setVisible(true);
    }, 0);

    return () => {
      window.clearTimeout(showTimer);
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      aria-label="Recovery key information"
      onClick={onClose}
      role="presentation"
      {...protectedOverlaySurfaceProps}
      style={{
        ...backdropStyle,
        opacity: visible ? 1 : 0,
      }}
    >
      <section
        aria-labelledby="recovery-key-info-title"
        onClick={(event) => {
          event.stopPropagation();
        }}
        {...protectedOverlaySurfaceProps}
        style={framedStyle(panelStyle)}
      >
        <LineFrame background={panelStyle.background} />
        <header style={headerStyle}>
          <h2 id="recovery-key-info-title" style={titleStyle}>
            Recovery Key
          </h2>
          <ClosePanelButton onClose={onClose} pressKey="recovery-key-info-close" />
        </header>
        <div style={bodyStyle}>
          <p style={paragraphStyle}>
            When you create your journey, your recovery key downloads automatically:
            <span style={fileNameStyle}>{recoveryFileName || 'your-name.key'}</span>
          </p>
          <p style={paragraphStyle}>
            <span style={importantStyle}>This file is the only way back into your account</span>, for
            example on a new device or after your browser data is cleared.
          </p>
          <p style={paragraphStyle}>
            <span style={importantStyle}>Keep a copy somewhere safe</span>, like a USB stick or your
            cloud storage.
          </p>
          <p style={paragraphStyle}>
            <span style={importantStyle}>If you lose it, your account and avatars are gone for good.</span>{' '}
            Nobody can bring them back.
          </p>
          <p style={paragraphStyle}>
            On this device, you can download the key again any time in Settings.
          </p>
        </div>
        <footer style={footerStyle}>
          <PanelButton
            onClick={onUnderstood}
            pressKey="recovery-key-info-understood"
            visualStyle={understandButtonVisualStyle}
          >
            I understand
          </PanelButton>
        </footer>
      </section>
    </div>
  );
}

export default RecoveryKeyInfoOverlay;
