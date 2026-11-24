import {
  pickDistinctGroupInstruments,
  getInstrumentForLevel,
  type InstrumentId,
} from '../audio/instruments';
import {
  TETRAD_LESSON_QUALITIES,
  buildChordPitchIds,
  type ChordQuality,
} from '../notation/chords';
import { getNoteById } from '../notation/figurenotes';
import { getPitchesForOctaveCount } from '../notation/pitches';
import { getLevelConfig } from '../game/levelRules';
import type { SequenceEvent } from '../game/types';
import { TOURNAMENT_UNLOCK_LEVEL } from './types';
import { createSeededRandom, seededPick, seededShuffle } from './seededRandom';

/** Tournaments use the full 3-octave cap. */
const TOURNAMENT_KEYS = getPitchesForOctaveCount(3).map((p) => p.id);

function sortByPitch(ids: string[]): string[] {
  return [...ids].sort(
    (a, b) =>
      (getNoteById(a)?.frequencyHz ?? 0) - (getNoteById(b)?.frequencyHz ?? 0),
  );
}

function instrumentsFor(level: number, voiceCount: number): InstrumentId[] {
  const config = getLevelConfig(level);
  if (config.multiTimbre && voiceCount >= 2) {
    return pickDistinctGroupInstruments(level, voiceCount);
  }
  const primary = getInstrumentForLevel(level);
  return Array.from({ length: voiceCount }, () => primary);
}

/**
 * Deterministic tournament sequence from a shared seed (all players hear the same).
 * Uses L280 tetrad / jazz chord pool; fixed short round length for live matches.
 */
export function generateTournamentSequence(
  seed: number,
  level = TOURNAMENT_UNLOCK_LEVEL,
): SequenceEvent[] {
  const random = createSeededRandom(seed);
  const config = getLevelConfig(level);
  const length = Math.min(8, Math.max(5, Math.round(config.sequenceLength * 0.45)));
  const openKeys = TOURNAMENT_KEYS;
  const events: SequenceEvent[] = [];
  const used = new Set<string>();

  for (let i = 0; i < length; i += 1) {
    let event: SequenceEvent | null = null;
    for (let attempt = 0; attempt < 16 && !event; attempt += 1) {
      const quality = seededPick(
        [...TETRAD_LESSON_QUALITIES] as ChordQuality[],
        random,
      );
      // Bias root via seeded index into keyboard candidates.
      const rootCandidates = openKeys.filter((id) => {
        const built = buildChordPitchIds(id, quality, 4);
        return built != null && built.length >= 3;
      });
      if (rootCandidates.length === 0) continue;
      const root = seededPick(rootCandidates, random);
      const noteIds = buildChordPitchIds(root, quality, 4);
      if (!noteIds) continue;
      const sorted = sortByPitch(noteIds);
      const sig = sorted.join('+');
      if (used.has(sig)) continue;
      used.add(sig);
      event = {
        noteIds: sorted,
        instruments: instrumentsFor(level, sorted.length),
        durationBeats: 1,
      };
    }
    if (!event) {
      const picks = seededShuffle(openKeys, random).slice(0, 4);
      event = {
        noteIds: sortByPitch(picks),
        instruments: instrumentsFor(level, 4),
        durationBeats: 1,
      };
    }
    events.push(event);
  }

  return events;
}

/** Re-export helper so bots/server share the same entry. */
export function tournamentOpenKeys(): string[] {
  return TOURNAMENT_KEYS;
}
