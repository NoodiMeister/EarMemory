/**
 * Play short public-domain composition motifs (synthesized, no recordings).
 * Clips are capped at 30 seconds.
 */

import { playNote, unlockAudio } from './engine';

export interface MotifNote {
  /** MIDI note number (A4 = 69). */
  midi: number;
  durationMs: number;
  /** Silence after the note (default 40). */
  gapMs?: number;
}

const MAX_MOTIF_MS = 30_000;

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

let motifAbort: AbortController | null = null;

export function stopPortraitMotif(): void {
  motifAbort?.abort();
  motifAbort = null;
}

/** Estimated motif length in ms (notes + gaps). */
export function motifDurationMs(notes: readonly MotifNote[]): number {
  let total = 0;
  for (const n of notes) {
    total += n.durationMs + (n.gapMs ?? 40);
  }
  return Math.min(MAX_MOTIF_MS, total);
}

export async function playPortraitMotif(
  notes: readonly MotifNote[],
  signal?: AbortSignal,
): Promise<void> {
  stopPortraitMotif();
  const local = new AbortController();
  motifAbort = local;

  const onAbort = () => local.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    await unlockAudio();
    let elapsed = 0;
    for (const note of notes) {
      if (local.signal.aborted || elapsed >= MAX_MOTIF_MS) break;
      const remaining = MAX_MOTIF_MS - elapsed;
      const durationMs = Math.min(note.durationMs, remaining);
      if (durationMs <= 0) break;
      playNote({
        frequencyHz: midiToHz(note.midi),
        durationMs,
        instrument: 'piano',
      });
      const gap = Math.min(note.gapMs ?? 40, Math.max(0, remaining - durationMs));
      const wait = durationMs + gap;
      elapsed += wait;
      await sleep(wait, local.signal);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    throw err;
  } finally {
    signal?.removeEventListener('abort', onAbort);
    if (motifAbort === local) motifAbort = null;
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = window.setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}
