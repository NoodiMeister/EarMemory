import type { AuthSession, AuthUser } from './types';

const SESSION_KEY = 'earmemory.auth.session';

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.token || !parsed?.user?.playerId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore.
  }
}

export function updateSessionUser(patch: Partial<AuthUser>): AuthSession | null {
  const current = loadSession();
  if (!current) return null;
  const next: AuthSession = {
    ...current,
    user: { ...current.user, ...patch },
  };
  saveSession(next);
  return next;
}

export function isLoggedIn(): boolean {
  return loadSession() != null;
}
