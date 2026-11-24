export {
  completeRegistration,
  isRegistered,
  loadRankingsNoticeSeen,
  loadRegistration,
  saveRankingsNoticeSeen,
  shouldShowRankingsNotice,
} from './storage';
export type { CompleteRegistrationInput } from './storage';
export type {
  GeoSource,
  PlayerRegistration,
  RegistrationFormInput,
} from './types';
export { DEFAULT_REGISTRATION, regionForCountry } from './types';
