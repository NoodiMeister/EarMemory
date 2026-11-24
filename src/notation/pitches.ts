/**
 * Shared pitch table: chromatic piano spanning up to 3 octaves (C3–C6).
 *
 * Level octave caps (see game/octaveRange.ts):
 *   1 octave  → C4–C5
 *   2 octaves → C3–C5
 *   3 octaves → C3–C6 (hard cap)
 */

export interface PlayablePitch {
  id: string;
  /** MIDI note number. */
  midi: number;
  frequencyHz: number;
  isBlack: boolean;
  /** Display label (Estonian: H for B). */
  label: string;
  /** White-key index within the full C3–C6 keyboard (only for white keys). */
  whiteIndex: number | null;
  /** Octave number for C (e.g. 4 for C4). */
  octave: number;
}

const A4_MIDI = 69;
const A4_HZ = 440;

/** Lowest pitch in the 3-octave instrument (C3). */
export const PIANO_MIDI_MIN = 48; // C3
/** Highest pitch in the 3-octave instrument (C6). */
export const PIANO_MIDI_MAX = 84; // C6

function hzFromMidi(midi: number): number {
  return A4_HZ * 2 ** ((midi - A4_MIDI) / 12);
}

const SHARP_TO_ID: Record<number, string> = {
  1: 'Cs',
  3: 'Ds',
  6: 'Fs',
  8: 'Gs',
  10: 'As',
};

const NATURAL_LABEL: Record<number, string> = {
  0: 'C',
  2: 'D',
  4: 'E',
  5: 'F',
  7: 'G',
  9: 'A',
  11: 'H',
};

function buildChromaticSpan(minMidi: number, maxMidi: number): PlayablePitch[] {
  const out: PlayablePitch[] = [];
  let whiteIndex = 0;
  for (let midi = minMidi; midi <= maxMidi; midi += 1) {
    const pc = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    const isBlack = pc === 1 || pc === 3 || pc === 6 || pc === 8 || pc === 10;
    let id: string;
    let label: string;
    if (isBlack) {
      const letter = SHARP_TO_ID[pc]!;
      id = `${letter}${octave}`;
      label =
        letter === 'Cs' ? 'C♯'
        : letter === 'Ds' ? 'D♯'
        : letter === 'Fs' ? 'F♯'
        : letter === 'Gs' ? 'G♯'
        : 'A♯';
    } else {
      const idLetter = NATURAL_LABEL[pc] === 'H' ? 'B' : NATURAL_LABEL[pc]!;
      id = `${idLetter}${octave}`;
      label = NATURAL_LABEL[pc]!;
    }
    out.push({
      id,
      midi,
      frequencyHz: hzFromMidi(midi),
      isBlack,
      label,
      whiteIndex: isBlack ? null : whiteIndex++,
      octave,
    });
  }
  return out;
}

/** Full instrument: C3–C6 (3 octaves). */
export const PIANO_KEYBOARD: PlayablePitch[] = buildChromaticSpan(
  PIANO_MIDI_MIN,
  PIANO_MIDI_MAX,
);

export const PIANO_WHITE_KEYS = PIANO_KEYBOARD.filter((p) => !p.isBlack);
export const PIANO_BLACK_KEYS = PIANO_KEYBOARD.filter((p) => p.isBlack);

const BY_ID = new Map(PIANO_KEYBOARD.map((p) => [p.id, p]));
const BY_MIDI = new Map(PIANO_KEYBOARD.map((p) => [p.midi, p]));

export function getPitchById(id: string): PlayablePitch | undefined {
  return BY_ID.get(id);
}

export function midiToId(midi: number): string | undefined {
  return BY_MIDI.get(midi)?.id;
}

/** Slice of the instrument for an octave span count (1–3). */
export function getPitchesForOctaveCount(octaves: 1 | 2 | 3): PlayablePitch[] {
  if (octaves <= 1) {
    return PIANO_KEYBOARD.filter((p) => p.midi >= 60 && p.midi <= 72); // C4–C5
  }
  if (octaves === 2) {
    return PIANO_KEYBOARD.filter((p) => p.midi >= 48 && p.midi <= 72); // C3–C5
  }
  return PIANO_KEYBOARD.slice(); // C3–C6
}

/** Re-index white keys for a visible span (0…n-1). */
export function withLocalWhiteIndex(pitches: PlayablePitch[]): PlayablePitch[] {
  let whiteIndex = 0;
  return pitches.map((p) => {
    if (p.isBlack) return { ...p, whiteIndex: null };
    return { ...p, whiteIndex: whiteIndex++ };
  });
}
