/** Player musical-identity avatar (settings). */

export type AvatarGender = 'boy' | 'girl';

export type AvatarStyle =
  | 'classical'
  | 'baroque'
  | 'rock'
  | 'metal'
  | 'techno'
  | 'indie'
  | 'folk';

export const AVATAR_GENDERS: readonly AvatarGender[] = ['boy', 'girl'];

export const AVATAR_STYLES: readonly AvatarStyle[] = [
  'classical',
  'baroque',
  'rock',
  'metal',
  'techno',
  'indie',
  'folk',
];

export interface PlayerAvatarConfig {
  gender: AvatarGender;
  style: AvatarStyle;
}

export const DEFAULT_AVATAR: PlayerAvatarConfig = {
  gender: 'boy',
  style: 'folk',
};

export function isAvatarGender(value: unknown): value is AvatarGender {
  return value === 'boy' || value === 'girl';
}

export function isAvatarStyle(value: unknown): value is AvatarStyle {
  return (
    typeof value === 'string' &&
    (AVATAR_STYLES as readonly string[]).includes(value)
  );
}

export function parseAvatarConfig(raw: unknown): PlayerAvatarConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isAvatarGender(obj.gender) || !isAvatarStyle(obj.style)) return null;
  return { gender: obj.gender, style: obj.style };
}

export interface AvatarStyleTheme {
  /** Circle background. */
  bg: string;
  /** Accent for accessories / clothing hint. */
  accent: string;
  /** Hair fill. */
  hair: string;
  /** Skin tone. */
  skin: string;
}

export const STYLE_THEMES: Record<AvatarStyle, AvatarStyleTheme> = {
  classical: {
    bg: '#3d4f6f',
    accent: '#d4af37',
    hair: '#2a2430',
    skin: '#f0c9a8',
  },
  baroque: {
    bg: '#5c3d2e',
    accent: '#c9a227',
    hair: '#f5e6c8',
    skin: '#ebc4a0',
  },
  rock: {
    bg: '#2b2b32',
    accent: '#e85d4c',
    hair: '#1a1a1e',
    skin: '#e8b896',
  },
  metal: {
    bg: '#1a1a1e',
    accent: '#8b8b95',
    hair: '#0d0d10',
    skin: '#d9a882',
  },
  techno: {
    bg: '#1e3a5f',
    accent: '#3de0c5',
    hair: '#243447',
    skin: '#e2b48f',
  },
  indie: {
    bg: '#4a6741',
    accent: '#e8c547',
    hair: '#6b3f2a',
    skin: '#f2c9a8',
  },
  folk: {
    bg: '#6b4f3a',
    accent: '#7cb342',
    hair: '#8b5a2b',
    skin: '#efc4a0',
  },
};
