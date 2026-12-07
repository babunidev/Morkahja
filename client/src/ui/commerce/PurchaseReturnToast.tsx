import { useEffect, useState } from 'react';
import { FOUNDER_SKU } from '@shared/founder.js';
import { fetchPlayer } from '../../api/http.js';
import GameMessageToast from '../game/GameMessageToast.js';
import FounderThanks from './FounderThanks.js';

const POLL_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 1_200;

/**
 * Handles the redirect back from Stripe Checkout. On `?purchase=success` it
 * warms the player record (the unlock is granted asynchronously by the
 * webhook) and shows a confirmation toast, or Babuni's larger thank you for the
 * founder package. On `?purchase=cancel` it silently
 * clears the URL. Rendered once at the app root, independent of screen.
 */
export function PurchaseReturnToast({
  onPurchaseSuccess,
}: {
  onPurchaseSuccess?: () => void;
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [founderThanks, setFounderThanks] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const purchase = params.get('purchase');
    const sku = params.get('sku');

    if (!purchase) {
      return;
    }

    params.delete('purchase');
    params.delete('sku');
    const query = params.toString();
    const cleanedUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanedUrl);

    if (purchase !== 'success') {
      return;
    }

    let cancelled = false;
    if (sku === FOUNDER_SKU) {
      setFounderThanks(true);
    } else {
      setMessage(
        'Thank you for supporting Morkahja’s development! Your unlock will appear shortly, and every purchase keeps the adventure growing.',
      );
    }

    void (async () => {
      for (let attempt = 0; attempt < POLL_ATTEMPTS && !cancelled; attempt += 1) {
        try {
          await fetchPlayer(null);
        } catch {
          // Ignore transient errors; the unlock still applies server-side.
        }

        await new Promise((resolve) => window.setTimeout(resolve, POLL_INTERVAL_MS));
      }

      if (!cancelled) {
        onPurchaseSuccess?.();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (founderThanks) {
    return <FounderThanks onClose={() => { setFounderThanks(false); }} />;
  }

  if (!message) {
    return null;
  }

  return (
    <GameMessageToast
      label="Thank you!"
      message={message}
      onDismiss={() => {
        setMessage(null);
      }}
    />
  );
}

export default PurchaseReturnToast;
