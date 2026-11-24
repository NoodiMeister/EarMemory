/**
 * EarMemory linear difficulty through level 1000
 *
 * PHASE A — learning (L1–24): note-count sequences, not bar phrases.
 *   L1–3: 2 adjacent keys / 1 note (several pairs)
 *   L4–6: 3 keys / 2 notes (adjacent and skip-one, locked keys in between)
 *   L7–9: 4/3 · L10–12: 5/4
 *   L13–15: 6/5 · L16–18: 7/6 · L19–21: 8/7 · L22–24: all keys / 8 notes
 *   Up to 3 free listen-replays; 4th+ costs a life.
 * PHASE B (25+): full piano keyboard; advanced ear training.
 *
 * Curriculum eras (content roadmap):
 *   1–279   famous / familiar phrases (hooks → longer motifs)
 *   280–499 variations, jazz, modes
 *   500–699 atonal gate
 *   700–849 deep atonal
 *   850–1000 master / gauntlet
 *
 * Harmony teaching gates (must pass once before unlocking):
 *   before L67  → triad lesson (kolmkõlad)
 *   before L280 → tetrad / jazz-7th lesson
 *
 * Voices: 47 dyad → 67 triad → 280 tetrad (4 häält)
 *
 * sequenceLength:
 *   L1–24     → learning note count (1…8)
 *   L25–279   → phrase bars 8…16
 *   L280–650  → 16…24
 *   L651–1000 → 24…32
 *
 * Rhythm (see rhythm.ts):
 *   L1–12 half · L13–24 quarter · L25–50 sparse 1/8 ·
 *   L51–69 1/4+1/8 · L70 4/16 · L71–93 1/8+2/16 · L94+ dense 16ths
 */

import {
  getInstrumentForLevel,
  type InstrumentId,
} from '../audio/instruments';
import {
  FOUNDATION_END,
  foundationSequenceLength,
  getFoundationOpenKeys,
  unlockedBlackKeyCount,
  usesFigurenotePiano,
} from './keyboardProgress';
import { getDominantStyle, type MusicalStyle } from '../catalog';
import { getPitchesForOctaveCount } from '../notation/pitches';
import {
  getOctaveCountForLevel,
  getOctaveRangeLabel,
  type OctaveSpan,
} from './octaveRange';
import { getBeatMsForLevel, getBpmForLevel, getRhythmLabel } from './rhythm';

export const MAX_LEVEL = 1000;
export { FOUNDATION_END };

/** Hard cap on phrase length in bars (L651–1000). */
export const MAX_PHRASE_BARS = 32;
/** @deprecated Alias — prefer MAX_PHRASE_BARS. */
export const MAX_SEQUENCE = MAX_PHRASE_BARS;

/** Phrase-length caps (bars) by curriculum band. */
export const PHRASE_BARS = {
  /** L1 start (short phrases for beginners) */
  foundationMin: 2,
  /** L1–23 peak */
  foundation: 8,
  /** L24–279 */
  familiar: 16,
  /** L280–650 */
  variations: 24,
  /** L651–1000 */
  master: 32,
} as const;

export const ADVANCED = {
  clarinet: 24,
  vibraphone: 35,
  dyadSingle: 47,
  dyadMulti: 59,
  triad: 67,
  /** Four-voice / jazz sevenths gameplay + live tournaments unlock */
  tetrad: 280,
  /** Alias: online live tournaments open here */
  tournaments: 280,
} as const;

/** 16-bar phrase era begins after foundation (L25+). */
export const PHRASE_16_START = FOUNDATION_END + 1; // 25
/** 24-bar phrase era: L280–650 */
export const PHRASE_24_START = ADVANCED.tetrad; // 280
/** 32-bar phrase era: L651–1000 */
export const PHRASE_32_START = 651;

export const ELITE = {
  triadMulti: 134,
  hideFlash: 200,
  orderedChord: 267,
  /** Jazz progressions become the sequence source */
  jazzProgressions: 300,
  mixedVoices: 334,
  tightIntervals: 400,
  reverseAnswer: 467,
  /** Atonal world opens; sequence length may rise toward 32 */
  atonal: 500,
  deepAtonal: 700,
  gauntlet: 850,
  finale: 1000,
} as const;

export type KeyboardMode = 'figurenotes' | 'piano';

