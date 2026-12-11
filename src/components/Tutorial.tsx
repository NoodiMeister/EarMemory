import { t } from '../i18n';
import type { TutorialStep } from '../game/types';

interface TutorialProps {
  step: TutorialStep;
  keysTried: number;
  onNext: () => void;
  onBack: () => void;
}

const TOTAL_STEPS = 4;

export function Tutorial({ step, keysTried, onNext, onBack }: TutorialProps) {
  const strings = t();

  const title =
    step === 1
      ? strings.tutorialStep1Title
      : step === 2
        ? strings.tutorialStep2Title
        : step === 3
          ? strings.tutorialStep3Title
          : strings.tutorialStep4Title;

  const body =
    step === 1
      ? strings.tutorialStep1Body
      : step === 2
        ? strings.tutorialStep2Body
        : step === 3
          ? strings.tutorialStep3Body
          : strings.tutorialStep4Body;

  const canFinishStep4 = keysTried > 0;
  const nextLabel =
    step === 4 ? strings.tutorialFinish : strings.tutorialNext;
  const nextDisabled = step === 4 && !canFinishStep4;

  return (
    <section className="tutorial" aria-label={strings.tutorialTitle}>
      <div className="tutorial-meta">
        <span className="tutorial-title">{strings.tutorialTitle}</span>
        <span className="tutorial-step">
          {strings.tutorialStepLabel} {step} / {TOTAL_STEPS}
        </span>
      </div>

      <div className="tutorial-dots" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={`tutorial-dot${n === step ? ' is-current' : ''}${n < step ? ' is-done' : ''}`}
          />
        ))}
      </div>

      <h2 className="tutorial-heading">{title}</h2>
      <p className="tutorial-body">{body}</p>

      {step === 4 ? (
        <p className={`tutorial-status${canFinishStep4 ? ' is-ready' : ''}`} role="status">
          {canFinishStep4 ? strings.tutorialStep4Ready : strings.tutorialStep4Hint}
        </p>
      ) : null}

      <div className="tutorial-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={onNext}
          disabled={nextDisabled}
        >
          {nextLabel}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
      </div>
    </section>
  );
}
