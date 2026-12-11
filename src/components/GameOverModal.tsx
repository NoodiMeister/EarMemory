import { LIFE_CREDIT_COST } from '../game/economy';
import { t } from '../i18n';

interface GameOverModalProps {
  credits: number;
  onContinueWithLife: () => void;
  onRestartFromLevelOne: () => void;
}

export function GameOverModal({
  credits,
  onContinueWithLife,
  onRestartFromLevelOne,
}: GameOverModalProps) {
  const strings = t();
  const cost = String(LIFE_CREDIT_COST);
  const canAfford = credits >= LIFE_CREDIT_COST;

  return (
    <div
      className="notice-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
    >
      <section className="notice-panel game-over-panel">
        <h2 id="game-over-title" className="game-over-title">
          {strings.gameOverTitle}
        </h2>
        <p className="game-over-body">
          {strings.gameOver.replace('{cost}', cost)}
        </p>
        <p className="game-over-credits">
          {strings.gameOverCredits.replace('{n}', String(credits))}
        </p>
        <p className="game-over-hint">{strings.gameOverNoExtraAwards}</p>
        {!canAfford ? (
          <p className="game-over-hint">
            {strings.continueWithLifeUnavailable.replace('{cost}', cost)}
          </p>
        ) : null}
        <div className="tutorial-actions game-over-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canAfford}
            onClick={onContinueWithLife}
          >
            {strings.continueWithLife.replace('{cost}', cost)}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onRestartFromLevelOne}
          >
            {strings.restartFromLevelOne}
          </button>
        </div>
      </section>
    </div>
  );
}
