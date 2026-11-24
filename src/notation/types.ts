/** Scientific pitch letter (H is normalized to B). */
export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

/** Figurenotes shape name (by octave). */
export type FigureShapeName = 'cross' | 'square' | 'circle' | 'triangle';

/** One playable pitch in the game keyboard. */
export interface PitchId {
  letter: NoteLetter;
  /** Scientific octave (MVP uses 4 = middle-C octave / circles). */
  octave: number;
}

export interface FigureNoteDefinition extends PitchId {
  /** Stable id, e.g. "C4". */
  id: string;
  frequencyHz: number;
  color: string;
  shape: FigureShapeName;
  /** Estonian display label (C…H). */
  labelEt: string;
}

export function pitchIdString(letter: NoteLetter, octave: number): string {
  return `${letter}${octave}`;
}
