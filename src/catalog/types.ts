/**
 * Campaign melody / phrase catalog — style-tagged sequences.
 * Style affects selection only; gameplay compares pitch ids, not style.
 */

export type MusicalStyle = 'folk' | 'classical' | 'pop' | 'jazz';

export const MUSICAL_STYLES: readonly MusicalStyle[] = [
  'folk',
  'classical',
  'pop',
  'jazz',
] as const;

/** One catalog note (mono) or chord tones sounding together. */
export interface CatalogEvent {
  /** Pitch ids (e.g. C4, E4). Order = low→high for chords when relevant. */
  pitchIds: string[];
  /** Length in quarter-note beats. */
  durationBeats: number;
}

export interface CatalogMelody {
  id: string;
  title: string;
  style: MusicalStyle;
  /** Phrase length in bars (4/4). */
  bars: number;
  /** Inclusive level window (pedagogical). */
  minLevel: number;
  maxLevel: number;
  /** Max simultaneous voices in any event. */
  maxVoices: number;
  /** All distinct pitch ids used (for fast range checks). */
  pitchSet: string[];
  events: CatalogEvent[];
  tags?: string[];
}
