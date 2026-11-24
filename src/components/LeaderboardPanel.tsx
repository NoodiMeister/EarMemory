import { useCallback, useEffect, useState } from 'react';
import type { AuthSession } from '../auth';
import { logoutAccount } from '../auth';
import {
  CONTINENT_LABELS_ET,
  continentForCountry,
  fetchLeaderboard,
  getCountry,
  type LeaderboardResult,
  type LeaderboardScope,
} from '../ranking';
import { t } from '../i18n';

interface LeaderboardPanelProps {
  session: AuthSession;
  onSessionChange: (session: AuthSession | null) => void;
  onBack: () => void;
  onOpenTournament: () => void;
}

export function LeaderboardPanel({
  session,
  onSessionChange,
  onBack,
  onOpenTournament,
}: LeaderboardPanelProps) {
  const strings = t();
  const [scope, setScope] = useState<LeaderboardScope>('nation');
  const [data, setData] = useState<LeaderboardResult | null>(null);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async (s: LeaderboardScope) => {
    setLoading(true);
    const result = await fetchLeaderboard(s);
    setData(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    void reload(scope);
  }, [scope, reload, session.user.lifetimeCredits]);

  const country = getCountry(session.user.countryCode);
  const continent = continentForCountry(session.user.countryCode);

  const logout = () => {
    logoutAccount();
    onSessionChange(null);
  };

  return (
    <section className="ranking-panel" aria-label={strings.rankingTitle}>
      <h2 className="tutorial-heading">{strings.rankingTitle}</h2>
      <p className="tutorial-body">
        {strings.rankingLead
          .replace('{name}', session.user.displayName)
          .replace(
            '{country}',
            country?.nameEt ??
              (session.user.countryCode || strings.rankingNoCountry),
          )}
      </p>
      <p className="tournament-pot">
        {strings.rankingYourCredits}: {session.user.lifetimeCredits}
        {data?.me ? ` · #${data.me.rank}` : ''}
      </p>

      {data?.mode === 'demo' ? (
        <p className="tournament-mode-tag">{strings.rankingDemoMode}</p>
      ) : (
        <p className="tournament-mode-tag is-online">{strings.rankingOnlineMode}</p>
      )}

      <div className="auth-tabs ranking-tabs">
        {(
          [
            ['nation', strings.rankingNation],
            ['continent', strings.rankingContinent],
            ['world', strings.rankingWorld],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`btn btn-ghost${scope === id ? ' is-active' : ''}`}
            onClick={() => setScope(id)}
          >
            {label}
            {id === 'continent' && continent
              ? ` (${CONTINENT_LABELS_ET[continent]})`
              : ''}
          </button>
        ))}
      </div>

      {loading ? <p>{strings.rankingLoading}</p> : null}

      <ol className="tournament-rankings ranking-list">
        {(data?.entries ?? []).map((e) => (
          <li key={e.playerId} className={e.isYou ? 'is-you' : ''}>
            <span className="rank-pos">#{e.rank}</span>
            <span className="rank-name">
              {e.displayName}
              {e.isYou ? ` (${strings.tournamentYou})` : ''}
            </span>
            <span className="rank-country">{e.countryCode}</span>
            <span className="rank-credits">{e.lifetimeCredits}</span>
          </li>
        ))}
      </ol>

      {data?.me && data.me.rank > 50 ? (
        <p className="tutorial-body">
          {strings.rankingYouOutsideTop.replace('{rank}', String(data.me.rank))}
        </p>
      ) : null}

      <div className="tutorial-actions">
        <button type="button" className="btn btn-primary" onClick={onOpenTournament}>
          {strings.tournament}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => void reload(scope)}>
          {strings.rankingRefresh}
        </button>
        <button type="button" className="btn btn-ghost" onClick={logout}>
          {strings.authLogout}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
      </div>
    </section>
  );
}
