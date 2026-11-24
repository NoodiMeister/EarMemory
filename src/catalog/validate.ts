import { getPitchById } from '../notation/pitches';
import type { SequenceEvent } from '../game/types';
import type { CatalogMelody } from './types';

/** True if every pitch id is in the playable open-key set. */
export function pitchesWithinOpenKeys(
  pitchIds: readonly string[],
  openKeys: readonly string[],
): boolean {
  if (pitchIds.length === 0) return false;
  const open = new Set(openKeys);
  return pitchIds.every((id) => open.has(id));
}

/** Catalog entry fits currently available keyboard notes. */
export function melodyFitsOpenKeys(
  melody: CatalogMelody,
  openKeys: readonly string[],
): boolean {
  return pitchesWithinOpenKeys(melody.pitchSet, openKeys);
}

/**
 * Strip any out-of-range pitches from events.
 * Drops empty events. Returns [] if nothing remains.
 * Does not consult style — pitch ids only.
 */
export function clampSequenceToOpenKeys(
  sequence: SequenceEvent[],
  openKeys: readonly string[],
): SequenceEvent[] {
  const open = new Set(openKeys);
  const out: SequenceEvent[] = [];
  for (const ev of sequence) {
    const noteIds = ev.noteIds.filter((id) => open.has(id));
    if (noteIds.length === 0) continue;
    const instruments = noteIds.map(
      (_, i) => ev.instruments[i] ?? ev.instruments[0] ?? 'piano',
    );
    out.push({
      noteIds,
      instruments,
      durationBeats: ev.durationBeats,
    });
  }
  return out;
}

/** True when every note in the sequence is playable. */
export function sequenceFullyInRange(
  sequence: SequenceEvent[],
  openKeys: readonly string[],
): boolean {
  if (sequence.length === 0) return false;
  const open = new Set(openKeys);
  return sequence.every((ev) =>
    ev.noteIds.length > 0 && ev.noteIds.every((id) => open.has(id)),
  );
}

/** Midi span of a pitch id list (0 if unknown). */
export function pitchSetMidiSpan(pitchIds: readonly string[]): number {
  let min = Infinity;
  let max = -Infinity;
  for (const id of pitchIds) {
    const midi = getPitchById(id)?.midi;
    if (midi == null) continue;
    min = Math.min(min, midi);
    max = Math.max(max, midi);
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return 0;
  return max - min;
}
