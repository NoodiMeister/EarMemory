import { figurenoteLetterClass, type KeyboardThemeId } from '../game/awards';
import { CIRCLE_OF_FIFTHS_BLACKS } from '../game/keyboardProgress';
import { getOctaveCountForLevel, type OctaveSpan } from '../game/octaveRange';
import {
  getPitchById,
  getPitchesForOctaveCount,
  withLocalWhiteIndex,
} from '../notation/pitches';

interface PianoKeyboardProps {
  onPress: (noteId: string) => void;
  highlightIds?: string[];
  chordBuffer?: string[];
  disabled?: boolean;
  /** If set, only these ids are playable. */
  openKeys?: string[] | null;
  progressIndex?: number;
  sequenceLength?: number;
  themeId?: KeyboardThemeId;
  /** Force NoodiMeister colours on white keys (foundation L12–23). */
  figurenoteWhites?: boolean;
  /**
   * When true, black keys outside the circle-of-fifths unlock set stay
   * visible but locked until opened (foundation chromatic phase).
   */
  foundationBlacks?: boolean;
  /** 1–3 octaves visible (default from level or 1). */
  octaveCount?: OctaveSpan;
  /** Optional level — used to derive octaveCount when not passed. */
  level?: number;
}

export function PianoKeyboard({
  onPress,
  highlightIds = [],
  chordBuffer = [],
  disabled = false,
  openKeys = null,
  progressIndex = 0,
  sequenceLength = 0,
  themeId = 'classic',
  figurenoteWhites = false,
  foundationBlacks = false,
  octaveCount: octaveCountProp,
  level,
}: PianoKeyboardProps) {
  const octaveCount: OctaveSpan =
    octaveCountProp ??
    (level != null ? getOctaveCountForLevel(level) : 1);

  const span = withLocalWhiteIndex(getPitchesForOctaveCount(octaveCount));
  const whites = span.filter((p) => !p.isBlack);
  const blacks = span.filter((p) => p.isBlack);
  const whiteCount = whites.length;

  const highlight = new Set(highlightIds);
  const buffered = new Set(chordBuffer);
  const open = openKeys != null && openKeys.length > 0 ? new Set(openKeys) : null;
  const useFigurenoteColors = figurenoteWhites || themeId === 'figurenote';

  const circleChromas = new Set(
    CIRCLE_OF_FIFTHS_BLACKS.map((id) => {
      const midi = getPitchById(id)?.midi;
      return midi != null ? midi % 12 : null;
    }).filter((c): c is number => c != null),
  );

  const visibleBlacks = foundationBlacks
    ? blacks.filter((n) => circleChromas.has(n.midi % 12))
    : blacks;

  return (
    <div className="piano-wrap">
      {sequenceLength > 0 ? (
        <div className="sequence-progress" aria-hidden="true">
          {Array.from({ length: sequenceLength }, (_, i) => (
            <span
              key={i}
              className={`sequence-dot${i < progressIndex ? ' is-done' : ''}${
                i === progressIndex && !disabled ? ' is-current' : ''
              }`}
            />
          ))}
        </div>
      ) : null}

      <div
        className="piano"
        data-theme={figurenoteWhites ? 'figurenote' : themeId}
        data-octaves={octaveCount}
        style={{ ['--piano-whites' as string]: String(whiteCount) }}
        role="group"
        aria-label={`Klaveriklaviatuur · ${octaveCount} oktaavi`}
      >
        <div className="piano-whites">
          {whites.map((note) => {
            const locked = open != null && !open.has(note.id);
            const unavailable = disabled || locked;
            const fnClass = useFigurenoteColors ? figurenoteLetterClass(note.id) : '';
            return (
              <button
                key={note.id}
                type="button"
                className={`piano-key white${fnClass ? ` ${fnClass}` : ''}${
                  highlight.has(note.id) ? ' is-active' : ''
                }${buffered.has(note.id) ? ' is-buffered' : ''}${
                  locked ? ' is-locked' : ''
                }`}
                disabled={unavailable}
                aria-label={`${note.label}${note.octave}`}
                onClick={() => onPress(note.id)}
              >
                <span className="piano-key-label">{note.label}</span>
              </button>
            );
          })}
        </div>
        <div className="piano-blacks">
          {visibleBlacks.map((note) => {
            const leftWhite = span.find(
              (p) => !p.isBlack && p.midi === note.midi - 1,
            );
            const idx = leftWhite?.whiteIndex ?? 0;
            const locked = open != null && !open.has(note.id);
            const unavailable = disabled || locked;
            const leftPct = ((idx + 1) / whiteCount) * 100;
            const label = note.id.startsWith('As') ? 'B♭' : note.label;
            return (
              <button
                key={note.id}
                type="button"
                className={`piano-key black${highlight.has(note.id) ? ' is-active' : ''}${
                  buffered.has(note.id) ? ' is-buffered' : ''
                }${locked ? ' is-locked' : ''}`}
                style={{ left: `calc(${leftPct}% - 0.55rem)` }}
                disabled={unavailable}
                aria-label={`${label}${note.octave}`}
                title={`${label}${note.octave}`}
                onClick={() => onPress(note.id)}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
