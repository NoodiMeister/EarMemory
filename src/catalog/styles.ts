import type { MusicalStyle } from './types';
import { MUSICAL_STYLES } from './types';

export type StyleWeights = Record<MusicalStyle, number>;

/**
 * Campaign style schedule (phase 1):
 *   L1–24   → folk only
 *   L25–99  → alternate classical / folk by level
 *             L25 classical, L26 folk, L27 classical, …
 *   L100+   → classical only
 *
 * pop / jazz stay at 0 until those packs exist.
 */
export function getStyleForLevel(level: number): MusicalStyle {
  const n = Math.max(1, Math.floor(level));
  if (n <= 24) return 'folk';
  if (n >= 100) return 'classical';
  // L25, 27, 29… classical · L26, 28, 30… folk
  return (n - 25) % 2 === 0 ? 'classical' : 'folk';
}

export function getStyleWeights(level: number): StyleWeights {
  const style = getStyleForLevel(level);
  return {
    folk: style === 'folk' ? 10 : 0,
    classical: style === 'classical' ? 10 : 0,
    pop: 0,
    jazz: 0,
  };
}

export function pickStyle(
  level: number,
  _random: () => number = Math.random,
): MusicalStyle {
  return getStyleForLevel(level);
}

/** Dominant style label for UI. */
export function getDominantStyle(level: number): MusicalStyle {
  return getStyleForLevel(level);
}

/** @deprecated Prefer getStyleForLevel — kept for callers iterating weights. */
export function stylesWithPositiveWeight(level: number): MusicalStyle[] {
  const weights = getStyleWeights(level);
  return MUSICAL_STYLES.filter((s) => weights[s] > 0);
}
