import type { InstrumentId } from '../audio/instruments';
import type { KeyboardThemeId } from './awards';

export type GameMode =
  | 'idle'
  | 'registration'
  | 'tutorial'
  | 'harmony-lesson'
  | 'free-play'
  | 'level'
  | 'collection'
  | 'tournament'
  | 'ranking'
  | 'auth';

export type GamePhase =
  | 'idle'
  | 'registration'
  | 'tutorial'
  | 'harmony-lesson'
  | 'free-play'
  | 'practice'
  | 'listening'
  | 'playing-sequence'
  | 'user-input'
  | 'success'
  | 'retry'
  | 'game-over'
  | 'campaign-complete'
  | 'collection'
  | 'tournament'
  | 'ranking'
  | 'auth';

export type HarmonyLessonKind = 'triad' | 'tetrad';

export type TutorialStep = 1 | 2 | 3;

export type PendingAction = 'level' | 'free-play';

/** One listen/answer step: 1–4 pitches sounding together. */
export interface SequenceEvent {
  noteIds: string[];
  /** Instrument per voice (same length as noteIds). */
  instruments: InstrumentId[];
  /** Length in quarter-note beats (2=half, 1=quarter, 0.5=eighth, 0.25=sixteenth). */
  durationBeats: number;
}

export interface GameState {
  mode: GameMode;
  phase: GamePhase;
  level: number;
  /** Unlocked note ids for the current level. */
  openKeys: string[];
  /** Target events (mono or harmony). */
  sequence: SequenceEvent[];
  /** How many events the player has already completed. */
  inputIndex: number;
  /** Notes already accepted for the current harmony event. */
  chordBuffer: string[];
  bestLevel: number;
  lives: number;
  /**
   * How many times the player used “Kuula uuesti” this attempt (L1–24).
   * First 3 are free; from the 4th each costs 1 life.
   */
  listenReplayCount: number;
  credits: number;
  lastCreditGain: number;
  /** Total credits earned for the sequence just cleared. */
  lastSequenceCreditGain: number;
  /** True when clearing the sequence restored a previously lost life. */
  lifeRestored: boolean;
  unlockedThemeIds: string[];
  unlockedPortraitIds: string[];
  activeThemeId: KeyboardThemeId;
  /** Toast text when awards unlock on level clear. */
  awardToast: string | null;
  /** Newly unlocked portrait id (for fact + listen on success). */
  lastUnlockedPortraitId: string | null;
  /** Keys flashing (one or more for chords). */
  highlightIds: string[];
  feedback: 'none' | 'correct' | 'wrong' | 'success';
  tutorialStep: TutorialStep | null;
  tutorialKeysTried: number;
  pendingAction: PendingAction | null;
  harmonyLesson: HarmonyLessonKind | null;
  pendingLevel: number | null;
  /** One-time L280 rankings / tournament unlock notice. */
  showRankingsNotice: boolean;
  registrationBusy: boolean;
  registrationError: string | null;
}
