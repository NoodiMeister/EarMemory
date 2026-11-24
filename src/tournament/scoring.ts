/** Points for one correctly completed harmony/event. */
export const POINTS_PER_EVENT = 100;

/** Max speed bonus per event (ms under budget). */
export const MAX_SPEED_BONUS = 40;

/** Target answer window after listening (ms). Faster = more bonus. */
export const SPEED_BUDGET_MS = 8000;

/** Penalty for a wrong key during tournament match. */
export const WRONG_NOTE_PENALTY = 25;

export function speedBonus(elapsedMs: number): number {
  if (elapsedMs <= 0) return MAX_SPEED_BONUS;
  const ratio = Math.max(0, 1 - elapsedMs / SPEED_BUDGET_MS);
  return Math.round(MAX_SPEED_BONUS * ratio);
}

export function scoreForCorrectEvent(elapsedMs: number): number {
  return POINTS_PER_EVENT + speedBonus(elapsedMs);
}

export function applyWrongPenalty(score: number): number {
  return Math.max(0, score - WRONG_NOTE_PENALTY);
}
