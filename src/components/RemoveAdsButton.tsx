import { useState } from 'react';
import { t } from '../i18n';
import {
  REMOVE_ADS_PRICE_LABEL,
  areAdsRemoved,
  purchaseRemoveAds,
  restorePurchases,
} from '../monetization';

interface RemoveAdsButtonProps {
  onChanged?: (adsRemoved: boolean) => void;
}

export function RemoveAdsButton({ onChanged }: RemoveAdsButtonProps) {
  const strings = t();
  const [removed, setRemoved] = useState(() => areAdsRemoved());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (removed) {
    return (
      <p className="remove-ads-status" role="status">
        {strings.adsRemovedActive}
      </p>
    );
  }

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    const result = await purchaseRemoveAds();
    setBusy(false);
    if (result.ok) {
      setRemoved(true);
      onChanged?.(true);
      setMessage(strings.adsRemovedThanks);
    } else if (result.reason === 'cancelled') {
      setMessage(null);
    } else {
      setMessage(strings.adsPurchaseFailed);
    }
  };

  const restore = async () => {
    setBusy(true);
    const ok = await restorePurchases();
    setBusy(false);
    if (ok || areAdsRemoved()) {
      setRemoved(true);
      onChanged?.(true);
      setMessage(strings.adsRestored);
    } else {
      setMessage(strings.adsNothingToRestore);
    }
  };

  return (
    <div className="remove-ads">
      <p className="remove-ads-lead">{strings.adsLocalHint}</p>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={busy}
        onClick={() => void buy()}
      >
        {strings.removeAdsButton.replace('{price}', REMOVE_ADS_PRICE_LABEL)}
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        disabled={busy}
        onClick={() => void restore()}
      >
        {strings.restorePurchases}
      </button>
      {message ? (
        <p className="remove-ads-status" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
