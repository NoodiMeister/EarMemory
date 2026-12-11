import { useEffect, useState } from 'react';
import { playPortraitMotif, stopPortraitMotif } from '../audio/motifs';
import {
  CLASSICAL_PORTRAITS,
  JAZZ_PORTRAITS,
  KEYBOARD_THEMES,
  type KeyboardThemeId,
  type PortraitAward,
} from '../game/awards';
import { t } from '../i18n';
import { publicAsset } from '../publicAsset';

interface AwardsCollectionProps {
  unlockedThemeIds: string[];
  unlockedPortraitIds: string[];
  activeThemeId: KeyboardThemeId;
  onSelectTheme: (id: KeyboardThemeId) => void;
  onBack: () => void;
}

function PortraitCard({
  portrait,
  unlocked,
  selected,
  onSelect,
}: {
  portrait: PortraitAward;
  unlocked: boolean;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`award-portrait${unlocked ? ' is-unlocked' : ' is-locked'}${
        selected ? ' is-selected' : ''
      }`}
      disabled={!unlocked}
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={
        unlocked
          ? `${portrait.title}, ${portrait.years}`
          : `Lukus — tase ${portrait.unlockLevel}`
      }
    >
      <div className="award-portrait-frame">
        {unlocked ? (
          <img
            src={publicAsset(portrait.imageSrc)}
            alt=""
            width={120}
            height={140}
            onError={(e) => {
              const img = e.currentTarget;
              if (img.src.endsWith('.jpg')) {
                img.src = publicAsset(portrait.imageSrc.replace(/\.jpg$/i, '.svg'));
              }
            }}
          />
        ) : (
          <div className="award-portrait-silhouette" aria-hidden="true" />
        )}
      </div>
      <h3 className="award-portrait-title">
        {unlocked ? portrait.title : '???'}
      </h3>
      <p className="award-portrait-meta">
        {unlocked ? portrait.years : `Tase ${portrait.unlockLevel}`}
      </p>
    </button>
  );
}

function PortraitDetail({
  portrait,
  onClose,
}: {
  portrait: PortraitAward;
  onClose: () => void;
}) {
  const strings = t();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => stopPortraitMotif();
  }, [portrait.id]);

  const canListen =
    Boolean(portrait.audioSrc) || Boolean(portrait.motif?.length);

  const onPlay = () => {
    if (!canListen) return;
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
    <aside className="award-detail" aria-label={portrait.title}>
      <div className="award-detail-top">
        <img
          className="award-detail-image"
          src={publicAsset(portrait.imageSrc)}
          alt=""
          onError={(e) => {
            const img = e.currentTarget;
            if (img.src.endsWith('.jpg')) {
              img.src = publicAsset(portrait.imageSrc.replace(/\.jpg$/i, '.svg'));
            }
          }}
        />
        <div>
          <h3 className="award-detail-title">{portrait.title}</h3>
          <p className="award-detail-years">{portrait.years}</p>
        </div>
      </div>

      {portrait.fact ? (
        <p className="award-detail-fact">{portrait.fact}</p>
      ) : null}

      {canListen ? (
        <div className="award-detail-listen">
          {portrait.workTitle ? (
            <p className="award-detail-work">{portrait.workTitle}</p>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onPlay}
          >
            {playing ? strings.portraitStop : strings.portraitListen}
          </button>
          <p className="award-detail-listen-hint">{strings.portraitListenHint}</p>
        </div>
      ) : null}

      <button type="button" className="btn btn-ghost" onClick={onClose}>
        {strings.portraitClose}
      </button>
    </aside>
  );
}

export function AwardsCollection({
  unlockedThemeIds,
  unlockedPortraitIds,
  activeThemeId,
  onSelectTheme,
  onBack,
}: AwardsCollectionProps) {
  const strings = t();
  const unlockedThemes = new Set(unlockedThemeIds);
  const unlockedPortraits = new Set(unlockedPortraitIds);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected =
    selectedId != null
      ? ALL_LOOKUP.get(selectedId) ?? null
      : null;

  useEffect(() => {
    return () => stopPortraitMotif();
  }, []);

  return (
    <section className="awards-collection" aria-label={strings.collectionTitle}>
      <header className="awards-header">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
        <h2>{strings.collectionTitle}</h2>
        <p className="awards-lead">{strings.collectionLead}</p>
      </header>

      {selected ? (
        <PortraitDetail
          portrait={selected}
          onClose={() => {
            stopPortraitMotif();
            setSelectedId(null);
          }}
        />
      ) : null}

      <div className="awards-section">
        <h3 className="awards-section-title">{strings.themesSection}</h3>
        <div className="award-theme-grid">
          {KEYBOARD_THEMES.map((theme) => {
            const unlocked = unlockedThemes.has(theme.id);
            const active = activeThemeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                className={`award-theme-card${unlocked ? '' : ' is-locked'}${
                  active ? ' is-active' : ''
                }`}
                disabled={!unlocked}
                onClick={() => onSelectTheme(theme.id)}
                aria-pressed={active}
              >
                <span
                  className="award-theme-swatch"
                  data-theme={theme.id}
                  aria-hidden="true"
                />
                <span className="award-theme-name">
                  {unlocked ? theme.title : '???'}
                </span>
                <span className="award-theme-meta">
                  {unlocked
                    ? active
                      ? strings.themeActive
                      : strings.themeSelect
                    : `${strings.level} ${theme.unlockLevel || 1}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="awards-section">
        <h3 className="awards-section-title">{strings.classicalSection}</h3>
        <div className="award-portrait-grid">
          {CLASSICAL_PORTRAITS.map((portrait) => (
            <PortraitCard
              key={portrait.id}
              portrait={portrait}
              unlocked={unlockedPortraits.has(portrait.id)}
              selected={selectedId === portrait.id}
              onSelect={() => setSelectedId(portrait.id)}
            />
          ))}
        </div>
      </div>

      <div className="awards-section">
        <h3 className="awards-section-title">{strings.jazzSection}</h3>
        <div className="award-portrait-grid">
          {JAZZ_PORTRAITS.map((portrait) => (
            <PortraitCard
              key={portrait.id}
              portrait={portrait}
              unlocked={unlockedPortraits.has(portrait.id)}
              selected={selectedId === portrait.id}
              onSelect={() => setSelectedId(portrait.id)}
            />
          ))}
        </div>
      </div>

      <button type="button" className="btn btn-ghost" onClick={onBack}>
        {strings.backToMenu}
      </button>
    </section>
  );
}

const ALL_LOOKUP = new Map(
  [...CLASSICAL_PORTRAITS, ...JAZZ_PORTRAITS].map((p) => [p.id, p]),
);