export interface LevelConfig {
  level: number;
  openKeyCount: number;
  /** Phrase length in bars (taktiline fraas); drives listen/answer event count. */
  sequenceLength: number;
  /** Playable octave span (1–3, capped). */
  octaveCount: OctaveSpan;
  allowOneRepeat: boolean;
  instrument: InstrumentId;
  voices: number;
  multiTimbre: boolean;
  advancedPhase: boolean;
  keyboardMode: KeyboardMode;
  /** L12–23: piano layout with figurenote-coloured white keys. */
  figurenoteWhites: boolean;
  /** Prefer jazz chord voicings from the chord dictionary. */
  useJazzChords: boolean;
  /** Build sequences from ii–V–I style progressions. */
  useProgressions: boolean;
  /** L500+: atonal curriculum era (content / sequence policy). */
  atonalPhase: boolean;
  /** L700+: deep atonal era. */
  deepAtonalPhase: boolean;
  hideFlash: boolean;
  orderedChord: boolean;
  mixedVoices: boolean;
  tightIntervals: boolean;
  reverseAnswer: boolean;
  /** Quarter-note BPM (L1=60 → L24=80 → L59+=100). */
  bpm: number;
  /** Quarter-note pulse (ms); event durations = durationBeats × beatMs. */
  beatMs: number;
  /** Default quarter-note duration (alias of beatMs). */
  noteDurationMs: number;
  /** Legacy inter-note gap when not using per-event rhythm slots. */
  gapMs: number;
  rhythmLabel: string;
  /** Dominant musical style for catalog selection at this level. */
  style: MusicalStyle;
  difficultyIndex: number;
  bandLabel: string;
}

function clampLevel(level: number): number {
  return Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
}

