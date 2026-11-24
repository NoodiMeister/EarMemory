import {
  clampSequenceToOpenKeys,
  sequenceFullyInRange,
  trySelectCatalogSequence,
} from '../catalog';
import {
  getInstrumentForLevel,
  pickDistinctGroupInstruments,
  type InstrumentId,
} from '../audio/instruments';
import {
  TRIAD_LESSON_QUALITIES,
  TETRAD_LESSON_QUALITIES,
  PROGRESSIONS,
  buildChordPitchIds,
  buildProgressionEvents,
  type ChordQuality,
  type ProgressionId,
} from '../notation/chords';
import { getNoteById } from '../notation/figurenotes';
import {
  getPitchById,
  getPitchesForOctaveCount,
  type PlayablePitch,
} from '../notation/pitches';
import {
  FOUNDATION_END,
  getFoundationOpenKeys,
  takeFoundationCombination,
} from './keyboardProgress';
import type { LevelConfig } from './levelRules';
import { getOctaveCountForLevel } from './octaveRange';
import { buildRhythmBeatList, getRhythmPalette } from './rhythm';
import type { SequenceEvent } from './types';

/** Default note duration in beats for foundation learning (half → quarter…). */
function foundationNoteDurationBeats(level: number): number {
  const palette = getRhythmPalette(level);
  const first = palette[0]?.pattern.steps[0];
  return first?.beats ?? 2;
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

function freqOf(id: string): number {
  return getNoteById(id)?.frequencyHz ?? 0;
}

function sortByPitch(ids: string[]): string[] {
  return [...ids].sort((a, b) => freqOf(a) - freqOf(b));
}

/** Pitch-class chroma 0–11 from an id like Fs4 / B3. */
function chromaOf(id: string): number | null {
  const pitch = getPitchById(id);
  return pitch ? pitch.midi % 12 : null;
}

/**
 * Expand foundation (octave-4) unlocks across the allowed octave span
 * by matching pitch class (e.g. Fs4 → also Fs3 when 2+ octaves).
 */
function expandFoundationAcrossSpan(
  foundationIds: string[],
  span: PlayablePitch[],
): string[] {
  const chromas = new Set<number>();
  for (const id of foundationIds) {
    const c = chromaOf(id);
    if (c != null) chromas.add(c);
  }
  // Always include C5 when C4 unlocked (legacy diatonic top).
  const ids = span.filter((p) => chromas.has(p.midi % 12)).map((p) => p.id);
  return ids;
}

/**
 * Open keys for a level.
 * L1–3: rotating adjacent pairs. L4–6: rotating adjacent and skip-one trios.
 * L7–24: C-major growth (+ circle-of-fifths blacks from L22),
 * expanded across 1→2→3 octave spans.
 * Advanced (L25+): full chromatic within the octave cap (max 3).
 */
export function pickOpenKeys(level: number, fullPiano = false): string[] {
  const octaves = getOctaveCountForLevel(level);
  const span = getPitchesForOctaveCount(octaves);

  if (fullPiano) {
    return span.map((p) => p.id);
  }

  const foundation =
    takeFoundationCombination(level) ?? getFoundationOpenKeys(level);
  if (octaves === 1) return foundation;
  return expandFoundationAcrossSpan(foundation, span);
}

function pickHarmonyNotes(
  openKeys: string[],
  voices: number,
  tightIntervals: boolean,
): string[] {
  const sorted = sortByPitch(openKeys);
  if (sorted.length <= voices) return sorted.slice(0, voices);

  if (tightIntervals) {
    const maxStart = Math.max(0, sorted.length - voices);
    const start = Math.floor(Math.random() * (maxStart + 1));
    return sorted.slice(start, start + voices);
  }

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const start = Math.floor(Math.random() * sorted.length);
    const picked: string[] = [sorted[start]!];
    for (let i = start + 1; i < sorted.length && picked.length < voices; i += 1) {
      picked.push(sorted[i]!);
    }
    if (picked.length === voices) return picked;
  }

  return sorted.slice(0, voices);
}

