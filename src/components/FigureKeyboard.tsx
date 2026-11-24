import { FigureSymbol } from '../notation/FigureSymbol';
import { DIATONIC_KEYBOARD } from '../notation/figurenotes';
import type { FigureNoteDefinition } from '../notation/types';

interface FigureKeyboardProps {
  onPress: (noteId: string) => void;
  highlightIds?: string[];
  disabled?: boolean;
  /** When set, only these keys are interactive; others are dimmed. */
  openKeys?: string[] | null;
  progressIndex?: number;
  sequenceLength?: number;
  /** Notes already accepted in the current harmony. */
  chordBuffer?: string[];
}

/** Locked keys sitting between the lowest and highest open key (skip-one gaps). */
function interiorLockedIds(openKeys: readonly string[]): Set<string> {
  const open = new Set(openKeys);
  const ids = DIATONIC_KEYBOARD.map((note) => note.id);
  const openIndexes = ids
    .map((id, index) => (open.has(id) ? index : -1))
    .filter((index) => index >= 0);
  if (openIndexes.length < 2) return new Set();
  const low = openIndexes[0]!;
  const high = openIndexes[openIndexes.length - 1]!;
  const gaps = new Set<string>();
  for (let index = low + 1; index < high; index += 1) {
    const id = ids[index]!;
    if (!open.has(id)) gaps.add(id);
  }
  return gaps;
}

function KeyButton({
  note,
  active,
  buffered,
  disabled,
  locked,
  gap,
  onPress,
}: {
  note: FigureNoteDefinition;
  active: boolean;
  buffered: boolean;
  disabled: boolean;
  locked: boolean;
  /** Deactivated key between two open keys — the skip-one boundary. */
  gap: boolean;
  onPress: (id: string) => void;
}) {
  const unavailable = locked || disabled;
  const label =
    note.octave === 5 && note.letter === 'C' ? `${note.labelEt}⁵` : note.labelEt;

  return (
    <button
      type="button"
      className={`figure-key${active ? ' is-active' : ''}${buffered ? ' is-buffered' : ''}${locked ? ' is-locked' : ''}${gap ? ' is-gap' : ''}`}
      disabled={unavailable}
      aria-label={label}
      aria-disabled={unavailable}
      onClick={() => onPress(note.id)}
    >
      <FigureSymbol shape={note.shape} color={note.color} size={64} title={label} />
      <span className="figure-key-label">{label}</span>
    </button>
  );
}

export function FigureKeyboard({
  onPress,
  highlightIds = [],
  disabled = false,
  openKeys = null,
  progressIndex = 0,
  sequenceLength = 0,
  chordBuffer = [],
}: FigureKeyboardProps) {
  const restrict = openKeys != null && openKeys.length > 0;
  const highlightSet = new Set(highlightIds);
  const bufferSet = new Set(chordBuffer);
  const gapIds = restrict ? interiorLockedIds(openKeys!) : new Set<string>();

  return (
    <div className="figure-keyboard-wrap">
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
      <div className="figure-keyboard keys-8" role="group" aria-label="Figuurnotatsiooni klaviatuur">
        {DIATONIC_KEYBOARD.map((note) => {
          const locked = restrict && !openKeys!.includes(note.id);
          return (
            <KeyButton
              key={note.id}
              note={note}
              active={highlightSet.has(note.id)}
              buffered={bufferSet.has(note.id)}
              disabled={disabled}
              locked={locked}
              gap={locked && gapIds.has(note.id)}
              onPress={onPress}
            />
          );
        })}
      </div>
    </div>
  );
}
