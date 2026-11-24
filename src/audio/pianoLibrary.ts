/**
 * Developer-facing piano sample library.
 *
 * Files live in public/audio/piano/ (see LICENSE.txt there). The game never
 * lists or shows them — playNote() uses the decoded buffers when the
 * instrument is piano, and falls back to the oscillator preset if a file
 * fails to decode.
 *
 * Samples: Salamander Grand Piano, Alexander Holm, CC BY 3.0.
 * Reduced single-velocity set, one note every minor third from C3 to C6.
 * Pitches between samples are played by shifting playbackRate (at most
 * about one semitone).
 */

const A4_MIDI = 69;
const A4_HZ = 440;

const ZONES: ReadonlyArray<{ midi: number; file: string }> = [
  { midi: 48, file: 'C3.mp3' },
  { midi: 51, file: 'Ds3.mp3' },
  { midi: 54, file: 'Fs3.mp3' },
  { midi: 57, file: 'A3.mp3' },
  { midi: 60, file: 'C4.mp3' },
  { midi: 63, file: 'Ds4.mp3' },
  { midi: 66, file: 'Fs4.mp3' },
  { midi: 69, file: 'A4.mp3' },
  { midi: 72, file: 'C5.mp3' },
  { midi: 75, file: 'Ds5.mp3' },
  { midi: 78, file: 'Fs5.mp3' },
  { midi: 81, file: 'A5.mp3' },
  { midi: 84, file: 'C6.mp3' },
];

interface ZoneBuffer {
  midi: number;
  buffer: AudioBuffer;
}

let bank: ZoneBuffer[] | null = null;
let failed = false;

function sampleUrl(file: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}audio/piano/${file}`;
}

const fetched: Promise<Array<{ midi: number; raw: ArrayBuffer }>> = Promise.all(
  ZONES.map(async (zone) => {
    const response = await fetch(sampleUrl(zone.file));
    if (!response.ok) {
      throw new Error(`piano sample ${zone.file} (${response.status})`);
    }
    return { midi: zone.midi, raw: await response.arrayBuffer() };
  }),
);

let decoding: Promise<void> | null = null;

/** Fetch (already started) and decode into the shared AudioContext. */
export function preparePianoLibrary(ctx: AudioContext): Promise<void> {
  if (bank || failed) return Promise.resolve();
  if (!decoding) {
    decoding = (async () => {
      const zones = await fetched;
      bank = await Promise.all(
        zones.map(async (zone) => ({
          midi: zone.midi,
          buffer: await ctx.decodeAudioData(zone.raw.slice(0)),
        })),
      );
    })().catch((err: unknown) => {
      failed = true;
      decoding = null;
      console.warn('Piano sample library unavailable; using synthesizer.', err);
    });
  }
  return decoding;
}

function nearestZone(midi: number): ZoneBuffer | null {
  if (!bank || bank.length === 0) return null;
  let best = bank[0]!;
  let bestDist = Math.abs(best.midi - midi);
  for (let i = 1; i < bank.length; i += 1) {
    const zone = bank[i]!;
    const dist = Math.abs(zone.midi - midi);
    if (dist < bestDist) {
      best = zone;
      bestDist = dist;
    }
  }
  return best;
}

/**
 * Play one acoustic-piano note. Returns false when the library is not ready
 * so the caller can use the oscillator fallback.
 */
export function playPianoSample(
  ctx: AudioContext,
  output: AudioNode,
  frequencyHz: number,
  durationMs: number,
  peakGain: number,
): boolean {
  const midi = A4_MIDI + 12 * Math.log2(frequencyHz / A4_HZ);
  const zone = nearestZone(midi);
  if (!zone) return false;

  const now = ctx.currentTime;
  const durationSec = Math.max(0.06, durationMs / 1000);
  const rate = 2 ** ((midi - zone.midi) / 12);
  const peak = Math.max(0.0001, peakGain);

  const source = ctx.createBufferSource();
  source.buffer = zone.buffer;
  source.playbackRate.setValueAtTime(rate, now);

  const amp = ctx.createGain();
  const fadeIn = 0.004;
  const fadeOut = Math.min(0.09, durationSec * 0.35);
  const releaseAt = now + Math.max(fadeIn + 0.02, durationSec - fadeOut);

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(peak, now + fadeIn);
  amp.gain.setValueAtTime(peak, releaseAt);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  source.connect(amp);
  amp.connect(output);
  source.start(now);
  source.stop(now + durationSec + 0.03);
  return true;
}
