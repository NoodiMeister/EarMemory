const PLAYER_ID_KEY = 'earmemory.tournament.playerId';
const DISPLAY_NAME_KEY = 'earmemory.tournament.displayName';

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY);
    if (existing) return existing;
    const id = randomId();
    localStorage.setItem(PLAYER_ID_KEY, id);
    return id;
  } catch {
    return randomId();
  }
}

export function loadDisplayName(): string {
  try {
    return localStorage.getItem(DISPLAY_NAME_KEY) ?? 'Mängija';
  } catch {
    return 'Mängija';
  }
}

export function saveDisplayName(name: string): void {
  try {
    const trimmed = name.trim().slice(0, 24) || 'Mängija';
    localStorage.setItem(DISPLAY_NAME_KEY, trimmed);
  } catch {
    // Ignore.
  }
}
