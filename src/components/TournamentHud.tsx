import { t } from '../i18n';
import type { TournamentViewState } from '../tournament';

interface TournamentHudProps {
  view: TournamentViewState;
  onBack: () => void;
}

export function TournamentHud({ view, onBack }: TournamentHudProps) {
  const strings = t();
  const sorted = [...view.players].sort((a, b) => b.score - a.score);

  if (view.phase === 'result' && view.result) {
    const { result } = view;
    return (
      <section className="tournament-panel" aria-label={strings.tournamentResult}>
        <h2 className="tutorial-heading">{strings.tournamentResult}</h2>
        <p className="tutorial-body">
          {strings.tournamentWinner.replace('{name}', result.winnerName)}
        </p>
        <p className="tournament-pot">
          {strings.tournamentPot}: {result.pot}
          {result.creditDelta > 0
            ? ` · ${strings.tournamentYouWon.replace('{n}', String(result.creditDelta))}`
            : result.pot > 0
              ? ` · ${strings.tournamentYouLost}`
              : ''}
        </p>
        <ol className="tournament-rankings">
          {result.rankings.map((p, i) => (
            <li key={p.id} className={p.isYou ? 'is-you' : ''}>
              {i + 1}. {p.name} — {p.score}
              {p.isYou ? ` (${strings.tournamentYou})` : ''}
            </li>
          ))}
        </ol>
        {result.mode === 'demo' ? (
          <p className="tournament-mode-tag">{strings.tournamentDemoMode}</p>
        ) : null}
        <div className="tutorial-actions">
          <button type="button" className="btn btn-primary" onClick={onBack}>
            {strings.backToMenu}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="tournament-hud" aria-live="polite">
      <div className="tournament-hud-main">
        <span>
          {view.matchListening ? strings.listening : strings.tournamentYourTurn}
        </span>
        <span>
          {strings.tournamentScore}: {view.score}
        </span>
        <span>
          {strings.tournamentPot}: {view.pot}
        </span>
      </div>
      <ol className="tournament-live-board">
        {sorted.map((p) => (
          <li key={p.id} className={p.isYou ? 'is-you' : ''}>
            {p.name}: {p.score}
            {p.finished ? ' ✓' : ''}
          </li>
        ))}
      </ol>
    </div>
  );
}
