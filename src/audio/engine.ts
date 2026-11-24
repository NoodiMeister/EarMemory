/**
 * Web Audio engine for EarMemory.
 * Piano plays the sample library in public/audio/piano/ (developer files,
 * not shown in the game). Other instruments stay additive / wave-shaped.
 * Samples are bundled, so playback works offline in the browser and in
 * Capacitor WebViews (iOS / Android). If a sample is missing, piano falls
 * back to the oscillator preset.
 */

import {
  getInstrumentPreset,
  type InstrumentId,
  type InstrumentPreset,
} from './instruments';
import { playPianoSample, preparePianoLibrary } from './pianoLibrary';

export interface PlayNoteOptions {
  frequencyHz: number;
  /** Note sounding length in ms (default 520). */
  durationMs?: number;
  /** Peak gain override 0–1 (default = instrument preset). */
  gain?: number;
  /** Timbre; default piano. */
  instrument?: InstrumentId;
}

export interface PlaySequenceOptions {
  frequenciesHz: number[];
  noteDurationMs?: number;
  /** Silence between notes in ms (default 420). */
  gapMs?: number;
  gain?: number;
  instrument?: InstrumentId;
  /** Called with 0-based index just before each note starts. */
  onNoteStart?: (index: number) => void;
  signal?: AbortSignal;
}

let sharedContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let limiter: DynamicsCompressorNode | null = null;
let masterVolume = 0.85;

function getContext(): AudioContext {
  if (!sharedContext) {
    sharedContext = new AudioContext();
  }
  return sharedContext;
}

function getOutputChain(ctx: AudioContext): AudioNode {
  if (!masterGain || masterGain.context !== ctx) {
    masterGain = ctx.createGain();
    masterGain.gain.value = masterVolume;

    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 18;
    limiter.ratio.value = 4;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.12;

    masterGain.connect(limiter);
    limiter.connect(ctx.destination);
  }
  return masterGain;
}

/** 0–1 master level (persists for the session). */
export function setMasterVolume(value: number): void {
  masterVolume = Math.max(0, Math.min(1, value));
  if (masterGain) {
    masterGain.gain.value = masterVolume;
  }
}

export function getMasterVolume(): number {
  return masterVolume;
}

/** Call from a user gesture so iOS / Chrome allow sound. */
export async function unlockAudio(): Promise<void> {
  const ctx = getContext();
  getOutputChain(ctx);
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }
  const buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(getOutputChain(ctx));
  src.start(0);
  await preparePianoLibrary(ctx);
}

/** Resume audio, finish loading the piano library, then play. */
export function playUnlocked(options: PlayNoteOptions): void {
  void unlockAudio()
    .catch(() => undefined)
    .then(() => {
      playNote(options);
    });
}

function scheduleEnvelope(
  amp: GainNode,
  peak: number,
  now: number,
  durationSec: number,
  preset: InstrumentPreset,
): void {
  const attack = Math.min(0.2, Math.max(0.008, durationSec * preset.attackRatio));
  const release = Math.min(0.35, Math.max(0.05, durationSec * preset.releaseRatio));
  const sustainStart = now + attack;
  const releaseStart = Math.max(sustainStart + 0.02, now + durationSec - release);
  const sustainLevel = Math.max(0.0001, peak * preset.sustain);

  amp.gain.cancelScheduledValues(now);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), now + attack);
  amp.gain.exponentialRampToValueAtTime(sustainLevel, releaseStart);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
}

function attachVibrato(
  ctx: AudioContext,
  osc: OscillatorNode,
  preset: InstrumentPreset,
  now: number,
  durationSec: number,
): void {
  if (!preset.vibratoCents || !preset.vibratoHz) return;

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(preset.vibratoHz, now);

  const lfoGain = ctx.createGain();
  // Detune is in cents.
  lfoGain.gain.setValueAtTime(preset.vibratoCents, now);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.detune);
  lfo.start(now);
  lfo.stop(now + durationSec + 0.05);
}

/**
 * Plays one note. Piano uses the sample library when it is decoded;
 * otherwise (and for every other instrument) this builds the oscillator preset.
 */
