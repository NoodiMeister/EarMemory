/**
 * Instrument presets for EarMemory.
 * Piano is normally the sample library (see pianoLibrary.ts). This preset
 * is the oscillator fallback and the loudness reference for sampled notes.
 * Other instruments are still partial mix + envelope shape.
 *
 * Unlock schedule (advanced phase from level 24):
 *   1–23  piano (foundation)
 *   24–34 clarinet
 *   35+   vibraphone
 * Violin remains available as a secondary group for multi-timbre (L59+).
 */

export type InstrumentId = 'piano' | 'violin' | 'clarinet' | 'vibraphone';

export type InstrumentGroup = 'keyboard' | 'strings' | 'woodwind' | 'percussion';

export interface InstrumentPreset {
  id: InstrumentId;
  group: InstrumentGroup;
  gain: number;
  attackRatio: number;
  releaseRatio: number;
  sustain: number;
  wave: OscillatorType;
  partials: ReadonlyArray<readonly [number, number]>;
  vibratoCents?: number;
  vibratoHz?: number;
}

export const PIANO: InstrumentPreset = {
  id: 'piano',
  group: 'keyboard',
  gain: 0.3,
  attackRatio: 0.04,
  releaseRatio: 0.42,
  sustain: 0.45,
  wave: 'triangle',
  partials: [
    [1, 1],
    [2, 0.45],
    [3, 0.22],
    [4, 0.1],
  ],
};

export const VIOLIN: InstrumentPreset = {
  id: 'violin',
  group: 'strings',
  gain: 0.22,
  attackRatio: 0.18,
  releaseRatio: 0.28,
  sustain: 0.85,
  wave: 'sawtooth',
  partials: [
    [1, 1],
    [2, 0.55],
    [3, 0.35],
    [4, 0.2],
    [5, 0.12],
  ],
  vibratoCents: 8,
  vibratoHz: 5.2,
};

export const CLARINET: InstrumentPreset = {
  id: 'clarinet',
  group: 'woodwind',
  gain: 0.24,
  attackRatio: 0.1,
  releaseRatio: 0.3,
  sustain: 0.78,
  wave: 'sine',
  partials: [
    [1, 1],
    [3, 0.55],
    [5, 0.28],
    [7, 0.14],
  ],
};

export const VIBRAPHONE: InstrumentPreset = {
  id: 'vibraphone',
  group: 'percussion',
  gain: 0.26,
  attackRatio: 0.02,
  releaseRatio: 0.55,
  sustain: 0.28,
  wave: 'sine',
  partials: [
    [1, 1],
    [2, 0.35],
    [4, 0.18],
    [6, 0.08],
  ],
  vibratoCents: 12,
  vibratoHz: 4.5,
};

const BY_ID: Record<InstrumentId, InstrumentPreset> = {
  piano: PIANO,
  violin: VIOLIN,
  clarinet: CLARINET,
  vibraphone: VIBRAPHONE,
};

export function getInstrumentPreset(id: InstrumentId): InstrumentPreset {
  return BY_ID[id];
}

export function getInstrumentGroup(id: InstrumentId): InstrumentGroup {
  return BY_ID[id].group;
}

/** Primary instrument for the level (foundation = piano until 24). */
export function getInstrumentForLevel(level: number): InstrumentId {
  const n = Math.max(1, Math.floor(level));
  if (n >= 35) return 'vibraphone';
  if (n >= 24) return 'clarinet';
  return 'piano';
}

/**
 * Instruments unlocked for multi-timbre mixes.
 * Violin is introduced as a mix partner at L59 (not a primary solo phase).
 */
export function getUnlockedInstruments(level: number): InstrumentId[] {
  const n = Math.max(1, Math.floor(level));
  const list: InstrumentId[] = ['piano'];
  if (n >= 24) list.push('clarinet');
  if (n >= 35) list.push('vibraphone');
  if (n >= 59) list.push('violin');
  return list;
}

export function pickDistinctGroupInstruments(
  level: number,
  count: number,
): InstrumentId[] {
  const unlocked = getUnlockedInstruments(level);
  const shuffled = [...unlocked].sort(() => Math.random() - 0.5);
  const chosen: InstrumentId[] = [];
  const usedGroups = new Set<InstrumentGroup>();

  for (const id of shuffled) {
    const group = getInstrumentGroup(id);
    if (usedGroups.has(group)) continue;
    usedGroups.add(group);
    chosen.push(id);
    if (chosen.length >= count) break;
  }

  while (chosen.length < count) {
    chosen.push(shuffled[chosen.length % shuffled.length] ?? 'piano');
  }

  return chosen;
}
