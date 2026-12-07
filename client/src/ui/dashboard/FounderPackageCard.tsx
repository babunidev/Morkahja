import { useState, type CSSProperties } from 'react';
import { FOUNDER_DICE_ID, diceButtonAssetPath, diceDisplayName } from '@shared/diceCatalog.js';
import {
  COMPLETE_PACKAGE_EUR_CENTS,
  COMPLETE_SKU,
  FOUNDER_FRAME_FILE,
  FOUNDER_FRAME_NAME,
  FOUNDER_PACKAGE_EUR_CENTS,
  FOUNDER_SKU,
  type PackageOfferDto,
} from '@shared/founder.js';
import { createCheckoutSession } from '../../api/http.js';
import { assetUrl } from '../../assetUrl.js';
import { formatEurCents } from '../commerce/formatPrice.js';
import { PanelButton } from '../common/PanelButton.js';
import { simpleFrameStyle } from '../common/simpleFrame.js';
import { protectedImageProps } from '../protectedImage.js';
import { DEFAULT_BUTTON_SOUND, playSfx } from '../sfx.js';

const cardStyle: CSSProperties = {
  ...simpleFrameStyle({ background: 'rgba(38, 20, 8, 0.7)', opacity: 0.95 }),
  display: 'grid',
  gap: 10,
  marginBottom: 14,
  padding: '16px 18px 18px',
};

const headStyle: CSSProperties = { display: 'flex', alignItems: 'center', gap: 14 };

const nameStyle: CSSProperties = {
  margin: 0,
  color: '#ffcc66',
  fontSize: '1.2rem',
  fontWeight: 400,
  fontFamily: 'Breathe Fire, Georgia, serif',
  letterSpacing: '0.04em',
  lineHeight: 1.25,
};

const leftStyle: CSSProperties = { margin: '4px 0 0', color: '#ffcc66', fontSize: '0.9rem', fontWeight: 700 };
const textStyle: CSSProperties = { margin: 0, color: 'rgba(247, 239, 224, 0.94)', fontSize: '0.92rem', lineHeight: 1.45 };
const noteStyle: CSSProperties = { ...textStyle, color: 'rgba(247, 239, 224, 0.78)', fontSize: '0.84rem' };
const errorStyle: CSSProperties = { ...textStyle, color: '#ffb0a8' };
const listStyle: CSSProperties = { ...textStyle, paddingLeft: 18 };

const picturesStyle: CSSProperties = { display: 'flex', flex: '0 0 auto', alignItems: 'center', gap: 8 };
const frameImageStyle: CSSProperties = { width: 76, height: 76, objectFit: 'contain' };
const dieImageStyle: CSSProperties = { width: 54, height: 54, objectFit: 'contain' };

const buttonStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  minHeight: 42,
  padding: '8px 10px',
  ...simpleFrameStyle({ background: 'rgba(51, 0, 0, 0.82)', opacity: 0.94 }),
  color: '#ffcc66',
  fontFamily: 'Georgia, serif',
  fontSize: '0.95rem',
  letterSpacing: '0.04em',
  lineHeight: 1.2,
};

function FounderPictures() {
  return (
    <div style={picturesStyle}>
      <img alt="" {...protectedImageProps} src={assetUrl(`/UI/02_AvatarCreation/Frames/${FOUNDER_FRAME_FILE}`)} style={frameImageStyle} />
      <img alt="" {...protectedImageProps} src={assetUrl(diceButtonAssetPath(FOUNDER_DICE_ID))} style={dieImageStyle} />
    </div>
  );
}

function checkoutErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('FOUNDER_SOLD_OUT')) return 'The last Founder Package has just been sold.';
  if (message.includes('FOUNDER_ALL_HELD')) return 'Every remaining copy is in an open checkout. Please try again later.';
  if (message.includes('ALREADY_FOUNDER')) return 'You already have the Founder Package.';
  if (message.includes('PAYMENT_PROCESSING')) return 'Your payment is still being processed.';
  if (message.includes('CHECKOUT_STARTING')) return 'Your checkout is still opening. Please try again in a moment.';
  if (message.includes('PACKAGE_NOT_OFFERED')) return 'This package is not available right now.';
  if (message.includes('PURCHASES_UNAVAILABLE')) return 'Card purchases are not available right now.';
  return 'Could not start checkout. Please try again.';
}

/** The founder package, then the complete package, at the top of the Expansions menu (D-088). */
export function FounderPackageCard({ offer, onChanged }: { offer: PackageOfferDto; onChanged: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (offer.state === 'off') {
    return null;
  }

  if (offer.state === 'thanks') {
    return (
      <article data-package-card="thanks" style={cardStyle}>
        <div style={headStyle}>
          <FounderPictures />
          <div>
            <h3 style={nameStyle}>Thank you, founder!</h3>
            <p style={textStyle}>Every land is yours, now and later. Your frame and die are ready to use.</p>
          </div>
        </div>
      </article>
    );
  }

  const founder = offer.state !== 'complete';
  const name = founder ? 'Founder Package' : 'Complete Package';
  const price = formatEurCents(founder ? FOUNDER_PACKAGE_EUR_CENTS : COMPLETE_PACKAGE_EUR_CENTS);

  async function buy(): Promise<void> {
    setPending(true);
    setError(null);
    try {
      const { url } = await createCheckoutSession(founder ? FOUNDER_SKU : COMPLETE_SKU);
      window.location.assign(url);
    } catch (caught) {
      setError(checkoutErrorMessage(caught));
      setPending(false);
      onChanged();
    }
  }

  return (
    <article data-package-card={offer.state} style={cardStyle}>
      <div style={headStyle}>
        {founder ? <FounderPictures /> : null}
        <div>
          <h3 style={nameStyle}>{name}</h3>
          {founder ? <p style={leftStyle}>{offer.left} of {offer.limit} left</p> : null}
        </div>
      </div>
      <ul style={listStyle}>
        <li>Every expansion, now and later, and the homelands</li>
        <li>All dice</li>
        {founder ? <li>Only for founders: the {FOUNDER_FRAME_NAME} and the {diceDisplayName(FOUNDER_DICE_ID)} die</li> : null}
      </ul>
      <p style={noteStyle}>Several lands are still being made. They come later at no extra cost.</p>
      {error ? <p role="alert" style={errorStyle}>{error}</p> : null}
      {offer.state === 'held' ? (
        <p style={textStyle}>Every remaining copy is in an open checkout. One may become free within half an hour.</p>
      ) : (
        <PanelButton
          aria-label={`Buy the ${name} for ${price}`}
          disabled={pending}
          onClick={(event) => {
            event.stopPropagation();
            if (!pending) {
              playSfx(DEFAULT_BUTTON_SOUND);
              void buy();
            }
          }}
          pressKey="package-buy"
          style={{ width: '100%' }}
          visualStyle={pending ? { ...buttonStyle, opacity: 0.42 } : buttonStyle}
        >
          Buy {price}
        </PanelButton>
      )}
    </article>
  );
}

export default FounderPackageCard;
