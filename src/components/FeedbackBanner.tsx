import { t } from '../i18n';
import type { GamePhase } from '../game/types';

interface FeedbackBannerProps {
  phase: GamePhase;
  openKeyCount?: number;
  sequenceLength?: number;
  instrumentName?: string;
  voices?: number;
  bandLabel?: string;
  orderedChord?: boolean;
  reverseAnswer?: boolean;
  /** Mid-round miss while still answering. */
  missContinue?: boolean;
  livesLost?: number;
  /** Self-chosen practice drill. Skips campaign life/credit copy. */
  drill?: { noteCount: number; bpm: number; cleared: boolean } | null;
}

export function FeedbackBanner({
  phase,
  openKeyCount = 0,
  sequenceLength = 0,
  instrumentName = '',
  voices = 1,
  bandLabel = '',
  orderedChord = false,
  reverseAnswer = false,
  missContinue = false,
  livesLost = 1,
  drill = null,
}: FeedbackBannerProps) {
  const strings = t();

  if (
    phase === 'tutorial' ||
    phase === 'harmony-lesson' ||
    phase === 'collection' ||
    phase === 'tournament' ||
    phase === 'ranking' ||
    phase === 'auth' ||
    phase === 'registration' ||
    phase === 'success' ||
    phase === 'campaign-complete' ||
    phase === 'game-over' ||
    phase === 'drill-setup'
  ) {
    return null;
  }

  let message: string = strings.idleHint;
  let tone: 'neutral' | 'listen' | 'play' | 'ok' | 'err' = 'neutral';

  switch (phase) {
    case 'idle':
      message = strings.idleHint;
      tone = 'neutral';
      break;
    case 'free-play':
      message = strings.freePlayHint;
      tone = 'play';
      break;
    case 'practice': {
      if (drill) {
        message = drill.cleared
          ? strings.drillCleared
          : strings.drillReady
              .replace('{n}', String(drill.noteCount))
              .replace('{bpm}', String(drill.bpm));
        tone = drill.cleared ? 'ok' : 'play';
        break;
      }
      const base = strings.practiceHint
        .replace('{keys}', String(openKeyCount))
        .replace('{notes}', String(sequenceLength))
        .replace('{instrument}', instrumentName || strings.instrumentPiano);
      message =
        voices > 1
          ? `${base} ${strings.harmonyHint.replace('{voices}', String(voices))}`
          : base;
      if (bandLabel) message = `${bandLabel}. ${message}`;
      tone = 'play';
      break;
    }
    case 'listening':
    case 'playing-sequence':
      message = strings.listening;
      tone = 'listen';
      break;
    case 'user-input':
      if (missContinue) {
        message = strings.missContinue;
        tone = 'err';
      } else if (reverseAnswer) message = strings.yourTurnReverse;
      else if (orderedChord && voices > 1) message = strings.yourTurnOrdered;
      else if (voices > 1) message = strings.yourTurnHarmony;
      else message = strings.yourTurn;
      if (!missContinue) tone = 'play';
      break;
    case 'retry':
      message = drill
        ? strings.drillRetry
        : strings.retry.replace('{n}', String(Math.max(1, livesLost)));
      tone = 'err';
      break;
  }

  return (
    <p className={`feedback-banner tone-${tone}`} role="status" aria-live="polite">
      {message}
    </p>
  );
}
