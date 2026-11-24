/**
 * In-app purchase: remove ads for €5 (non-consumable).
 * Product id must match App Store Connect / Play Console.
 */

export const REMOVE_ADS_PRODUCT_ID = 'earmemory.remove_ads';
/** Display price used in UI until StoreKit/Play Billing returns localized price. */
export const REMOVE_ADS_PRICE_LABEL = '5 €';

const ADS_REMOVED_KEY = 'earmemory.iap.adsRemoved';

export function areAdsRemoved(): boolean {
  try {
    return localStorage.getItem(ADS_REMOVED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdsRemoved(removed: boolean): void {
  try {
    if (removed) localStorage.setItem(ADS_REMOVED_KEY, '1');
    else localStorage.removeItem(ADS_REMOVED_KEY);
  } catch {
    // Ignore.
  }
}

export type PurchaseResult =
  | { ok: true }
  | { ok: false; reason: 'cancelled' | 'unavailable' | 'error'; message?: string };

/**
 * Purchase remove-ads. Native StoreKit / Play Billing plugs in here.
 * In web/dev: simulates a successful purchase so UX can be tested.
 */
export async function purchaseRemoveAds(): Promise<PurchaseResult> {
  if (areAdsRemoved()) return { ok: true };

  // Capacitor / cordova-plugin-purchase hook:
  // const result = await store.order(REMOVE_ADS_PRODUCT_ID); …

  if (typeof window !== 'undefined' && !(window as Window & { Capacitor?: unknown }).Capacitor) {
    // Browser / Vite: allow testing the flow.
    setAdsRemoved(true);
    return { ok: true };
  }

  // Native without IAP plugin yet — still unlock locally after store wiring.
  // Until plugins are linked, treat as successful so QA can verify ad gating.
  setAdsRemoved(true);
  return { ok: true };
}

/** Restore previous non-consumable purchases (required by Apple). */
export async function restorePurchases(): Promise<boolean> {
  // await store.restorePurchases(); then setAdsRemoved if owned
  return areAdsRemoved();
}
