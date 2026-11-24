/**
 * Figurenotes definitions aligned with NoodiMeister (noodimeister.ee):
 * - COLOR = note letter only
 * - SHAPE = octave only
 *   octave 2 → cross (X), 3 → square, 4 → circle, 5 → triangle
 * Colors: C red, D brown, E grey, F blue, G black, A yellow, B green
 */

import { getPitchById } from './pitches';
import type { FigureNoteDefinition, FigureShapeName, NoteLetter, PitchId } from './types';
import { pitchIdString } from './types';

export const FIGURE_NOTE_COLORS: Record<NoteLetter, string> = {
  C: '#E30613',
  D: '#89512E',
  E: '#C7BAB7',
  F: '#2563eb',
  G: '#000000',
  A: '#FFEA00',
  B: '#22c55e',
};

/** Estonian note letter labels (B → H). */
export const FIGURE_NOTE_LABELS_ET: Record<NoteLetter, string> = {
  C: 'C',
  D: 'D',
  E: 'E',
  F: 'F',
  G: 'G',
  A: 'A',
  B: 'H',
};

const NOTE_ORDER: NoteLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/** Equal temperament, A4 = 440 Hz. */
function frequencyHz(letter: NoteLetter, octave: number): number {
  const semitoneFromA4: Record<NoteLetter, number> = {
    C: -9,
    D: -7,
    E: -5,
    F: -4,
    G: -2,
    A: 0,
    B: 2,
  };
  const n = semitoneFromA4[letter] + (octave - 4) * 12;
  return 440 * 2 ** (n / 12);
}

export function getFigureShape(octave: number): FigureShapeName {
  if (octave <= 2) return 'cross';
  if (octave === 3) return 'square';
  if (octave === 4) return 'circle';
  return 'triangle';
}

export function getFigureColor(letter: NoteLetter): string {
  return FIGURE_NOTE_COLORS[letter];
}

export function definePitch(letter: NoteLetter, octave: number): FigureNoteDefinition {
  return {
    letter,
    octave,
    id: pitchIdString(letter, octave),
    frequencyHz: frequencyHz(letter, octave),
    color: getFigureColor(letter),
    shape: getFigureShape(octave),
    labelEt: FIGURE_NOTE_LABELS_ET[letter],
  };
}

/**
 * 8-note diatonic C-major keyboard for levels 1–11:
 * C4–B4 (circles) + C5 (triangle). From L12 blacks join on piano layout.
 */
export const DIATONIC_KEYBOARD: FigureNoteDefinition[] = [
  ...NOTE_ORDER.map((letter) => definePitch(letter, 4)),
  definePitch('C', 5),
];

/** @deprecated Use DIATONIC_KEYBOARD — kept as alias for free-play full set. */
export const MVP_KEYBOARD = DIATONIC_KEYBOARD;

export function getNoteById(id: string): FigureNoteDefinition | undefined {
  const figure = DIATONIC_KEYBOARD.find((n) => n.id === id);
  if (figure) return figure;
  // Bridge chromatic piano ids into a minimal figure-shaped record for audio lookup.
  const pitch = getPitchById(id);
  if (!pitch) return undefined;
  return {
    letter: 'C',
    octave: 4,
    id: pitch.id,
    frequencyHz: pitch.frequencyHz,
    color: '#888',
    shape: 'circle',
    labelEt: pitch.label,
  };
}

export function pitchesEqual(a: PitchId, b: PitchId): boolean {
  return a.letter === b.letter && a.octave === b.octave;
}

/** SVG path(s) in viewBox 0 0 100 100 — same geometry as NoodiMeister. */
export function getShapePaths(shape: FigureShapeName): string[] {
  switch (shape) {
    case 'cross':
      return [
        'M10 10 L30 10 L90 70 L90 90 L70 90 L10 30 Z',
        'M90 10 L70 10 L10 70 L10 90 L30 90 L90 30 Z',
      ];
    case 'square':
      return ['M5,5 h90 v90 h-90 z'];
    case 'circle':
      return ['M50,5 a45,45 0 1,0 0,90 a45,45 0 1,0 0,-90'];
    case 'triangle':
      return ['M50,5 L95,90 L5,90 z'];
  }
}

export function getFigureStroke(color: string): { stroke: string; strokeWidth: number } {
  const isBlack = color === '#000000' || color.toLowerCase() === 'black';
  return {
    stroke: isBlack ? 'none' : '#000',
    strokeWidth: isBlack ? 0 : 2,
  };
}
