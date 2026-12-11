import { useState } from 'react';
import { t } from '../i18n';
import {
  PRACTICE_NOTE_COUNTS,
  PRACTICE_TEMPOS,
  type PracticeSettings,
  type PracticeTier,
} from '../game/practice';

interface PracticeSetupProps {
  initial: PracticeSettings;
  onStart: (settings: PracticeSettings) => void;
  onBack: () => void;
}

const TIERS: PracticeTier[] = ['beginner', 'elementary', 'expert'];

export function PracticeSetup({ initial, onStart, onBack }: PracticeSetupProps) {
  const strings = t();
  const [tier, setTier] = useState<PracticeTier>(initial.tier);
  const [noteCount, setNoteCount] = useState(initial.noteCount);
  const [bpm, setBpm] = useState(initial.bpm);

  const tierCopy: Record<PracticeTier, { title: string; hint: string }> = {
    beginner: {
      title: strings.practiceTierBeginner,
      hint: strings.practiceTierBeginnerHint,
    },
    elementary: {
      title: strings.practiceTierElementary,
      hint: strings.practiceTierElementaryHint,
    },
    expert: {
      title: strings.practiceTierExpert,
      hint: strings.practiceTierExpertHint,
    },
  };

  const tempoCopy: Record<string, string> = {
    verySlow: strings.practiceTempoVerySlow,
    slow: strings.practiceTempoSlow,
    medium: strings.practiceTempoMedium,
    fast: strings.practiceTempoFast,
    veryFast: strings.practiceTempoVeryFast,
  };

  return (
    <section className="settings practice-setup" aria-label={strings.practiceTitle}>
      <h2 className="tutorial-heading">{strings.practiceTitle}</h2>
      <p className="tutorial-body">{strings.practiceLead}</p>

      <fieldset className="settings-fieldset">
        <legend>{strings.practiceTierLegend}</legend>
        <div className="practice-tier-list">
          {TIERS.map((id) => {
            const copy = tierCopy[id];
            const selected = tier === id;
            return (
              <button
                key={id}
                type="button"
                className={`practice-tier${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => setTier(id)}
              >
                <strong>{copy.title}</strong>
                <span>{copy.hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="settings-fieldset">
        <legend>{strings.practiceCountLegend}</legend>
        <div className="settings-choice-row">
          {PRACTICE_NOTE_COUNTS.map((count) => {
            const selected = noteCount === count;
            return (
              <button
                key={count}
                type="button"
                className={`settings-choice${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => setNoteCount(count)}
              >
                {count}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="settings-fieldset">
        <legend>{strings.practiceTempoLegend}</legend>
        <div className="settings-choice-row">
          {PRACTICE_TEMPOS.map((tempo) => {
            const selected = bpm === tempo.bpm;
            return (
              <button
                key={tempo.id}
                type="button"
                className={`settings-choice${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => setBpm(tempo.bpm)}
              >
                {tempoCopy[tempo.id]} · {tempo.bpm}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="tutorial-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onStart({ tier, noteCount, bpm })}
        >
          {strings.practiceStart}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
      </div>
    </section>
  );
}