function instrumentsForEvent(config: LevelConfig, voiceCount: number): InstrumentId[] {
  if (config.multiTimbre && voiceCount >= 2) {
    return pickDistinctGroupInstruments(config.level, voiceCount);
  }
  const primary = getInstrumentForLevel(config.level);
  return Array.from({ length: voiceCount }, () => primary);
}

function buildMonoPitches(
  openKeys: string[],
  eventCount: number,
  allowOneRepeat: boolean,
): string[] {
  if (openKeys.length === 0 || eventCount < 1) return [];

  if (allowOneRepeat && eventCount >= 2) {
    const uniqueCount = eventCount - 1;
    const uniquePool = shuffle(openKeys);
    const uniques = uniquePool.slice(0, Math.min(uniqueCount, uniquePool.length));
    while (uniques.length < uniqueCount) {
      uniques.push(openKeys[uniques.length % openKeys.length]!);
    }
    const duplicate = uniques[Math.floor(Math.random() * uniques.length)]!;
    return shuffle([...uniques, duplicate]);
  }

  const distinct = shuffle(openKeys).slice(0, Math.min(eventCount, openKeys.length));
  while (distinct.length < eventCount) {
    const candidate = openKeys.find((id) => !distinct.includes(id));
    distinct.push(candidate ?? openKeys[distinct.length % openKeys.length]!);
  }
  return shuffle(distinct);
}

function voiceCountForSlot(config: LevelConfig): number {
  const maxV = Math.max(1, Math.min(4, config.voices));
  if (!config.mixedVoices) return maxV;
  return 1 + Math.floor(Math.random() * maxV);
}

function jazzChordEvent(
  config: LevelConfig,
  openKeys: string[],
  voices: number,
  durationBeats: number,
): SequenceEvent | null {
  const open = new Set(openKeys);
  const pool: ChordQuality[] =
    voices >= 4 ? [...TETRAD_LESSON_QUALITIES] : [...TRIAD_LESSON_QUALITIES];
  const quality = pool[Math.floor(Math.random() * pool.length)]!;
  const rootCandidates = shuffle(openKeys).filter((rootId) => {
    const built = buildChordPitchIds(rootId, quality, voices);
    return built != null && built.length >= 2 && built.every((id) => open.has(id));
  });
  if (rootCandidates.length === 0) return null;
  const noteIds = buildChordPitchIds(rootCandidates[0]!, quality, voices);
  if (!noteIds || noteIds.length < 2) return null;
  return {
    noteIds: sortByPitch(noteIds),
    instruments: instrumentsForEvent(config, noteIds.length),
    durationBeats,
  };
}

function progressionSequence(
  config: LevelConfig,
  openKeys: string[],
): SequenceEvent[] {
  const open = new Set(openKeys);
  const ids = Object.keys(PROGRESSIONS) as ProgressionId[];
  const id = ids[Math.floor(Math.random() * ids.length)]!;
  const tonic = openKeys.includes('C4') ? 'C4' : (openKeys[0] ?? 'C4');
  const built = buildProgressionEvents(id, tonic, Math.min(4, config.voices));
  const beatList = buildRhythmBeatList(config.level, config.sequenceLength);
  const events: SequenceEvent[] = [];
  for (let i = 0; i < beatList.length; i += 1) {
    const src = built[i % built.length];
    if (!src) continue;
    const noteIds = sortByPitch(src.noteIds.filter((n) => open.has(n)));
    if (noteIds.length === 0) continue;
    events.push({
      noteIds,
      instruments: instrumentsForEvent(config, noteIds.length),
      durationBeats: beatList[i]!,
    });
  }
  return events;
}

/** Ensure playback never includes notes outside openKeys. */
function finalizeSequence(
  sequence: SequenceEvent[],
  openKeys: string[],
): SequenceEvent[] {
  if (sequenceFullyInRange(sequence, openKeys)) return sequence;
  return clampSequenceToOpenKeys(sequence, openKeys);
}

/**
 * L1–24 learning: exact note count from open keys (memory drill).
 * Does not expand via bar-filling rhythm cells.
 */
