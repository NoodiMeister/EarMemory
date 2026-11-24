import type { AuthSession, AuthUser, LoginInput, RegisterInput } from './types';
import { AuthError } from './types';
import { localLogin, localRegister, localSyncProfile } from './localAuth';
import { clearSession, loadSession, saveSession } from './session';

export function getApiBaseUrl(): string | null {
  const fromEnv = import.meta.env.VITE_API_URL as string | undefined;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim().replace(/\/$/, '');
  return null;
}

export async function registerAccount(
  input: RegisterInput,
  seed: { lifetimeCredits: number; bestLevel: number },
): Promise<AuthSession> {
  const base = getApiBaseUrl();
  if (!base) return localRegister(input, seed);

  try {
    const res = await fetch(`${base}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...input, ...seed }),
    });
    const data = (await res.json()) as {
      error?: string;
      code?: string;
      token?: string;
      user?: AuthUser;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new AuthError(
        data.code === 'exists' ? 'exists' : 'invalid',
        data.error ?? 'Registreerimine ebaõnnestus',
      );
    }
    const session: AuthSession = { token: data.token, user: data.user };
    saveSession(session);
    return session;
  } catch (err) {
    if (err instanceof AuthError) throw err;
    throw new AuthError('network', 'Serveriga ei saanud ühendust');
  }
}

export async function loginAccount(input: LoginInput): Promise<AuthSession> {
  const base = getApiBaseUrl();
  if (!base) return localLogin(input);

  try {
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as {
      error?: string;
      code?: string;
      token?: string;
      user?: AuthUser;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new AuthError(
        data.code === 'not_found' ? 'not_found' : 'invalid',
        data.error ?? 'Sisselogimine ebaõnnestus',
      );
    }
    const session: AuthSession = { token: data.token, user: data.user };
    saveSession(session);
    return session;
  } catch (err) {
    if (err instanceof AuthError) throw err;
    throw new AuthError('network', 'Serveriga ei saanud ühendust');
  }
}

export function logoutAccount(): void {
  clearSession();
}

export async function syncProfile(patch: {
  lifetimeCredits?: number;
  bestLevel?: number;
  displayName?: string;
  countryCode?: string;
}): Promise<AuthUser | null> {
  const session = loadSession();
  if (!session) return null;

  const base = getApiBaseUrl();
  if (!base) return localSyncProfile(patch);

  try {
    const res = await fetch(`${base}/me/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { user?: AuthUser; error?: string };
    if (!res.ok || !data.user) return localSyncProfile(patch);
    saveSession({ ...session, user: data.user });
    return data.user;
  } catch {
    return localSyncProfile(patch);
  }
}
