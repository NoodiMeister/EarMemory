/**
 * Portrait listen clips: prefer a real PD recording (≤30s), else synth motif.
 */

import { publicAsset } from '../publicAsset';
import { playNote, unlockAudio } from './engine';

export interface MotifNote {
  /** MIDI note number (A4 = 69). */
  midi: number;
  durationMs: number;
  /** Silence after the note (default 40). */
  gapMs?: number;
}

export interface PortraitListenOptions {
  /** Path under public/, e.g. /awards/audio/beethoven.mp3 */
  audioSrc?: string | null;
  motif?: readonly MotifNote[];
  signal?: AbortSignal;
}

const MAX_CLIP_MS = 30_000;

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

let motifAbort: AbortController | null = null;
let activeAudio: HTMLAudioElement | null = null;

export function stopPortraitMotif(): void {
  motifAbort?.abort();
  motifAbort = null;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.removeAttribute('src');
    activeAudio.load();
    activeAudio = null;
  }
}

/** Estimated synth motif length in ms (notes + gaps). */
export function motifDurationMs(notes: readonly MotifNote[]): number {
  let total = 0;
  for (const n of notes) {
    total += n.durationMs + (n.gapMs ?? 40);
  }
  return Math.min(MAX_CLIP_MS, total);
}

async function playRecording(
  audioSrc: string,
  signal: AbortSignal,
): Promise<boolean> {
  await unlockAudio();
  const audio = new Audio(publicAsset(audioSrc));
  activeAudio = audio;
  audio.preload = 'auto';

  const stopAt = window.setTimeout(() => {
    try {
      audio.pause();
    } catch {
      // ignore
    }
  }, MAX_CLIP_MS);

  return new Promise((resolve) => {
    const cleanup = () => {
      window.clearTimeout(stopAt);
      signal.removeEventListener('abort', onAbort);
      audio.onended = null;
      audio.onerror = null;
      if (activeAudio === audio) activeAudio = null;
    };

    const onAbort = () => {
      audio.pause();
      cleanup();
      resolve(true);
    };

    signal.addEventListener('abort', onAbort, { once: true });

    audio.onended = () => {
      cleanup();
      resolve(true);
    };

    audio.onerror = () => {
      cleanup();
      resolve(false);
    };

    void audio.play().catch(() => {
      cleanup();
      resolve(false);
    });
  });
}

async function playSynthMotif(
  notes: readonly MotifNote[],
  signal: AbortSignal,
): Promise<void> {
  await unlockAudio();
  let elapsed = 0;
  for (const note of notes) {
    if (signal.aborted || elapsed >= MAX_CLIP_MS) break;
    const remaining = MAX_CLIP_MS - elapsed;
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
    await sleep(wait, signal);
  }
}

/**
 * Play award listen clip: recording first, synth motif as fallback.
 */
export async function playPortraitMotif(
  notesOrOptions: readonly MotifNote[] | PortraitListenOptions,
  maybeSignal?: AbortSignal,
): Promise<void> {
  stopPortraitMotif();
  const local = new AbortController();
  motifAbort = local;

  const options: PortraitListenOptions = Array.isArray(notesOrOptions)
    ? { motif: notesOrOptions as readonly MotifNote[], signal: maybeSignal }
    : (notesOrOptions as PortraitListenOptions);

  const onAbort = () => local.abort();
  options.signal?.addEventListener('abort', onAbort, { once: true });

  try {
    if (options.audioSrc) {
      const ok = await playRecording(options.audioSrc, local.signal);
      if (ok || local.signal.aborted) return;
    }
    if (options.motif && options.motif.length > 0) {
      await playSynthMotif(options.motif, local.signal);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    throw err;
  } finally {
    options.signal?.removeEventListener('abort', onAbort);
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
