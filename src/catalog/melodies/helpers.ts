import type { CatalogMelody } from '../types';

export function pitchSetOf(events: CatalogMelody['events']): string[] {
  const set = new Set<string>();
  for (const ev of events) {
    for (const id of ev.pitchIds) set.add(id);
  }
  return [...set];
}

export function melody(
  partial: Omit<CatalogMelody, 'pitchSet'> & { pitchSet?: string[] },
): CatalogMelody {
  return {
    ...partial,
    pitchSet: partial.pitchSet ?? pitchSetOf(partial.events),
  };
}
