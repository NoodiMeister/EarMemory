import type { InstrumentId } from '../audio/instruments';
import type { PlayerAvatarConfig } from './avatar';
import type { KeyboardThemeId } from './awards';
import type { PracticeSettings } from './practice';

export type GameMode =
  | 'idle'
  | 'registration'
  | 'tutorial'
  | 'harmony-lesson'
  | 'free-play'
  | 'drill'
  | 'level'
  | 'collection'
  | 'settings'
  | 'tournament'
  | 'ranking'
  | 'auth';

export type GamePhase =
  | 'idle'
  | 'registration'
  | 'tutorial'
  | 'harmony-lesson'
  | 'free-play'
  | 'drill-setup'
  | 'practice'
  | 'listening'
  | 'playing-sequence'
  | 'user-input'
  | 'success'
  | 'retry'
  | 'game-over'
  | 'campaign-complete'
  | 'collection'
  | 'settings'
  | 'tournament'
  | 'ranking'
  | 'auth';

export type HarmonyLessonKind = 'triad' | 'tetrad';

export type TutorialStep = 1 | 2 | 3 | 4;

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
  /** Wrong events so far in the current listen/answer attempt. */
  attemptWrongCount: number;
  /** Correct notes answered in the current attempt (for credits tracking). */
  attemptCorrectNotes: number;
  /** Lives lost when the last attempt failed (for retry banner). */
  lastLivesLost: number;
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
  /** Musical-identity avatar (settings). */
  avatarConfig: PlayerAvatarConfig;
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
  /** Self-chosen practice drill. Null outside that mode. */
  practice: PracticeSettings | null;
  /** One-time L280 rankings / tournament unlock notice. */
  showRankingsNotice: boolean;
  registrationBusy: boolean;
  registrationError: string | null;
}
