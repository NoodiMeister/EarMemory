/**
 * Foundation learning keyboard (L1–24):
 *   L1–3   → 2 keys, 1 note — adjacent pairs, at least 3 layouts
 *   L4–6   → 3 keys, 2 notes — adjacent trios and skip-one trios
 *   L7–9   → 4 keys, 3 notes
 *   L10–12 → 5 keys, 4 notes
 *   L13–15 → 6 keys, 5 notes
 *   L16–18 → 7 keys, 6 notes
 *   L19–21 → 8 keys, 7 notes
 *   L22–24 → all foundation keys, 8 notes
 *
 * L1–6 rotate layouts so the open set is not always C–D / C–D–E.
 * Skip-one layouts (L4–6) leave the in-between keys locked.
 * From L7 the open set is the growing C-major prefix.
 * Black keys (circle of fifths) unlock only in the final band L22–24.
 */

import { DIATONIC_KEYBOARD } from '../notation/figurenotes';

/** Last level of foundation learning (full piano / advanced begins at 25). */
export const FOUNDATION_END = 24;

/** First level of the “all keys + 8 notes” band. */
export const FOUNDATION_FULL_START = 22;

/** Circle-of-fifths black-key order (enharmonic As4 = B♭). */
export const CIRCLE_OF_FIFTHS_BLACKS = [
  'Fs4',
  'Cs4',
  'Gs4',
  'Ds4',
  'As4',
] as const;

export type CircleBlackId = (typeof CIRCLE_OF_FIFTHS_BLACKS)[number];

/** Piano layout with figurenote-coloured whites (after first 11 levels). */
export const FIGURENOTE_PIANO_START = 12;

const DIATONIC_IDS = DIATONIC_KEYBOARD.map((n) => n.id);

export function clampFoundationLevel(level: number): number {
  return Math.max(1, Math.min(FOUNDATION_END, Math.floor(level)));
}

/**
 * Learning stage 1…8 from level (every 3 levels).
 * Stage 8 = L22–24 (full keys).
 */
export function foundationStage(level: number): number {
  const n = clampFoundationLevel(level);
  if (n >= FOUNDATION_FULL_START) return 8;
  return Math.min(7, Math.ceil(n / 3));
}

/** Open diatonic key count for L1–21 (2…8). */
export function diatonicOpenCount(level: number): number {
  const stage = foundationStage(level);
  if (stage >= 8) return DIATONIC_IDS.length;
  return Math.min(DIATONIC_IDS.length, stage + 1);
}

/**
 * Sequence note count for foundation learning:
 * stages 1–7 → keys − 1; stage 8 → 8 notes.
 */
export function foundationSequenceLength(level: number): number {
  const stage = foundationStage(level);
  if (stage >= 8) return 8;
  return stage; // 1…7
}

/** Ordered C-major prefix for early figurenotes levels. */
export function getDiatonicOpenKeys(level: number): string[] {
  const count = diatonicOpenCount(level);
  return DIATONIC_IDS.slice(0, count);
}

/** Windows of `size` diatonic keys, stepping `step` scale degrees. */
function diatonicWindows(size: number, step: number): string[][] {
  const out: string[][] = [];
  const last = DIATONIC_IDS.length - 1 - (size - 1) * step;
  for (let start = 0; start <= last; start += 1) {
    const combo: string[] = [];
    for (let k = 0; k < size; k += 1) {
      combo.push(DIATONIC_IDS[start + k * step]!);
    }
    out.push(combo);
  }
  return out;
}

/**
 * L1–3: every neighboring pair on C4–C5.
 * Order spreads the first three across the keyboard (C–D, F–G, A–B).
 */
function adjacentPairPool(): string[][] {
  const pairs = diatonicWindows(2, 1);
  const order = [0, 3, 5, 1, 4, 6, 2];
  return order.map((i) => pairs[i]!);
}

/**
 * L4–6: adjacent trios alternating with skip-one trios (üle ühe).
 * A skip-one trio keeps the keys between them locked.
 */
function mixedTrioPool(): string[][] {
  const adjacent = diatonicWindows(3, 1);
  const skip = diatonicWindows(3, 2);
  const adjacentOrder = [0, 3, 1, 4, 2, 5];
  const mixed: string[][] = [];
  const count = Math.max(adjacentOrder.length, skip.length);
  for (let i = 0; i < count; i += 1) {
    if (i < adjacentOrder.length) mixed.push(adjacent[adjacentOrder[i]!]!);
    if (i < skip.length) mixed.push(skip[i]!);
  }
  return mixed;
}

/** Layout pool for L1–3 (pairs) and L4–6 (mixed trios). Null from L7. */
export function foundationCombinationPool(level: number): string[][] | null {
  const stage = foundationStage(level);
  if (stage === 1) return adjacentPairPool();
  if (stage === 2) return mixedTrioPool();
  return null;
}

/** Per-band cursor so each new attempt in L1–3 or L4–6 gets the next layout. */
const combinationCursor: Record<number, number> = { 1: 0, 2: 0 };

/**
 * Next open-key layout for L1–6.
 * Consecutive calls (level 1, then 2, then 3, or a replay) walk the pool,
 * so the band is never stuck on a single pair or trio.
 * Returns null from L7, where the C-major prefix is used instead.
 */
export function takeFoundationCombination(level: number): string[] | null {
  const pool = foundationCombinationPool(level);
  if (!pool || pool.length === 0) return null;
  const stage = foundationStage(level);
  const cursor = combinationCursor[stage] ?? 0;
  combinationCursor[stage] = cursor + 1;
  return [...pool[cursor % pool.length]!];
}

export function unlockedBlackKeyCount(level: number): number {
  const n = Math.floor(level);
  if (n < FOUNDATION_FULL_START) return 0;
  if (n >= FOUNDATION_END) return CIRCLE_OF_FIFTHS_BLACKS.length;
  // L22–24: unlock blacks across the final band
  return Math.min(
    CIRCLE_OF_FIFTHS_BLACKS.length,
    n - FOUNDATION_FULL_START + 1,
  );
}

export function getUnlockedBlackKeys(level: number): string[] {
  const count = unlockedBlackKeyCount(level);
  return CIRCLE_OF_FIFTHS_BLACKS.slice(0, count).map((id) => id);
}

/**
 * Key-count prefix for foundation levels (used for open-key counts).
 * L1–6 gameplay layouts come from `takeFoundationCombination` instead.
 * L7–21: growing diatonic prefix. L22–24: full diatonic + unlocking blacks.
 */
export function getFoundationOpenKeys(level: number): string[] {
  const n = Math.floor(level);
  const diatonic = getDiatonicOpenKeys(n);
  if (n < FOUNDATION_FULL_START) return diatonic;
  return [...DIATONIC_IDS, ...getUnlockedBlackKeys(n)];
}

/** True when whites keep figurenote colours on a piano layout (L12–24). */
export function usesFigurenotePiano(level: number): boolean {
  const n = Math.floor(level);
  return n >= FIGURENOTE_PIANO_START && n <= FOUNDATION_END;
}

/** @deprecated Alias — blacks no longer start at 12; kept for older labels. */
export const BLACK_KEYS_START = FOUNDATION_FULL_START;
export const BLACK_KEY_STEP = 1;
