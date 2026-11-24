/**
 * Rhythmic curriculum — note values and cells by level band.
 *
 *   L1–12   mainly half notes (1/2)
 *   L13–24  quarter notes (1/4)
 *   L25–50  sparse individual eighths (1/8)
 *   L51–69  more 1/4 + 1/8 combinations
 *   L70+    four-sixteenth cells (4/16)
 *   L71–93  1/8 + 2/16 cells
 *   L94+    denser sixteenth vocabulary
 *
 * Beats are in quarter-note units (4/4): half=2, quarter=1, eighth=0.5, sixteenth=0.25.
 */

export const BEATS_PER_BAR = 4;

export type NoteValueId = 'half' | 'quarter' | 'eighth' | 'sixteenth';

export interface RhythmStep {
  /** Length in quarter-note beats. */
  beats: number;
  value: NoteValueId;
}

export interface RhythmPattern {
  id: string;
  steps: RhythmStep[];
}

export const RHYTHM = {
  halfEnd: 12,
  quarterEnd: 24,
  sparseEighthEnd: 50,
  quarterEighthMixEnd: 69,
  fourSixteenthsStart: 70,
  eighthTwoSixteenthsStart: 71,
  eighthTwoSixteenthsEnd: 93,
  denseSixteenthsStart: 94,
} as const;

/**
 * Playback tempo (quarter-note BPM).
 * L1 → 60, L24 → 80, L59 → 100 (initial game cap).
 */
export const TEMPO = {
  startLevel: 1,
  startBpm: 60,
  midLevel: 24,
  midBpm: 80,
  capLevel: 59,
  capBpm: 100,
} as const;

const HALF: RhythmStep = { beats: 2, value: 'half' };
const QUARTER: RhythmStep = { beats: 1, value: 'quarter' };
const EIGHTH: RhythmStep = { beats: 0.5, value: 'eighth' };
const SIXTEENTH: RhythmStep = { beats: 0.25, value: 'sixteenth' };

export const RHYTHM_PATTERNS: Record<string, RhythmPattern> = {
  half: { id: 'half', steps: [HALF] },
  quarter: { id: 'quarter', steps: [QUARTER] },
  eighth: { id: 'eighth', steps: [EIGHTH] },
  twoEighths: { id: 'twoEighths', steps: [EIGHTH, EIGHTH] },
  quarterEighth: { id: 'quarterEighth', steps: [QUARTER, EIGHTH, EIGHTH] },
  eighthQuarter: { id: 'eighthQuarter', steps: [EIGHTH, EIGHTH, QUARTER] },
  fourSixteenths: {
    id: 'fourSixteenths',
    steps: [SIXTEENTH, SIXTEENTH, SIXTEENTH, SIXTEENTH],
  },
  eighthTwoSixteenths: {
    id: 'eighthTwoSixteenths',
    steps: [EIGHTH, SIXTEENTH, SIXTEENTH],
  },
  twoSixteenthsEighth: {
    id: 'twoSixteenthsEighth',
    steps: [SIXTEENTH, SIXTEENTH, EIGHTH],
  },
  sixteenthEighthSixteenth: {
    id: 'sixteenthEighthSixteenth',
    steps: [SIXTEENTH, EIGHTH, SIXTEENTH],
  },
};

interface WeightedPattern {
  pattern: RhythmPattern;
  weight: number;
}

function clampLevel(level: number): number {
  return Math.max(1, Math.floor(level));
}

/** Human-readable rhythm band for UI. */
export function getRhythmLabel(level: number): string {
  const n = clampLevel(level);
  if (n <= RHYTHM.halfEnd) return 'Rütm · poolnoodid (1/2)';
  if (n <= RHYTHM.quarterEnd) return 'Rütm · veerandnoodid (1/4)';
  if (n <= RHYTHM.sparseEighthEnd) return 'Rütm · üksikud kaheksandikud';
  if (n <= RHYTHM.quarterEighthMixEnd) return 'Rütm · 1/4 + 1/8';
  if (n === RHYTHM.fourSixteenthsStart) return 'Rütm · 4/16';
  if (n <= RHYTHM.eighthTwoSixteenthsEnd) return 'Rütm · 1/8 + 2/16';
  return 'Rütm · tihedad kuueteistkümnendikud';
}