export function playNote({
  frequencyHz,
  durationMs = 520,
  gain,
  instrument = 'piano',
}: PlayNoteOptions): void {
  const ctx = getContext();
  void ctx.resume();
  const output = getOutputChain(ctx);
  const preset = getInstrumentPreset(instrument);
  const peak = gain ?? preset.gain;

  if (
    instrument === 'piano' &&
    playPianoSample(ctx, output, frequencyHz, durationMs, peak)
  ) {
    return;
  }

  const now = ctx.currentTime;
  const durationSec = durationMs / 1000;
  const stopAt = now + durationSec + 0.05;

  const noteBus = ctx.createGain();
  noteBus.connect(output);
  scheduleEnvelope(noteBus, peak, now, durationSec, preset);

  for (const [ratio, relative] of preset.partials) {
    const osc = ctx.createOscillator();
    osc.type = ratio === 1 ? preset.wave : 'sine';
    osc.frequency.setValueAtTime(frequencyHz * ratio, now);
    attachVibrato(ctx, osc, preset, now, durationSec);

    const partialGain = ctx.createGain();
    partialGain.gain.setValueAtTime(relative, now);

    osc.connect(partialGain);
    partialGain.connect(noteBus);
    osc.start(now);
    osc.stop(stopAt);
  }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

/** Plays frequencies one by one with a clear pause between them. */
export async function playSequence({
  frequenciesHz,
  noteDurationMs = 520,
  gapMs = 420,
  gain,
  instrument = 'piano',
  onNoteStart,
  signal,
}: PlaySequenceOptions): Promise<void> {
  await unlockAudio();
  for (let i = 0; i < frequenciesHz.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    onNoteStart?.(i);
    playNote({
      frequencyHz: frequenciesHz[i]!,
      durationMs: noteDurationMs,
      gain,
      instrument,
    });
    await sleep(noteDurationMs + gapMs, signal);
  }
}

export interface HarmonyVoice {
  frequencyHz: number;
  instrument?: InstrumentId;
}

export interface PlayEventSequenceOptions {
  events: HarmonyVoice[][];
  /** Fallback when durationsMs[i] is missing. */
  noteDurationMs?: number;
  /** Per-event sounding slots (ms). Rhythm curriculum uses this. */
  durationsMs?: number[];
  /**
   * Silence fraction at the end of each slot (0–0.4).
   * Slot wait = duration; note sounds for (1 - articulationGap) of the slot.
   */
  articulationGap?: number;
  /** @deprecated Prefer articulationGap; used only when durationsMs is absent. */
  gapMs?: number;
  onEventStart?: (index: number) => void;
  signal?: AbortSignal;
}

/** Play several pitches at once (chord / harmony). */
export function playHarmony(
  voices: HarmonyVoice[],
  durationMs = 640,
): void {
  const scale = voices.length > 1 ? 1 / Math.sqrt(voices.length) : 1;
  for (const voice of voices) {
    const preset = getInstrumentPreset(voice.instrument ?? 'piano');
    playNote({
      frequencyHz: voice.frequencyHz,
      durationMs,
      instrument: voice.instrument ?? 'piano',
      gain: preset.gain * scale,
    });
  }
}

/** Plays mono notes or chords one event at a time. */
export async function playEventSequence({
  events,
  noteDurationMs = 640,
  durationsMs,
  articulationGap = 0.12,
  gapMs = 480,
  onEventStart,
  signal,
}: PlayEventSequenceOptions): Promise<void> {
  await unlockAudio();
  const gapFrac = Math.max(0, Math.min(0.4, articulationGap));
  for (let i = 0; i < events.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    onEventStart?.(i);
    const slotMs = durationsMs?.[i] ?? noteDurationMs;
    const soundMs = durationsMs
      ? Math.max(60, Math.round(slotMs * (1 - gapFrac)))
      : noteDurationMs;
    const voices = events[i] ?? [];
    if (voices.length === 1) {
      playNote({
        frequencyHz: voices[0]!.frequencyHz,
        durationMs: soundMs,
        instrument: voices[0]!.instrument ?? 'piano',
      });
    } else if (voices.length > 1) {
      playHarmony(voices, soundMs);
    }
    if (durationsMs) {
      await sleep(slotMs, signal);
    } else {
      await sleep(noteDurationMs + gapMs, signal);
    }
  }
}

export type { InstrumentId };
