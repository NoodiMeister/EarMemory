import { t } from '../i18n';

/** Shown on the idle screen — who EarMemory is for and the listening challenge. */
export function Intro() {
  const strings = t();

  return (
    <section className="intro" aria-label="Tutvustus">
      <p>{strings.introAudience}</p>
      <p className="intro-principle">{strings.introPrinciple}</p>
      <p className="intro-challenge">{strings.introChallenge}</p>
    </section>
  );
}
