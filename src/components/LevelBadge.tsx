import { getInstrumentForLevel, type InstrumentId } from '../audio/instruments';
import { getBandLabel, MAX_LEVEL } from '../game/levelRules';
import { t } from '../i18n';
import type { GameMode } from '../game/types';

interface LevelBadgeProps {
  level: number;
  bestLevel: number;
  mode: GameMode;
}

function instrumentLabel(id: InstrumentId): string {
  const strings = t();
  if (id === 'violin') return strings.instrumentViolin;
  if (id === 'clarinet') return strings.instrumentClarinet;
  if (id === 'vibraphone') return strings.instrumentVibraphone;
  return strings.instrumentPiano;
}

export function LevelBadge({ level, bestLevel, mode }: LevelBadgeProps) {
  const strings = t();

  let main: string = strings.appTitle;
  if (mode === 'level') main = `${strings.level} ${level} / ${MAX_LEVEL}`;
  else if (mode === 'free-play') main = strings.freePlay;
  else if (mode === 'drill') main = strings.practiceTitle;
  else if (mode === 'tutorial') main = strings.tutorialTitle;
  else if (mode === 'harmony-lesson') main = strings.lessonBadge;
  else if (mode === 'collection') main = strings.collectionTitle;
  else if (mode === 'tournament') main = strings.tournamentTitle;
  else if (mode === 'ranking') main = strings.rankingTitle;
  else if (mode === 'auth') main = strings.authTitle;
  else if (mode === 'registration') main = strings.registrationTitle;
  else if (mode === 'idle') main = '';
  else main = strings.appTitle;

  const showInstrument = mode === 'level';
  const instrument = instrumentLabel(
    mode === 'level' ? getInstrumentForLevel(level) : 'piano',
  );

  if (!main && mode === 'idle') {
    return bestLevel > 0 ? (
      <div className="level-badge">
        <span className="level-badge-best">
          {strings.bestLevel}: {bestLevel}
        </span>
      </div>
    ) : null;
  }

  return (
    <div className="level-badge">
      {main ? <span className="level-badge-main">{main}</span> : null}
      {mode === 'level' && getBandLabel(level) ? (
        <span className="level-badge-best">{getBandLabel(level)}</span>
      ) : null}
      {showInstrument ? (
        <span className="level-badge-best">
          {strings.instrument}: {instrument}
        </span>
      ) : null}
      {bestLevel > 0 ? (
        <span className="level-badge-best">
          {strings.bestLevel}: {bestLevel}
        </span>
      ) : null}
    </div>
  );
}
