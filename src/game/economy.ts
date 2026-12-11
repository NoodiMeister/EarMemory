import { FOUNDATION_END } from './keyboardProgress';

/** Max lives a player can hold during a level run. */
export const MAX_LIVES = 5;

/** Credits earned for one correctly answered note. */
export const CREDITS_PER_CORRECT_NOTE = 1;

/** Spendable credits for one life after a total wipe. Ranking credits stay. */
export const LIFE_CREDIT_COST = 10;

/**
 * L1–24: free “Kuula uuesti” presses after the first Mängi.
 * The 4th replay (and each further) costs 1 life.
 */
export const FOUNDATION_FREE_LISTEN_REPLAYS = 3;

export function canUseFoundationListenReplay(level: number): boolean {
  const n = Math.floor(level);
  return n >= 1 && n <= FOUNDATION_END;
}

/** True when this replay (0-based count before increment) still costs no life. */
export function isFreeListenReplay(replayCountBefore: number): boolean {
  return replayCountBefore < FOUNDATION_FREE_LISTEN_REPLAYS;
}

export function clampLives(lives: number): number {
  return Math.max(0, Math.min(MAX_LIVES, lives));
}

export function creditsForCorrectNotes(count: number): number {
  return Math.max(0, count) * CREDITS_PER_CORRECT_NOTE;
}
