import type { PlayerAvatarConfig } from '../game/avatar';
import { MAX_LIVES } from '../game/economy';
import { useCountUp } from '../hooks/useCountUp';
import { t } from '../i18n';
import { PlayerAvatar } from './PlayerAvatar';

interface StatusBarProps {
  lives: number;
  credits: number;
  lastCreditGain?: number;
  /** When set with animateCredits, count from this value up to `credits`. */
  creditsBeforeGain?: number | null;
  animateCredits?: boolean;
  showLives?: boolean;
  /** Player display name for the play HUD chip. */
  playerName?: string;
  /** Musical-identity avatar from settings. */
  avatarConfig?: PlayerAvatarConfig | null;
  /** Compact HUD for active play (name + avatar + lives + credits). */
  playHud?: boolean;
}

export function StatusBar({
  lives,
  credits,
  lastCreditGain = 0,
  creditsBeforeGain = null,
  animateCredits = false,
  showLives = true,
  playerName,
  avatarConfig = null,
  playHud = false,
}: StatusBarProps) {
  const strings = t();
  const from =
    animateCredits && creditsBeforeGain != null ? creditsBeforeGain : credits;
  const displayCredits = useCountUp(from, credits, animateCredits, 750);
  const showGain = lastCreditGain > 0 && !animateCredits;
  const name = playerName?.trim() || strings.playerGuest;

  return (
    <div
      className={`status-bar${playHud ? ' status-bar--play' : ''}`}
      aria-label={playHud ? strings.playHudLabel : strings.statusBarLabel}
    >
      {playHud ? (
        <div className="status-player" aria-label={`${strings.menuPlayer}: ${name}`}>
          <PlayerAvatar name={name} avatarConfig={avatarConfig} size="sm" />
          <span className="status-player-name">{name}</span>
        </div>
      ) : null}

      {showLives ? (
        <div className="status-lives" aria-label={`${strings.lives}: ${lives}`}>
          <span className="status-label">{strings.lives}</span>
          <span className="status-hearts" aria-hidden="true">
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <span key={i} className={`status-heart${i < lives ? ' is-full' : ''}`}>
                ♥
              </span>
            ))}
          </span>
          <span className="visually-hidden">
            {lives} / {MAX_LIVES}
          </span>
        </div>
      ) : null}

      <div
        className="status-credits"
        aria-label={`${strings.credits}: ${displayCredits}`}
      >
        <span className="status-label">{strings.credits}</span>
        <span className="status-credit-value">{displayCredits}</span>
        {showGain ? (
          <span className="status-credit-gain" aria-live="polite">
            +{lastCreditGain}
          </span>
        ) : null}
        {animateCredits && lastCreditGain > 0 ? (
          <span className="status-credit-gain is-counting" aria-live="polite">
            +{lastCreditGain}
          </span>
        ) : null}
      </div>
    </div>
  );
}
