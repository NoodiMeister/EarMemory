import { saveDisplayName } from '../tournament/identity';
import { captureGeoOnce } from './geo';
import {
  DEFAULT_REGISTRATION,
  type PlayerRegistration,
} from './types';

const REGISTRATION_KEY = 'earmemory.registration';
const RANKINGS_NOTICE_KEY = 'earmemory.rankingsNoticeSeen';

function parseRegistration(raw: unknown): PlayerRegistration {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_REGISTRATION };
  const o = raw as Record<string, unknown>;
  return {
    completed: o.completed === true,
    displayName: typeof o.displayName === 'string' ? o.displayName.slice(0, 24) : '',
    geoConsent: o.geoConsent === true,
    geoConsentAt: typeof o.geoConsentAt === 'string' ? o.geoConsentAt : null,
    countryCode: typeof o.countryCode === 'string' ? o.countryCode : null,
    geoRegion: typeof o.geoRegion === 'string' ? o.geoRegion : null,
    geoSource:
      o.geoSource === 'ip' || o.geoSource === 'locale' || o.geoSource === 'timezone'
        ? o.geoSource
        : null,
    geoCapturedOnce: o.geoCapturedOnce === true,
    registeredAt: typeof o.registeredAt === 'string' ? o.registeredAt : null,
  };
}

export function loadRegistration(): PlayerRegistration {
  try {
    const raw = localStorage.getItem(REGISTRATION_KEY);
    if (!raw) return { ...DEFAULT_REGISTRATION };
    return parseRegistration(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_REGISTRATION };
  }
}

export function isRegistered(): boolean {
  return loadRegistration().completed;
}

function persist(reg: PlayerRegistration): void {
  try {
    localStorage.setItem(REGISTRATION_KEY, JSON.stringify(reg));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export interface CompleteRegistrationInput {
  displayName: string;
  geoConsent: boolean;
}

/**
 * Completes registration. If geoConsent is true and geo was never captured,
 * runs a one-time country resolve and locks the result.
 */
export async function completeRegistration(
  input: CompleteRegistrationInput,
): Promise<PlayerRegistration> {
  const existing = loadRegistration();
  const name = input.displayName.trim().slice(0, 24) || 'Mängija';
  saveDisplayName(name);

  const now = new Date().toISOString();
  let next: PlayerRegistration = {
    ...existing,
    completed: true,
    displayName: name,
    geoConsent: input.geoConsent,
    geoConsentAt: input.geoConsent ? now : null,
    registeredAt: existing.registeredAt ?? now,
  };

  if (input.geoConsent && !existing.geoCapturedOnce) {
    const geo = await captureGeoOnce();
    if (geo) {
      next = {
        ...next,
        countryCode: geo.countryCode,
        geoRegion: geo.geoRegion,
        geoSource: geo.geoSource,
        geoCapturedOnce: true,
      };
    } else {
      // Consent given but capture failed — still mark attempted lock so we don't retry silently.
      next = {
        ...next,
        geoCapturedOnce: true,
      };
    }
  }

  persist(next);
  return next;
}

export function loadRankingsNoticeSeen(): boolean {
  try {
    return localStorage.getItem(RANKINGS_NOTICE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveRankingsNoticeSeen(): void {
  try {
    localStorage.setItem(RANKINGS_NOTICE_KEY, '1');
  } catch {
    // Ignore.
  }
}

export function shouldShowRankingsNotice(bestLevel: number, unlockLevel: number): boolean {
  return bestLevel >= unlockLevel && !loadRankingsNoticeSeen();
}
