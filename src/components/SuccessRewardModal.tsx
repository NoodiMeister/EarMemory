import { useEffect, useState } from 'react';
import { playPortraitMotif, stopPortraitMotif } from '../audio/motifs';
import { getPortraitById, type PortraitAward } from '../game/awards';
import { useCountUp } from '../hooks/useCountUp';
import { t } from '../i18n';
import { publicAsset } from '../publicAsset';

interface SuccessRewardModalProps {
  sequenceCreditGain: number;
  lifeRestored: boolean;
  awardToast?: string | null;
  unlockedPortraitId?: string | null;
  campaignComplete?: boolean;
  onContinue: () => void;
  onBackToMenu: () => void;
}

export function SuccessRewardModal({
  sequenceCreditGain,
  lifeRestored,
  awardToast = null,
  unlockedPortraitId = null,
  campaignComplete = false,
  onContinue,
  onBackToMenu,
}: SuccessRewardModalProps) {
  const strings = t();
  const gainDisplay = useCountUp(0, sequenceCreditGain, true, 750);
  const portrait: PortraitAward | undefined = unlockedPortraitId
    ? getPortraitById(unlockedPortraitId)
    : undefined;
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => stopPortraitMotif();
  }, []);

  const canListen =
    Boolean(portrait?.audioSrc) || Boolean(portrait?.motif?.length);

  const onPlay = () => {
    if (!portrait || !canListen) return;
    if (playing) {
      stopPortraitMotif();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    void playPortraitMotif({
      audioSrc: portrait.audioSrc,
      motif: portrait.motif,
    }).finally(() => setPlaying(false));
  };

  return (
    <div
      className="notice-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-reward-title"
    >
      <section className="notice-panel success-reward-panel">
        <h2 id="success-reward-title" className="success-reward-title">
          {campaignComplete ? strings.campaignComplete : strings.successTitle}
        </h2>
        {!campaignComplete ? (
          <p className="success-reward-body">{strings.successBody}</p>
        ) : null}

        <p className="success-reward-credits" aria-live="polite">
          <span className="success-reward-credits-label">
            {strings.successCreditsLabel}
          </span>
          <span className="success-reward-credits-value">+{gainDisplay}</span>
        </p>

        {lifeRestored ? (
          <p className="success-reward-life">{strings.successLifeRestored}</p>
        ) : null}

        {awardToast ? (
          <p className="success-reward-award">{awardToast}</p>
        ) : null}

        {portrait ? (
          <div className="success-reward-portrait">
            <div className="success-reward-portrait-row">
              <img
                src={publicAsset(portrait.imageSrc)}
                alt=""
                width={72}
                height={84}
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.src.endsWith('.jpg')) {
                    img.src = publicAsset(portrait.imageSrc.replace(/\.jpg$/i, '.svg'));
                  }
                }}
              />
              <div>
                <p className="success-reward-portrait-title">{portrait.title}</p>
                <p className="success-reward-portrait-years">{portrait.years}</p>
              </div>
            </div>
            {portrait.fact ? (
              <p className="success-reward-fact">{portrait.fact}</p>
            ) : null}
            {canListen ? (
              <>
                {portrait.workTitle ? (
                  <p className="success-reward-work">{portrait.workTitle}</p>
                ) : null}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onPlay}
                >
                  {playing ? strings.portraitStop : strings.portraitListen}
                </button>
              </>
            ) : null}
          </div>
        ) : null}

        <div className="tutorial-actions">
          {campaignComplete ? (
            <button type="button" className="btn btn-primary" onClick={onBackToMenu}>
              {strings.backToMenu}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onContinue}>
              {strings.nextLevel}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
