import { t } from '../i18n';
import { TOURNAMENT_UNLOCK_LEVEL } from '../tournament';

interface RankingsUnlockNoticeProps {
  hasGeo: boolean;
  onDismiss: () => void;
}

export function RankingsUnlockNotice({ hasGeo, onDismiss }: RankingsUnlockNoticeProps) {
  const strings = t();

  return (
    <div className="notice-overlay" role="dialog" aria-modal="true" aria-labelledby="rankings-notice-title">
      <section className="notice-panel">
        <h2 id="rankings-notice-title" className="tutorial-heading">
          {strings.rankingsUnlockTitle}
        </h2>
        <p className="tutorial-body">
          {strings.rankingsUnlockBody.replace('{level}', String(TOURNAMENT_UNLOCK_LEVEL))}
        </p>
        <p className="tutorial-body">
          {hasGeo ? strings.rankingsUnlockGeoYes : strings.rankingsUnlockGeoNo}
        </p>
        <div className="tutorial-actions">
          <button type="button" className="btn btn-primary" onClick={onDismiss}>
            {strings.rankingsUnlockOk}
          </button>
        </div>
      </section>
    </div>
  );
}
