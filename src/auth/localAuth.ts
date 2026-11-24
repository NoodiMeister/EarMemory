/**
 * Offline / demo auth when VITE_API_URL is unset.
 * Passwords stored as weak browser hashes — fine for local UX only.
 */

import { isValidCountryCode } from '../ranking/countries';
import { loadSession, saveSession, updateSessionUser } from './session';
import type { AuthSession, AuthUser, LoginInput, RegisterInput } from './types';
import { AuthError } from './types';

const USERS_KEY = 'earmemory.auth.localUsers';

interface LocalUserRecord {
  playerId: string;
  email: string;
  passwordHash: string;
  displayName: string;
  countryCode: string;
  geoConsent: boolean;
  lifetimeCredits: number;
  bestLevel: number;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`earmemory:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LocalUserRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users: LocalUserRecord[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function toUser(r: LocalUserRecord): AuthUser {
  return {
    playerId: r.playerId,
    email: r.email,
    displayName: r.displayName,
    countryCode: r.geoConsent ? r.countryCode : '',
    geoConsent: r.geoConsent,
    lifetimeCredits: r.lifetimeCredits,
    bestLevel: r.bestLevel,
  };
}

function makeToken(playerId: string): string {
  return `local.${playerId}.${Date.now().toString(36)}`;
}

export async function localRegister(
  input: RegisterInput,
  seed: { lifetimeCredits: number; bestLevel: number },
): Promise<AuthSession> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim().slice(0, 24);
  const countryCode = input.countryCode.toUpperCase();
  const geoConsent = Boolean(input.geoConsent);

  if (!email.includes('@') || input.password.length < 8) {
    throw new AuthError('invalid', 'E-post või parool ei sobi');
  }
  if (displayName.length < 2) {
    throw new AuthError('invalid', 'Nimi peab olema vähemalt 2 märki');
  }
  if (geoConsent && countryCode && !isValidCountryCode(countryCode)) {
    throw new AuthError('invalid', 'Riigi kood ei sobi');
  }

  const users = loadUsers();
  if (users.some((u) => u.email === email)) {
    throw new AuthError('exists', 'See e-post on juba kasutusel');
  }

  const playerId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `u-${Date.now().toString(36)}`;

  const record: LocalUserRecord = {
    playerId,
    email,
    passwordHash: await hashPassword(input.password),
    displayName,
    countryCode: geoConsent ? countryCode : '',
    geoConsent,
    lifetimeCredits: Math.max(0, seed.lifetimeCredits),
    bestLevel: Math.max(0, seed.bestLevel),
  };
  users.push(record);
  saveUsers(users);

  const session: AuthSession = {
    token: makeToken(playerId),
    user: toUser(record),
  };
  saveSession(session);
  return session;
}

export async function localLogin(input: LoginInput): Promise<AuthSession> {
  const email = input.email.trim().toLowerCase();
  const users = loadUsers();
  const record = users.find((u) => u.email === email);
  if (!record) throw new AuthError('not_found', 'Kontot ei leitud');
  const hash = await hashPassword(input.password);
  if (hash !== record.passwordHash) {
    throw new AuthError('invalid', 'Vale parool');
  }
  const session: AuthSession = {
    token: makeToken(record.playerId),
    user: toUser(record),
  };
  saveSession(session);
  return session;
}

export function localSyncProfile(patch: {
  lifetimeCredits?: number;
  bestLevel?: number;
  displayName?: string;
  countryCode?: string;
  geoConsent?: boolean;
}): AuthUser | null {
  const session = loadSession();
  if (!session) return null;
  const users = loadUsers();
  const idx = users.findIndex((u) => u.playerId === session.user.playerId);
  if (idx < 0) return null;
  const current = users[idx]!;
  const geoConsent =
    patch.geoConsent != null ? Boolean(patch.geoConsent) : current.geoConsent;
  const next: LocalUserRecord = {
    ...current,
    lifetimeCredits:
      patch.lifetimeCredits != null
        ? Math.max(current.lifetimeCredits, Math.floor(patch.lifetimeCredits))
        : current.lifetimeCredits,
    bestLevel:
      patch.bestLevel != null
        ? Math.max(current.bestLevel, Math.floor(patch.bestLevel))
        : current.bestLevel,
    displayName: patch.displayName?.trim().slice(0, 24) || current.displayName,
    geoConsent,
    countryCode: geoConsent
      ? patch.countryCode
        ? patch.countryCode.toUpperCase()
        : current.countryCode
      : '',
  };
  users[idx] = next;
  saveUsers(users);
  updateSessionUser(toUser(next));
  return toUser(next);
}

export function localAllPublicPlayers(): AuthUser[] {
  return loadUsers().map(toUser);
}
