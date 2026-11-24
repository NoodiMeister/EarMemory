import { getTournamentWsUrl } from '../tournament/wsClient';
import { regionForCountry, type GeoSource } from './types';

export interface GeoCaptureResult {
  countryCode: string;
  geoRegion: string;
  geoSource: GeoSource;
}

const TIMEZONE_COUNTRY: Record<string, string> = {
  'Europe/Tallinn': 'EE',
  'Europe/Riga': 'LV',
  'Europe/Vilnius': 'LT',
  'Europe/Helsinki': 'FI',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Vienna': 'AT',
  'Europe/Warsaw': 'PL',
  'Europe/Prague': 'CZ',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Athens': 'GR',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Lisbon': 'PT',
  'Europe/Dublin': 'IE',
  'Europe/London': 'GB',
  'Europe/Zurich': 'CH',
  'Europe/Vaduz': 'LI',
  'Atlantic/Reykjavik': 'IS',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
  'Australia/Sydney': 'AU',
  'Asia/Tokyo': 'JP',
};

function normalizeCountry(code: string | null | undefined): string | null {
  if (!code || typeof code !== 'string') return null;
  const c = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return null;
  return c;
}

function fromLocale(): string | null {
  try {
    const lang = navigator.language || '';
    const parts = lang.split(/[-_]/);
    if (parts.length >= 2) return normalizeCountry(parts[parts.length - 1]);
  } catch {
    // Ignore.
  }
  return null;
}

function fromTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COUNTRY[tz]) return TIMEZONE_COUNTRY[tz];
  } catch {
    // Ignore.
  }
  return null;
}

function geoHttpUrl(): string | null {
  const ws = getTournamentWsUrl();
  if (!ws) return null;
  try {
    const u = new URL(ws);
    u.protocol = u.protocol === 'wss:' ? 'https:' : 'http:';
    u.pathname = '/geo';
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

async function fromIpServer(): Promise<string | null> {
  const url = geoHttpUrl();
  if (!url) return null;
  try {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) return null;
    const data = (await res.json()) as { countryCode?: string };
    return normalizeCountry(data.countryCode);
  } catch {
    return null;
  }
}

/**
 * One-shot country capture. Prefer server IP, then timezone (more reliable than
 * browser language — e.g. en-GB on an Estonian device), then locale.
 */
export async function captureGeoOnce(): Promise<GeoCaptureResult | null> {
  const ipCountry = await fromIpServer();
  if (ipCountry) {
    return {
      countryCode: ipCountry,
      geoRegion: regionForCountry(ipCountry) ?? 'WORLD',
      geoSource: 'ip',
    };
  }

  const tzCountry = fromTimezone();
  if (tzCountry) {
    return {
      countryCode: tzCountry,
      geoRegion: regionForCountry(tzCountry) ?? 'WORLD',
      geoSource: 'timezone',
    };
  }

  const localeCountry = fromLocale();
  if (localeCountry) {
    return {
      countryCode: localeCountry,
      geoRegion: regionForCountry(localeCountry) ?? 'WORLD',
      geoSource: 'locale',
    };
  }

  return null;
}
