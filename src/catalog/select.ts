import type { InstrumentId } from '../audio/instruments';
import type { LevelConfig } from '../game/levelRules';
import type { SequenceEvent } from '../game/types';
import { BEATS_PER_BAR } from '../game/rhythm';
import { CAMPAIGN_MELODIES } from './melodies';
import { getStyleWeights, pickStyle } from './styles';
import type { CatalogMelody, MusicalStyle } from './types';
import { melodyFitsOpenKeys, pitchSetMidiSpan } from './validate';

export interface CatalogPickOptions {
  openKeys: readonly string[];
  config: LevelConfig;
  /** Prefer this style; otherwise weighted by level. */
  style?: MusicalStyle;
  random?: () => number;
  catalog?: readonly CatalogMelody[];
}

function instrumentsFor(
  _config: LevelConfig,
  voiceCount: number,
  primary: InstrumentId,
): InstrumentId[] {
  return Array.from({ length: voiceCount }, () => primary);
}

/**
 * Filter catalog to entries that:
 * - match level window
 * - fit voice count
 * - fit phrase bar budget (≤ sequenceLength)
 * - use only currently open keys
 * - match style (if provided)
 */
export function queryCatalogMelodies(
  openKeys: readonly string[],
  config: LevelConfig,
  style?: MusicalStyle,
  catalog: readonly CatalogMelody[] = CAMPAIGN_MELODIES,
): CatalogMelody[] {
  const level = config.level;
  return catalog.filter((m) => {
    if (style && m.style !== style) return false;
    if (level < m.minLevel || level > m.maxLevel) return false;
    if (m.maxVoices > config.voices) return false;
    if (m.bars > config.sequenceLength) return false;
    if (!melodyFitsOpenKeys(m, openKeys)) return false;
    return true;
  });
}

/**
 * Prefer smaller pitch-range folk early; within a pool, weight by inverse span
 * for folk and uniform otherwise.
 */
export function pickCatalogMelody(
  candidates: readonly CatalogMelody[],
  style: MusicalStyle,
  random: () => number = Math.random,
): CatalogMelody | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0]!;

  if (style === 'folk') {
    const scored = candidates.map((m) => ({
      m,
      // Smaller range → higher weight
      w: 1 / (1 + pitchSetMidiSpan(m.pitchSet)),
    }));
    const total = scored.reduce((s, x) => s + x.w, 0);
    let r = random() * total;
    for (const row of scored) {
      r -= row.w;
      if (r <= 0) return row.m;
    }
    return scored[scored.length - 1]!.m;
  }

  const idx = Math.floor(random() * candidates.length);
  return candidates[idx] ?? null;
}

/** Render catalog melody → gameplay sequence (no style field on events). */
export function renderCatalogMelody(
  melody: CatalogMelody,
  config: LevelConfig,
): SequenceEvent[] {
  const primary = config.instrument;
  const budgetBeats = Math.max(1, config.sequenceLength) * BEATS_PER_BAR;
  const trimmed: CatalogMelody['events'] = [];
  let filled = 0;
  for (const ev of melody.events) {
    if (filled >= budgetBeats - 0.001) break;
    trimmed.push(ev);
    filled += ev.durationBeats;
  }
  const events = trimmed.length > 0 ? trimmed : melody.events.slice(0, 1);
  return events.map((ev) => {
    const noteIds = [...ev.pitchIds];
    return {
      noteIds,
      instruments: instrumentsFor(config, noteIds.length, primary),
      durationBeats: ev.durationBeats,
    };
  });
}

/**
 * Try to select a style-weighted catalog phrase that fits openKeys.
 * Returns null if nothing matches (caller should fall back).
 */
export function trySelectCatalogSequence(
  options: CatalogPickOptions,
): SequenceEvent[] | null {
  const {
    openKeys,
    config,
    random = Math.random,
    catalog = CAMPAIGN_MELODIES,
  } = options;

  if (openKeys.length === 0) return null;

  const weights = getStyleWeights(config.level);
  const styleOrder: MusicalStyle[] = options.style
    ? [options.style]
    : (['folk', 'classical', 'pop', 'jazz'] as MusicalStyle[])
        .filter((s) => weights[s] > 0)
        .sort((a, b) => weights[b]! - weights[a]!);

  // Primary pick by weighted style, then try other positive-weight styles.
  const preferred = options.style ?? pickStyle(config.level, random);
  const tryStyles = [
    preferred,
    ...styleOrder.filter((s) => s !== preferred),
  ];

  for (const style of tryStyles) {
    if (weights[style] <= 0 && !options.style) continue;
    const candidates = queryCatalogMelodies(openKeys, config, style, catalog);
    const picked = pickCatalogMelody(candidates, style, random);
    if (picked) {
      const rendered = renderCatalogMelody(picked, config);
      if (rendered.length > 0) return rendered;
    }
  }

  // Last resort: any in-range melody for this level (ignore style weights).
  const any = queryCatalogMelodies(openKeys, config, undefined, catalog);
  const picked = pickCatalogMelody(any, preferred, random);
  if (!picked) return null;
  const rendered = renderCatalogMelody(picked, config);
  return rendered.length > 0 ? rendered : null;
}
