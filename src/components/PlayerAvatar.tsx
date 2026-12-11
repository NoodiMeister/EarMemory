import type { PlayerAvatarConfig } from '../game/avatar';
import { MusicalAvatar } from './MusicalAvatar';

export function playerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

interface PlayerAvatarProps {
  name: string;
  /** Musical-identity avatar from settings. */
  avatarConfig?: PlayerAvatarConfig | null;
  size?: 'sm' | 'md' | 'lg';
}

export function PlayerAvatar({
  name,
  avatarConfig = null,
  size = 'md',
}: PlayerAvatarProps) {
  const initials = playerInitials(name);
  const showAvatar = Boolean(avatarConfig);

  return (
    <span
      className={`player-avatar player-avatar--${size}${
        showAvatar ? ' player-avatar--musical' : ''
      }`}
      aria-hidden={showAvatar ? undefined : true}
      role={showAvatar ? 'img' : undefined}
      aria-label={showAvatar ? name : undefined}
    >
      {showAvatar && avatarConfig ? (
        <MusicalAvatar config={avatarConfig} />
      ) : (
        initials
      )}
    </span>
  );
}
