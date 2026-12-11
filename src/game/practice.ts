import { DIATONIC_KEYBOARD } from '../notation/figurenotes';
import { getPitchesForOctaveCount } from '../notation/pitches';
import type { SequenceEvent } from './types';

/** How the practice keyboard and pitch set are chosen. */
export type PracticeTier = 'beginner' | 'elementary' | 'expert';

/** 1–12, plus a longer drill. */
export const PRACTICE_NOTE_COUNTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16] as const;

export const PRACTICE_TEMPOS = [
  { id: 'verySlow', bpm: 48 },
  { id: 'slow', bpm: 60 },
  { id: 'medium', bpm: 80 },
  { id: 'fast', bpm: 100 },
  { id: 'veryFast', bpm: 120 },
] as const;

export type PracticeTempoId = (typeof PRACTICE_TEMPOS)[number]['id'];

export interface PracticeSettings {
  tier: PracticeTier;
  noteCount: number;
  bpm: number;
}

export const DEFAULT_PRACTICE: PracticeSettings = {
  tier: 'beginner',
  noteCount: 3,
  bpm: 60,
};

export function practiceUsesPiano(tier: PracticeTier): boolean {
  return tier !== 'beginner';
}

/** Pitch set for the chosen practice system (one octave, C4–C5). */
export function practiceOpenKeys(tier: PracticeTier): string[] {
  if (tier === 'beginner') {
    return DIATONIC_KEYBOARD.map((note) => note.id);
  }
  const span = getPitchesForOctaveCount(1);
  if (tier === 'elementary') {
    return span.filter((pitch) => !pitch.isBlack).map((pitch) => pitch.id);
  }
  return span.map((pitch) => pitch.id);
}

export function beatMsFromBpm(bpm: number): number {
  const safe = Math.max(36, Math.min(160, bpm));
  return Math.max(80, Math.round(60000 / safe));
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/** Single-note memory sequence. Repeats only when the count exceeds the pitch set. */
export function buildPracticeSequence(
  openKeys: string[],
  noteCount: number,
): SequenceEvent[] {
  const count = Math.max(1, Math.min(16, Math.floor(noteCount)));
  const pool = openKeys.length > 0 ? openKeys : ['C4'];
  const notes: string[] = [];
  let bag = shuffle(pool);
  while (notes.length < count) {
    if (bag.length === 0) bag = shuffle(pool);
    notes.push(bag.pop()!);
  }
  return notes.map((id) => ({
    noteIds: [id],
    instruments: ['piano'],
    durationBeats: 1,
  }));
}
