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
    phase === 'campaign-complete'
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
      if (reverseAnswer) message = strings.yourTurnReverse;
      else if (orderedChord && voices > 1) message = strings.yourTurnOrdered;
      else if (voices > 1) message = strings.yourTurnHarmony;
      else message = strings.yourTurn;
      tone = 'play';
      break;
    case 'retry':
      message = strings.retry;
      tone = 'err';
      break;
    case 'game-over':
      message = strings.gameOver;
      tone = 'err';
      break;
  }

  return (
    <p className={`feedback-banner tone-${tone}`} role="status" aria-live="polite">
      {message}
    </p>
  );
}
