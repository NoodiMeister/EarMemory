export type GeoSource = 'ip' | 'locale' | 'timezone';

/** Form payload from the registration screen (optional e-mail account). */
export interface RegistrationFormInput {
  displayName: string;
  geoConsent: boolean;
  createAccount: boolean;
  email: string;
  password: string;
}

export interface PlayerRegistration {
  /** Registration form completed at least once. */
  completed: boolean;
  displayName: string;
  /** Consent to one-time country/region capture. */
  geoConsent: boolean;
  geoConsentAt: string | null;
  countryCode: string | null;
  geoRegion: string | null;
  geoSource: GeoSource | null;
  /** After first successful capture, geo fields stay locked. */
  geoCapturedOnce: boolean;
  registeredAt: string | null;
}

export const DEFAULT_REGISTRATION: PlayerRegistration = {
  completed: false,
  displayName: '',
  geoConsent: false,
  geoConsentAt: null,
  countryCode: null,
  geoRegion: null,
  geoSource: null,
  geoCapturedOnce: false,
  registeredAt: null,
};

/** ISO regions that map to our EU tournament shard. */
export const EU_COUNTRY_CODES = new Set([
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
]);

export function regionForCountry(countryCode: string | null): string | null {
  if (!countryCode) return null;
  return EU_COUNTRY_CODES.has(countryCode.toUpperCase()) ? 'EU' : 'WORLD';
}
