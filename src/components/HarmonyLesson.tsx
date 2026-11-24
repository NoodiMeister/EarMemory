import { useCallback, useMemo, useState } from 'react';
import { playHarmony, unlockAudio } from '../audio/engine';
import {
  CHORD_QUALITIES,
  TRIAD_LESSON_QUALITIES,
  TETRAD_LESSON_QUALITIES,
  buildChordPitchIds,
  randomChordRoot,
  type ChordQuality,
} from '../notation/chords';
import { getPitchById } from '../notation/pitches';
import { t } from '../i18n';

export type HarmonyLessonKind = 'triad' | 'tetrad';

interface HarmonyLessonProps {
  kind: HarmonyLessonKind;
  onComplete: () => void;
  onBack: () => void;
}

interface Question {
  quality: ChordQuality;
  noteIds: string[];
  options: ChordQuality[];
}

function buildQuestion(kind: HarmonyLessonKind): Question {
  const pool = kind === 'triad' ? TRIAD_LESSON_QUALITIES : TETRAD_LESSON_QUALITIES;
  const quality = pool[Math.floor(Math.random() * pool.length)]!;
  let noteIds: string[] | null = null;
  for (let i = 0; i < 12 && !noteIds; i += 1) {
    noteIds = buildChordPitchIds(randomChordRoot(quality), quality);
  }
  if (!noteIds) {
    noteIds = buildChordPitchIds('C4', quality) ?? ['C4', 'E4', 'G4'];
  }
  const distractors = shuffle(pool.filter((q) => q !== quality)).slice(0, 3);
  const options = shuffle([quality, ...distractors]);
  return { quality, noteIds, options };
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

const NEEDED = 4;

export function HarmonyLesson({ kind, onComplete, onBack }: HarmonyLessonProps) {
  const strings = t();
  const [question, setQuestion] = useState(() => buildQuestion(kind));
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const title = kind === 'triad' ? strings.lessonTriadTitle : strings.lessonTetradTitle;
  const body = kind === 'triad' ? strings.lessonTriadBody : strings.lessonTetradBody;

  const playExample = useCallback(async () => {
    await unlockAudio();
    const voices = question.noteIds.map((id) => ({
      frequencyHz: getPitchById(id)?.frequencyHz ?? 440,
      instrument: 'piano' as const,
    }));
    playHarmony(voices, 900);
  }, [question.noteIds]);

  const options = useMemo(
    () =>
      question.options.map((q) => ({
        id: q,
        label: CHORD_QUALITIES[q].labelEt,
      })),
    [question.options],
  );

  const answer = (q: ChordQuality) => {
    if (q === question.quality) {
      const next = correctCount + 1;
      setCorrectCount(next);
      setFeedback(strings.lessonCorrect);
      if (next >= NEEDED) {
        window.setTimeout(onComplete, 600);
        return;
      }
      window.setTimeout(() => {
        setQuestion(buildQuestion(kind));
        setFeedback(null);
      }, 700);
    } else {
      setFeedback(strings.lessonWrong);
    }
  };

  return (
    <section className="harmony-lesson" aria-label={title}>
      <h2 className="tutorial-heading">{title}</h2>
      <p className="tutorial-body">{body}</p>
      <p className="lesson-progress">
        {strings.lessonProgress
          .replace('{n}', String(correctCount))
          .replace('{need}', String(NEEDED))}
      </p>

      <div className="tutorial-actions">
        <button type="button" className="btn btn-secondary" onClick={() => void playExample()}>
          {strings.lessonListen}
        </button>
      </div>

      <div className="lesson-options">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="btn btn-ghost lesson-option"
            onClick={() => answer(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {feedback ? (
        <p className="tutorial-status is-ready" role="status">
          {feedback}
        </p>
      ) : null}

      <div className="tutorial-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          {strings.backToMenu}
        </button>
      </div>
    </section>
  );
}
