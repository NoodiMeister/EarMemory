import { t } from '../i18n';
import type { GamePhase } from '../game/types';

interface ControlsProps {
  phase: GamePhase;
  tournamentUnlocked?: boolean;
  /** L1–24: show “Kuula uuesti” during user input. */
  showListenAgain?: boolean;
  listenReplayCount?: number;
  freeListenReplays?: number;
  onStart: () => void;
  onFreePlay: () => void;
  onCollection?: () => void;
  onTournament?: () => void;
  onRanking?: () => void;
  onPlaySequence: () => void;
  onListenAgain?: () => void;
  onBack: () => void;
}

export function Controls({
  phase,
  tournamentUnlocked = false,
  showListenAgain = false,
  listenReplayCount = 0,
  freeListenReplays = 3,
  onStart,
  onFreePlay,
  onCollection,
  onTournament,
  onRanking,
  onPlaySequence,
  onListenAgain,
  onBack,
}: ControlsProps) {
  const strings = t();
  const inMenu = phase === 'idle';
  const inLevel =
    phase === 'practice' ||
    phase === 'listening' ||
    phase === 'playing-sequence' ||
    phase === 'user-input' ||
    phase === 'retry';
  const inFreePlay = phase === 'free-play';
  const inGameOver = phase === 'game-over';

  if (
    phase === 'registration' ||
    phase === 'tutorial' ||
    phase === 'harmony-lesson' ||
    phase === 'collection' ||
    phase === 'tournament' ||
    phase === 'ranking' ||
    phase === 'auth'
  ) {
    return null;
  }

  return (
    <div className="controls">
      {inMenu ? (
        <>
          <button type="button" className="btn btn-primary" onClick={onStart}>
            {strings.startLevel}
          </button>
          <button type="button" className="btn btn-secondary" onClick={onFreePlay}>
            {strings.freePlay}
          </button>
          {onRanking ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!tournamentUnlocked}
              title={tournamentUnlocked ? undefined : strings.rankingLocked}
              onClick={onRanking}
            >
              {tournamentUnlocked ? strings.ranking : strings.rankingLocked}
            </button>
          ) : null}
          {onTournament ? (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!tournamentUnlocked}
              title={
                tournamentUnlocked ? undefined : strings.tournamentLocked
              }
              onClick={onTournament}
            >
              {tournamentUnlocked ? strings.tournament : strings.tournamentLocked}
            </button>
          ) : null}
          {onCollection ? (
            <button type="button" className="btn btn-ghost" onClick={onCollection}>
              {strings.collection}
            </button>
          ) : null}
        </>
      ) : null}

      {inFreePlay ? (
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
      ) : null}

      {inLevel ? (
        <>
          {(phase === 'practice' || phase === 'retry') && (
            <button type="button" className="btn btn-primary" onClick={onPlaySequence}>
              {strings.playSequence}
            </button>
          )}
          {phase === 'user-input' && showListenAgain && onListenAgain ? (
            <button type="button" className="btn btn-secondary" onClick={onListenAgain}>
              {listenReplayCount >= freeListenReplays
                ? strings.listenAgainCostsLife
                : strings.listenAgain}
              {listenReplayCount > 0
                ? ` (${Math.min(listenReplayCount, freeListenReplays)}/${freeListenReplays})`
                : ''}
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            {strings.backToMenu}
          </button>
        </>
      ) : null}

      {inGameOver ? (
        <button type="button" className="btn btn-primary" onClick={onBack}>
          {strings.backToMenu}
        </button>
      ) : null}
    </div>
  );
}