function generateFoundationLearningSequence(
  openKeys: string[],
  config: LevelConfig,
): SequenceEvent[] {
  const eventCount = config.sequenceLength;
  const durationBeats = foundationNoteDurationBeats(config.level);
  const notes = buildMonoPitches(openKeys, eventCount, config.allowOneRepeat);
  const instruments = instrumentsForEvent(config, 1);
  return Array.from({ length: eventCount }, (_, i) => ({
    noteIds: [notes[i] ?? openKeys[i % openKeys.length]!],
    instruments: [...instruments],
    durationBeats,
  }));
}

function generateRandomSequence(
  openKeys: string[],
  config: LevelConfig,
): SequenceEvent[] {
  const beatList = buildRhythmBeatList(config.level, config.sequenceLength);
  const eventCount = beatList.length;

  if (config.voices === 1 && !config.mixedVoices) {
    const notes = buildMonoPitches(openKeys, eventCount, config.allowOneRepeat);
    const instruments = instrumentsForEvent(config, 1);
    return beatList.map((durationBeats, i) => ({
      noteIds: [notes[i] ?? openKeys[i % openKeys.length]!],
      instruments: [...instruments],
      durationBeats,
    }));
  }

  const events: SequenceEvent[] = [];
  const usedSignatures = new Set<string>();

  for (let i = 0; i < eventCount; i += 1) {
    const v = voiceCountForSlot(config);
    const durationBeats = beatList[i]!;
    let event: SequenceEvent | null = null;

    if (config.useJazzChords && v >= 3) {
      event = jazzChordEvent(config, openKeys, v, durationBeats);
    }

    if (!event) {
      let noteIds =
        v === 1
          ? [shuffle(openKeys)[0]!]
          : pickHarmonyNotes(openKeys, v, config.tightIntervals);
      noteIds = sortByPitch(noteIds);
      event = {
        noteIds,
        instruments: instrumentsForEvent(config, noteIds.length),
        durationBeats,
      };
    }

    let guard = 0;
    let sig = event.noteIds.join('+');
    while (usedSignatures.has(sig) && guard < 10) {
      if (config.useJazzChords && v >= 3) {
        event = jazzChordEvent(config, openKeys, v, durationBeats) ?? event;
      } else {
        const noteIds = sortByPitch(
          v === 1
            ? [shuffle(openKeys)[0]!]
            : pickHarmonyNotes(openKeys, v, config.tightIntervals),
        );
        event = {
          noteIds,
          instruments: instrumentsForEvent(config, noteIds.length),
          durationBeats,
        };
      }
      sig = event.noteIds.join('+');
      guard += 1;
    }
    usedSignatures.add(sig);
    events.push(event);
  }

  return events;
}

export function generateSequenceFromKeys(
  openKeys: string[],
  config: LevelConfig,
): SequenceEvent[] {
  if (openKeys.length === 0 || config.sequenceLength < 1) return [];

  // Learning phase: fixed note-count drills (L1 = 1 note, …).
  if (config.level <= FOUNDATION_END && !config.advancedPhase) {
    return finalizeSequence(
      generateFoundationLearningSequence(openKeys, config),
      openKeys,
    );
  }

  // Style-tagged catalog first (folk → classical → pop → jazz by level weights).
  const fromCatalog = trySelectCatalogSequence({ openKeys, config });
  if (fromCatalog && fromCatalog.length > 0) {
    const safe = finalizeSequence(fromCatalog, openKeys);
    if (safe.length > 0) return safe;
  }

  if (config.useProgressions && config.voices >= 3) {
    const prog = progressionSequence(config, openKeys);
    const safe = finalizeSequence(prog, openKeys);
    if (safe.length > 0) return safe;
  }

  return finalizeSequence(generateRandomSequence(openKeys, config), openKeys);
}

export function playbackOrder(
  sequence: SequenceEvent[],
  reverseAnswer: boolean,
): SequenceEvent[] {
  return reverseAnswer ? [...sequence].reverse() : sequence;
}