export function advancedProgress(level: number): number {
  const n = clampLevel(level);
  if (n <= FOUNDATION_END) return 0;
  return (n - FOUNDATION_END) / (MAX_LEVEL - FOUNDATION_END);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

/**
 * Sequence length for the level.
 * L1–24: learning note count. L25+: phrase length in bars.
 */
export function getSequenceLengthForLevel(level: number): number {
  const n = clampLevel(level);

  if (n <= FOUNDATION_END) {
    return foundationSequenceLength(n);
  }

  if (n < PHRASE_24_START) {
    const t = clamp01((n - (FOUNDATION_END + 1)) / (PHRASE_24_START - 1 - (FOUNDATION_END + 1)));
    return Math.round(lerp(PHRASE_BARS.foundation, PHRASE_BARS.familiar, t));
  }

  if (n < PHRASE_32_START) {
    const t = clamp01((n - PHRASE_24_START) / (PHRASE_32_START - 1 - PHRASE_24_START));
    return Math.round(lerp(PHRASE_BARS.familiar, PHRASE_BARS.variations, t));
  }

  const t = clamp01((n - PHRASE_32_START) / (MAX_LEVEL - PHRASE_32_START));
  return Math.min(
    MAX_PHRASE_BARS,
    Math.round(lerp(PHRASE_BARS.variations, PHRASE_BARS.master, t)),
  );
}

export function getVoicesForLevel(level: number): number {
  const n = clampLevel(level);
  if (n >= ADVANCED.tetrad) return 4;
  if (n >= ADVANCED.triad) return 3;
  if (n >= ADVANCED.dyadSingle) return 2;
  return 1;
}

export function getMultiTimbreForLevel(level: number): boolean {
  const n = clampLevel(level);
  if (n >= ELITE.triadMulti) return true;
  return n >= ADVANCED.dyadMulti && getVoicesForLevel(n) >= 2;
}

/** Which harmony lesson is required before this level (if any). */
export function requiredHarmonyLesson(
  level: number,
): 'triad' | 'tetrad' | null {
  const n = clampLevel(level);
  if (n >= ADVANCED.tetrad) return 'tetrad';
  if (n >= ADVANCED.triad) return 'triad';
  return null;
}

function getSpan(level: number): { openKeyCount: number; sequenceLength: number } {
  const n = clampLevel(level);
  const sequenceLength = getSequenceLengthForLevel(n);

  if (n > FOUNDATION_END) {
    return { openKeyCount: 13, sequenceLength };
  }
  return {
    openKeyCount: getFoundationOpenKeys(n).length,
    sequenceLength,
  };
}

export function getBandLabel(level: number): string {
  const n = clampLevel(level);
  if (n >= ELITE.gauntlet) return 'Meister · täisraskus';
  if (n >= ELITE.deepAtonal) return 'Atonaalsus II';
  if (n >= ELITE.atonal) return 'Atonaalsus';
  if (n >= ELITE.reverseAnswer) return 'Tagurpidi vastus';
  if (n >= ELITE.tightIntervals) return 'Tihedad intervallid';
  if (n >= ELITE.mixedVoices) return 'Segatud hääled';
  if (n >= ELITE.jazzProgressions) return 'Jazz-järgnemused';
  if (n >= ADVANCED.tetrad) return 'Variatsioonid · jazz';
  if (n >= ELITE.orderedChord) return 'Järjestatud kooskõla';
  if (n >= ELITE.hideFlash) return 'Ilma viipeta';
  if (n >= ELITE.triadMulti) return 'Kolmehäälne · 3 pilli';
  if (n >= ADVANCED.triad) return `${getRhythmLabel(n)} · kolmehäälne`;
  if (n >= ADVANCED.dyadMulti) return 'Kahenäälne · kaks pilli';
  if (n >= ADVANCED.dyadSingle) return 'Kahenäälne · üks pill';
  if (n >= ADVANCED.vibraphone) return 'Vibrafon · klaveriklahvid';
  if (n > FOUNDATION_END && n >= ADVANCED.clarinet) {
    return `${getRhythmLabel(n)} · ${getOctaveRangeLabel(n)}`;
  }
  // L1–24: no separate phase label in the UI.
  return '';
}

export function getLevelConfig(level: number): LevelConfig {
  const safeLevel = clampLevel(level);
  const { openKeyCount, sequenceLength } = getSpan(safeLevel);
  const octaveCount = getOctaveCountForLevel(safeLevel);
  const spanKeyCount = getPitchesForOctaveCount(octaveCount).length;
  const voices = getVoicesForLevel(safeLevel);
  const multiTimbre = getMultiTimbreForLevel(safeLevel);
  const advancedPhase = safeLevel > FOUNDATION_END;
  const figurenoteWhites = usesFigurenotePiano(safeLevel);
  const t = advancedProgress(safeLevel);
  const gauntlet = safeLevel >= ELITE.gauntlet;
  const atonalPhase = safeLevel >= ELITE.atonal;
  const deepAtonalPhase = safeLevel >= ELITE.deepAtonal;

  // Ear training: never show key highlights during listen/playback.
  const hideFlash = true;
  const orderedChord = gauntlet || safeLevel >= ELITE.orderedChord;
  const mixedVoices = gauntlet || safeLevel >= ELITE.mixedVoices;
  const tightIntervals = gauntlet || safeLevel >= ELITE.tightIntervals;
  const reverseAnswer = gauntlet || safeLevel >= ELITE.reverseAnswer;
  const useJazzChords = voices >= 3;
  const useProgressions = safeLevel >= ELITE.jazzProgressions;

  // L10–12 (5 keys / 4 notes): one repeated pitch allowed in the sequence.
  const allowOneRepeat =
    (!advancedPhase && openKeyCount === 5 && sequenceLength === 4 && voices === 1) ||
    (advancedPhase && sequenceLength >= 10 && safeLevel % 7 === 0);

  const bpm = getBpmForLevel(safeLevel);
  const beatMs = getBeatMsForLevel(safeLevel);
  const noteDurationMs = beatMs;
  const gapMs = Math.round(beatMs * 0.15);
  const rhythmLabel = getRhythmLabel(safeLevel);
  const style = getDominantStyle(safeLevel);

  let difficultyIndex: number;
  if (!advancedPhase) {
    difficultyIndex = sequenceLength + unlockedBlackKeyCount(safeLevel);
  } else {
    const eliteBonus =
      (hideFlash ? 3 : 0) +
      (orderedChord ? 3 : 0) +
      (mixedVoices ? 4 : 0) +
      (tightIntervals ? 3 : 0) +
      (reverseAnswer ? 5 : 0) +
      (useProgressions ? 4 : 0) +
      (atonalPhase ? 4 : 0) +
      (deepAtonalPhase ? 4 : 0) +
      (voices >= 4 ? 5 : 0) +
      (gauntlet ? 6 : 0) +
      Math.max(0, sequenceLength - PHRASE_BARS.familiar);
    difficultyIndex = Math.min(
      100,
      Math.round(8 + t * 70 + (voices - 1) * 4 + (multiTimbre ? 3 : 0) + eliteBonus),
    );
  }

  const keyboardMode: KeyboardMode =
    advancedPhase || figurenoteWhites ? 'piano' : 'figurenotes';

  return {
    level: safeLevel,
    openKeyCount: advancedPhase ? spanKeyCount : openKeyCount,
    sequenceLength,
    octaveCount,
    allowOneRepeat,
    instrument: getInstrumentForLevel(safeLevel),
    voices,
    multiTimbre,
    advancedPhase,
    keyboardMode,
    figurenoteWhites,
    useJazzChords,
    useProgressions,
    atonalPhase,
    deepAtonalPhase,
    hideFlash,
    orderedChord,
    mixedVoices,
    tightIntervals,
    reverseAnswer,
    bpm,
    beatMs,
    noteDurationMs,
    gapMs,
    rhythmLabel,
    style,
    difficultyIndex,
    bandLabel: getBandLabel(safeLevel),
  };
}

export function getOpenKeyCountForLevel(level: number): number {
  return getLevelConfig(level).openKeyCount;
}

export function getDifficultyIndex(level: number): number {
  return getLevelConfig(level).difficultyIndex;
}

export function isMaxLevel(level: number): boolean {
  return clampLevel(level) >= MAX_LEVEL;
}
