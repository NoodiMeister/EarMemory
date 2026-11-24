import { t } from '../i18n';
import type { TournamentStake, TournamentViewState } from '../tournament';

interface TournamentLobbyProps {
  view: TournamentViewState;
  credits: number;
  onDisplayName: (name: string) => void;
  onStake: (stake: TournamentStake) => void;
  onJoin: () => void;
  onBack: () => void;
}

export function TournamentLobby({
  view,
  credits,
  onDisplayName,
  onStake,
  onJoin,
  onBack,
}: TournamentLobbyProps) {
  const strings = t();
  const canAfford = view.stake <= credits;
  const joining =
    view.phase === 'connecting' ||
    view.phase === 'lobby' ||
    view.phase === 'countdown';

  return (
    <section className="tournament-panel" aria-label={strings.tournamentTitle}>
      <h2 className="tutorial-heading">{strings.tournamentTitle}</h2>
      <p className="tutorial-body">{strings.tournamentLead}</p>

      {view.mode === 'demo' ? (
        <p className="tournament-mode-tag">{strings.tournamentDemoMode}</p>
      ) : null}
      {view.mode === 'online' ? (
        <p className="tournament-mode-tag is-online">{strings.tournamentOnlineMode}</p>
      ) : null}

      {!joining ? (
        <>
          <label className="tournament-field">
            <span>{strings.tournamentName}</span>
            <input
              type="text"
              maxLength={24}
              value={view.displayName}
              onChange={(e) => onDisplayName(e.target.value)}
            />
          </label>

          <fieldset className="tournament-stakes">
            <legend>{strings.tournamentStake}</legend>
            <p className="tournament-stake-hint">{strings.tournamentStakeHint}</p>
            <div className="tournament-stake-row">
              {view.stakeOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`btn btn-ghost stake-chip${view.stake === opt ? ' is-active' : ''}`}
                  disabled={opt > credits}
                  onClick={() => onStake(opt)}
                >
                  {opt === 0 ? strings.tournamentStakeNone : opt}
                </button>
              ))}
            </div>
            {!canAfford ? (
              <p className="tournament-warn">{strings.tournamentNotEnoughCredits}</p>
            ) : null}
          </fieldset>

          <div className="tutorial-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canAfford}
              onClick={onJoin}
            >
              {strings.tournamentJoin}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              {strings.backToMenu}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="lesson-progress">
            {view.phase === 'connecting'
              ? strings.tournamentConnecting
              : view.phase === 'countdown'
                ? strings.tournamentCountdown.replace(
                    '{s}',
                    String(Math.ceil((view.countdownMs ?? 0) / 1000)),
                  )
                : strings.tournamentWaiting}
          </p>
          <p className="tournament-pot">
            {strings.tournamentPot}: {view.pot}
          </p>
          <ul className="tournament-players">
            {view.players.map((p) => (
              <li key={p.id} className={p.isYou ? 'is-you' : ''}>
                {p.name}
                {p.isYou ? ` (${strings.tournamentYou})` : ''}
                {p.stake > 0 ? ` · ${p.stake}` : ''}
              </li>
            ))}
          </ul>
          <div className="tutorial-actions">
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              {strings.tournamentLeave}
            </button>
          </div>
        </>
      )}

      {view.error ? <p className="tournament-warn">{view.error}</p> : null}
    </section>
  );
}