/** Weighted rhythm cells available at this level. */
export function getRhythmPalette(level: number): WeightedPattern[] {
  const n = clampLevel(level);

  if (n <= RHYTHM.halfEnd) {
    return [
      { pattern: RHYTHM_PATTERNS.half!, weight: 9 },
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 1 },
    ];
  }

  if (n <= RHYTHM.quarterEnd) {
    return [
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 9 },
      { pattern: RHYTHM_PATTERNS.half!, weight: 1 },
    ];
  }

  if (n <= RHYTHM.sparseEighthEnd) {
    return [
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 7 },
      { pattern: RHYTHM_PATTERNS.eighth!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.twoEighths!, weight: 1 },
    ];
  }

  if (n <= RHYTHM.quarterEighthMixEnd) {
    return [
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 3 },
      { pattern: RHYTHM_PATTERNS.eighth!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.twoEighths!, weight: 3 },
      { pattern: RHYTHM_PATTERNS.quarterEighth!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.eighthQuarter!, weight: 2 },
    ];
  }

  if (n < RHYTHM.eighthTwoSixteenthsStart) {
    // L70: introduce 4/16
    return [
      { pattern: RHYTHM_PATTERNS.fourSixteenths!, weight: 4 },
      { pattern: RHYTHM_PATTERNS.twoEighths!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.quarterEighth!, weight: 1 },
    ];
  }

  if (n <= RHYTHM.eighthTwoSixteenthsEnd) {
    return [
      { pattern: RHYTHM_PATTERNS.fourSixteenths!, weight: 3 },
      { pattern: RHYTHM_PATTERNS.eighthTwoSixteenths!, weight: 4 },
      { pattern: RHYTHM_PATTERNS.twoSixteenthsEighth!, weight: 3 },
      { pattern: RHYTHM_PATTERNS.twoEighths!, weight: 2 },
      { pattern: RHYTHM_PATTERNS.quarter!, weight: 1 },
    ];
  }

  // L94+: denser sixteenth vocabulary
  return [
    { pattern: RHYTHM_PATTERNS.fourSixteenths!, weight: 4 },
    { pattern: RHYTHM_PATTERNS.eighthTwoSixteenths!, weight: 3 },
    { pattern: RHYTHM_PATTERNS.twoSixteenthsEighth!, weight: 3 },
    { pattern: RHYTHM_PATTERNS.sixteenthEighthSixteenth!, weight: 3 },
    { pattern: RHYTHM_PATTERNS.twoEighths!, weight: 1 },
    { pattern: RHYTHM_PATTERNS.eighth!, weight: 1 },
  ];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

/** Quarter-note BPM for the level (capped at TEMPO.capBpm). */
export function getBpmForLevel(level: number): number {
  const n = clampLevel(level);
  if (n <= TEMPO.startLevel) return TEMPO.startBpm;
  if (n < TEMPO.midLevel) {
    const t = clamp01((n - TEMPO.startLevel) / (TEMPO.midLevel - TEMPO.startLevel));
    return Math.round(lerp(TEMPO.startBpm, TEMPO.midBpm, t));
  }
  if (n < TEMPO.capLevel) {
    const t = clamp01((n - TEMPO.midLevel) / (TEMPO.capLevel - TEMPO.midLevel));
    return Math.round(lerp(TEMPO.midBpm, TEMPO.capBpm, t));
  }
  return TEMPO.capBpm;
}

/** Quarter-note pulse in ms from BPM (60 000 / BPM). */
export function getBeatMsForLevel(level: number): number {
  return Math.round(60_000 / getBpmForLevel(level));
}

function patternBeats(pattern: RhythmPattern): number {
  return pattern.steps.reduce((sum, s) => sum + s.beats, 0);
}

function pickWeighted(
  items: WeightedPattern[],
  random: () => number = Math.random,
): RhythmPattern {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.pattern;
  }
  return items[items.length - 1]!.pattern;
}

/** Single note values that fit exactly in `remaining` beats (largest first). */
function fitSingle(remaining: number): RhythmStep | null {
  const eps = 0.001;
  if (remaining >= 2 - eps) return HALF;
  if (remaining >= 1 - eps) return QUARTER;
  if (remaining >= 0.5 - eps) return EIGHTH;
  if (remaining >= 0.25 - eps) return SIXTEENTH;
  return null;
}

/**
 * Build a list of note durations (in beats) that fill `bars` of 4/4.
 */
export function buildRhythmBeatList(
  level: number,
  bars: number,
  random: () => number = Math.random,
): number[] {
  const target = Math.max(1, bars) * BEATS_PER_BAR;
  const palette = getRhythmPalette(level);
  const beats: number[] = [];
  let filled = 0;
  let guard = 0;

  while (filled < target - 0.001 && guard < 500) {
    guard += 1;
    const remaining = target - filled;
    const fitting = palette.filter((p) => patternBeats(p.pattern) <= remaining + 0.001);

    if (fitting.length === 0) {
      const single = fitSingle(remaining);
      if (!single) break;
      beats.push(single.beats);
      filled += single.beats;
      continue;
    }

    const pattern = pickWeighted(fitting, random);
    for (const step of pattern.steps) {
      if (filled + step.beats > target + 0.001) {
        const single = fitSingle(target - filled);
        if (single) {
          beats.push(single.beats);
          filled += single.beats;
        }
        break;
      }
      beats.push(step.beats);
      filled += step.beats;
    }
  }

  return beats.length > 0 ? beats : [1];
}

export function durationBeatsToMs(beats: number, beatMs: number): number {
  return Math.max(80, Math.round(beats * beatMs));
}
