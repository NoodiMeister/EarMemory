/**
 * Active campaign catalog — Phase 1: folk + classical only.
 * Pop / jazz stay deferred until those packs are built.
 */

import type { CatalogMelody } from './types';
import { CLASSICAL_MELODIES } from './melodies/classical';
import { FOLK_MELODIES } from './melodies/folk';

export { FOLK_MELODIES } from './melodies/folk';
export { CLASSICAL_MELODIES } from './melodies/classical';

export const CAMPAIGN_MELODIES: readonly CatalogMelody[] = [
  ...FOLK_MELODIES,
  ...CLASSICAL_MELODIES,
];

export function melodiesByStyle(
  style: CatalogMelody['style'],
): readonly CatalogMelody[] {
  return CAMPAIGN_MELODIES.filter((m) => m.style === style);
}
