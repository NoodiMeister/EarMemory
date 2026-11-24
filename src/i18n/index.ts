import { et, type UiStrings } from './et';

export type LocaleCode = 'et';

const catalogs: Record<LocaleCode, UiStrings> = {
  et,
};

let activeLocale: LocaleCode = 'et';

export function setLocale(code: LocaleCode): void {
  activeLocale = code;
}

export function t(): UiStrings {
  return catalogs[activeLocale];
}

export { et };
export type { UiStrings };
