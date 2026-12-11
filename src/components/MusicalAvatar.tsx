import {
  STYLE_THEMES,
  type AvatarGender,
  type AvatarStyle,
  type PlayerAvatarConfig,
} from '../game/avatar';

interface MusicalAvatarProps {
  config: PlayerAvatarConfig;
  /** Accessible name for the avatar image role. */
  label?: string;
  className?: string;
}

function Hair({ gender, fill }: { gender: AvatarGender; fill: string }) {
  if (gender === 'girl') {
    return (
      <>
        <ellipse cx="32" cy="22" rx="18" ry="14" fill={fill} />
        <path
          d="M14 28 Q10 48 12 58 Q18 52 20 40 Z"
          fill={fill}
        />
        <path
          d="M50 28 Q54 48 52 58 Q46 52 44 40 Z"
          fill={fill}
        />
      </>
    );
  }
  return (
    <>
      <ellipse cx="32" cy="20" rx="16" ry="11" fill={fill} />
      <path d="M16 22 Q18 14 32 12 Q46 14 48 22 Q40 18 32 18 Q24 18 16 22 Z" fill={fill} />
    </>
  );
}

function Accessory({ style, accent }: { style: AvatarStyle; accent: string }) {
  switch (style) {
    case 'classical':
      return (
        <g>
          <ellipse cx="32" cy="8" rx="14" ry="5" fill={accent} />
          <rect x="28" y="8" width="8" height="6" rx="1" fill={accent} />
        </g>
      );
    case 'baroque':
      return (
        <g>
          <ellipse cx="32" cy="16" rx="20" ry="12" fill="#f5e6c8" opacity="0.95" />
          <circle cx="18" cy="20" r="4" fill="#f5e6c8" />
          <circle cx="46" cy="20" r="4" fill="#f5e6c8" />
          <path d="M22 8 Q32 2 42 8" stroke={accent} strokeWidth="1.5" fill="none" />
        </g>
      );
    case 'rock':
      return (
        <g transform="translate(42 40) rotate(-25)">
          <rect x="0" y="0" width="3" height="14" rx="1" fill={accent} />
          <path d="M-4 0 L8 0 L6 -8 L-2 -8 Z" fill={accent} />
        </g>
      );
    case 'metal':
      return (
        <g>
          <polygon points="20,10 22,2 24,10" fill={accent} />
          <polygon points="30,8 32,0 34,8" fill={accent} />
          <polygon points="40,10 42,2 44,10" fill={accent} />
        </g>
      );
    case 'techno':
      return (
        <g>
          <rect x="14" y="24" width="10" height="8" rx="2" fill={accent} />
          <rect x="40" y="24" width="10" height="8" rx="2" fill={accent} />
          <path
            d="M24 28 H40"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'indie':
      return (
        <g>
          <ellipse cx="32" cy="12" rx="16" ry="6" fill={accent} />
          <rect x="16" y="12" width="32" height="3" fill={accent} />
        </g>
      );
    case 'folk':
      return (
        <g transform="translate(46 18)">
          <circle cx="0" cy="0" r="4" fill={accent} />
          <circle cx="-3" cy="4" r="2.5" fill="#e8c547" />
          <circle cx="3" cy="4" r="2.5" fill="#e85d4c" />
        </g>
      );
    default:
      return null;
  }
}

/** Compact SVG face reflecting gender + musical style. */
export function MusicalAvatar({
  config,
  label,
  className,
}: MusicalAvatarProps) {
  const theme = STYLE_THEMES[config.style];

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <circle cx="32" cy="32" r="32" fill={theme.bg} />
      <Hair gender={config.gender} fill={theme.hair} />
      <ellipse cx="32" cy="34" rx="14" ry="16" fill={theme.skin} />
      <circle cx="26" cy="32" r="1.8" fill="#2a2430" />
      <circle cx="38" cy="32" r="1.8" fill="#2a2430" />
      <path
        d="M28 40 Q32 43 36 40"
        stroke="#c47a5a"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M18 50 Q32 58 46 50 L44 64 L20 64 Z"
        fill={theme.accent}
      />
      <Accessory style={config.style} accent={theme.accent} />
    </svg>
  );
}
