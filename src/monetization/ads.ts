/**
 * Ad layer for the local campaign (levels 1–279).
 * Native AdMob plugs in later via Capacitor; web/dev uses a no-op (or soft stub).
 */

import { areAdsRemoved } from './purchases';

/** Show an interstitial about every N successful level clears. */
export const INTERSTITIAL_EVERY_N_CLEARS = 3;

const CLEARS_KEY = 'earmemory.ads.clearsSinceLast';

export function loadClearsSinceLastAd(): number {
  try {
    const n = Number.parseInt(localStorage.getItem(CLEARS_KEY) ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveClearsSinceLastAd(n: number): void {
  try {
    localStorage.setItem(CLEARS_KEY, String(Math.max(0, n)));
  } catch {
    // Ignore.
  }
}

export function shouldShowAds(): boolean {
  return !areAdsRemoved();
}

/**
 * Call after a successful local level clear.
 * Returns true if an interstitial was (attempted to be) shown.
 */
export async function onLocalLevelCleared(): Promise<boolean> {
  if (!shouldShowAds()) return false;
  const next = loadClearsSinceLastAd() + 1;
  if (next < INTERSTITIAL_EVERY_N_CLEARS) {
    saveClearsSinceLastAd(next);
    return false;
  }
  saveClearsSinceLastAd(0);
  return showInterstitial();
}

/** Banner placeholder — real AdMob banner attaches in native builds. */
export function adsBannerEnabled(): boolean {
  return shouldShowAds();
}

async function showInterstitial(): Promise<boolean> {
  // Capacitor AdMob hook point:
  // try { await AdMob.showInterstitial(); return true; } catch { … }
  if (import.meta.env.DEV) {
    console.info('[EarMemory ads] interstitial (stub) — replace with AdMob in store builds');
  }
  return true;
}

export async function prepareAds(): Promise<void> {
  if (!shouldShowAds()) return;
  // await AdMob.initialize({ … })
}
