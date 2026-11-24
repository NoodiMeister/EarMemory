/**
 * Triads, seventh (jazz) chords, and short progression patterns.
 * Intervals are semitone offsets from the root.
 */

import {
  getPitchById,
  midiToId,
  PIANO_KEYBOARD,
  PIANO_MIDI_MAX,
} from './pitches';

export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'maj7'
  | 'm7'
  | '7'
  | 'm7b5'
  | 'dim7'
  | '6'
  | 'm6'
  | '9';

export interface ChordQualityInfo {
  id: ChordQuality;
  /** Semitone intervals from root (include 0). */
  intervals: number[];
  labelEt: string;
  voices: 3 | 4;
}

/** Teaching + gameplay chord dictionary. */
export const CHORD_QUALITIES: Record<ChordQuality, ChordQualityInfo> = {
  maj: { id: 'maj', intervals: [0, 4, 7], labelEt: 'Duuri kolmkõla', voices: 3 },
  min: { id: 'min', intervals: [0, 3, 7], labelEt: 'Mollikolmkõla', voices: 3 },
  dim: { id: 'dim', intervals: [0, 3, 6], labelEt: 'Vähendatud', voices: 3 },
  aug: { id: 'aug', intervals: [0, 4, 8], labelEt: 'Suurendatud', voices: 3 },
  maj7: { id: 'maj7', intervals: [0, 4, 7, 11], labelEt: 'maj7', voices: 4 },
  m7: { id: 'm7', intervals: [0, 3, 7, 10], labelEt: 'm7', voices: 4 },
  '7': { id: '7', intervals: [0, 4, 7, 10], labelEt: 'Dominant 7', voices: 4 },
  m7b5: { id: 'm7b5', intervals: [0, 3, 6, 10], labelEt: 'm7♭5', voices: 4 },
  dim7: { id: 'dim7', intervals: [0, 3, 6, 9], labelEt: 'dim7', voices: 4 },
  '6': { id: '6', intervals: [0, 4, 7, 9], labelEt: '6', voices: 4 },
  m6: { id: 'm6', intervals: [0, 3, 7, 9], labelEt: 'm6', voices: 4 },
  '9': { id: '9', intervals: [0, 4, 7, 10, 14], labelEt: '9 (4 ülemist)', voices: 4 },
};

export const TRIAD_LESSON_QUALITIES: ChordQuality[] = ['maj', 'min', 'dim', 'aug'];
export const TETRAD_LESSON_QUALITIES: ChordQuality[] = ['maj7', 'm7', '7', 'm7b5', 'dim7'];

/** Common jazz / pop progression templates (scale degrees in major). */
export type ProgressionId = 'ii-V-I' | 'I-vi-ii-V' | 'I-IV-V-I' | 'iii-vi-ii-V';

export interface ProgressionStep {
  /** Scale degree 1–7 in major. */
  degree: number;
  quality: ChordQuality;
}

export const PROGRESSIONS: Record<ProgressionId, { labelEt: string; steps: ProgressionStep[] }> = {
  'ii-V-I': {
    labelEt: 'ii–V–I',
    steps: [
      { degree: 2, quality: 'm7' },
      { degree: 5, quality: '7' },
      { degree: 1, quality: 'maj7' },
    ],
  },
  'I-vi-ii-V': {
    labelEt: 'I–vi–ii–V',
    steps: [
      { degree: 1, quality: 'maj7' },
      { degree: 6, quality: 'm7' },
      { degree: 2, quality: 'm7' },
      { degree: 5, quality: '7' },
    ],
  },
  'I-IV-V-I': {
    labelEt: 'I–IV–V–I',
    steps: [
      { degree: 1, quality: 'maj' },
      { degree: 4, quality: 'maj' },
      { degree: 5, quality: 'maj' },
      { degree: 1, quality: 'maj' },
    ],
  },
  'iii-vi-ii-V': {
    labelEt: 'iii–vi–ii–V',
    steps: [
      { degree: 3, quality: 'm7' },
      { degree: 6, quality: 'm7' },
      { degree: 2, quality: 'm7' },
      { degree: 5, quality: '7' },
    ],
  },
};

const MAJOR_DEGREE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

function rootMidiForDegree(tonicMidi: number, degree: number): number {
  return tonicMidi + MAJOR_DEGREE_SEMITONES[(degree - 1) % 7]!;
}

/** Build pitch ids for a chord; for 9th take first 4 sounding tones. */
export function buildChordPitchIds(
  rootId: string,
  quality: ChordQuality,
  maxVoices = 4,
): string[] | null {
  const root = getPitchById(rootId);
  if (!root) return null;
  const info = CHORD_QUALITIES[quality];
  const intervals = info.intervals.slice(0, Math.max(info.voices, maxVoices));
  const ids: string[] = [];
  for (const semis of intervals) {
    if (ids.length >= maxVoices) break;
    const id = midiToId(root.midi + semis);
    if (!id) return null;
    ids.push(id);
  }
  return ids;
}

/** Pick a random root on the piano that fits the chord span. */
export function randomChordRoot(quality: ChordQuality): string {
  const span = Math.max(...CHORD_QUALITIES[quality].intervals);
  const candidates = PIANO_KEYBOARD.filter((p) => p.midi + span <= PIANO_MIDI_MAX);
  const pick = candidates[Math.floor(Math.random() * candidates.length)] ?? PIANO_KEYBOARD[0]!;
  return pick.id;
}

export function buildProgressionEvents(
  progressionId: ProgressionId,
  tonicId = 'C4',
  maxVoices = 4,
): Array<{ noteIds: string[]; quality: ChordQuality; label: string }> {
  const tonic = getPitchById(tonicId);
  if (!tonic) return [];
  const prog = PROGRESSIONS[progressionId];
  const out: Array<{ noteIds: string[]; quality: ChordQuality; label: string }> = [];
  for (const step of prog.steps) {
    const rootMidi = rootMidiForDegree(tonic.midi, step.degree);
    const rootId = midiToId(rootMidi);
    if (!rootId) continue;
    const noteIds = buildChordPitchIds(rootId, step.quality, maxVoices);
    if (!noteIds) continue;
    out.push({
      noteIds,
      quality: step.quality,
      label: `${prog.labelEt}: ${CHORD_QUALITIES[step.quality].labelEt}`,
    });
  }
  return out;
}
