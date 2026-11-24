/**
 * Playable octave span by level (hard cap: 3 octaves).
 *
 *   L1–24   → 1 octave  (C4–C5)  — foundation learning
 *   L25–58  → 2 octaves (C3–C5)
 *   L59+    → 3 octaves (C3–C6)
 */

import { FOUNDATION_END } from './keyboardProgress';

export const OCTAVE_RANGE = {
  /** Inclusive end of 1-octave foundation (same as FOUNDATION_END). */
  oneEnd: FOUNDATION_END,
  twoEnd: 58,
  threeStart: 59,
  /** Levels from here are at the 3-octave cap. */
  capLandmark: 59,
  maxOctaves: 3 as const,
} as const;

export type OctaveSpan = 1 | 2 | 3;

export function getOctaveCountForLevel(level: number): OctaveSpan {
  const n = Math.max(1, Math.floor(level));
  if (n <= OCTAVE_RANGE.oneEnd) return 1;
  if (n <= OCTAVE_RANGE.twoEnd) return 2;
  return OCTAVE_RANGE.maxOctaves;
}

export function getOctaveRangeLabel(level: number): string {
  const oct = getOctaveCountForLevel(level);
  if (oct === 1) return '1 oktaav (C4–C5)';
  if (oct === 2) return '2 oktaavi (C3–C5)';
  return '3 oktaavi (C3–C6)';
}
