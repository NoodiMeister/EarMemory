import {
  DEFAULT_AVATAR,
  parseAvatarConfig,
  type PlayerAvatarConfig,
} from './avatar';
import { isRegistered } from '../registration';

const BEST_LEVEL_KEY = 'earmemory.bestLevel';
const TUTORIAL_DONE_KEY = 'earmemory.tutorialDone';
const CREDITS_KEY = 'earmemory.credits';
const LIFETIME_CREDITS_KEY = 'earmemory.lifetimeCredits';
const AVATAR_KEY = 'earmemory.avatar';

/** Progress (level, credits, awards) persists only for registered players. */
export function canPersistProgress(): boolean {
  return isRegistered();
}

export function loadBestLevel(): number {
  if (!canPersistProgress()) return 0;
  try {
    const raw = localStorage.getItem(BEST_LEVEL_KEY);
    const n = raw == null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBestLevel(level: number): void {
  if (!canPersistProgress()) return;
  try {
    const previous = loadBestLevel();
    if (level > previous) {
      localStorage.setItem(BEST_LEVEL_KEY, String(level));
    }
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function loadTutorialDone(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveTutorialDone(): void {
  try {
    localStorage.setItem(TUTORIAL_DONE_KEY, '1');
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function loadCredits(): number {
  if (!canPersistProgress()) return 0;
  try {
    const raw = localStorage.getItem(CREDITS_KEY);
    const n = raw == null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveCredits(credits: number): void {
  if (!canPersistProgress()) return;
  try {
    localStorage.setItem(CREDITS_KEY, String(Math.max(0, Math.floor(credits))));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function loadLifetimeCredits(): number {
  if (!canPersistProgress()) return 0;
  try {
    const raw = localStorage.getItem(LIFETIME_CREDITS_KEY);
    const n = raw == null ? 0 : Number.parseInt(raw, 10);
    if (!Number.isFinite(n) || n <= 0) return loadCredits();
    return n;
  } catch {
    return loadCredits();
  }
}

/** Raise lifetime total when the player earns credits (never decreases). */
export function addLifetimeCredits(amount: number): number {
  const gain = Math.max(0, Math.floor(amount));
  if (!canPersistProgress()) return gain;
  const next = loadLifetimeCredits() + gain;
  try {
    localStorage.setItem(LIFETIME_CREDITS_KEY, String(next));
  } catch {
    // Ignore.
  }
  return next;
}

export function saveLifetimeCredits(total: number): number {
  const next = Math.max(0, Math.floor(total));
  if (!canPersistProgress()) return next;
  try {
    localStorage.setItem(LIFETIME_CREDITS_KEY, String(next));
  } catch {
    // Ignore.
  }
  return next;
}

/**
 * After registration completes, write the current in-memory session
 * so demo progress becomes durable.
 */
export function persistSessionProgress(input: {
  credits: number;
  bestLevel: number;
  lifetimeCredits?: number;
  unlockedThemeIds?: string[];
  unlockedPortraitIds?: string[];
  activeThemeId?: string;
}): void {
  if (!isRegistered()) return;
  try {
    localStorage.setItem(
      CREDITS_KEY,
      String(Math.max(0, Math.floor(input.credits))),
    );
    if (input.bestLevel > 0) {
      localStorage.setItem(BEST_LEVEL_KEY, String(Math.floor(input.bestLevel)));
    }
    if (input.lifetimeCredits != null) {
      localStorage.setItem(
        LIFETIME_CREDITS_KEY,
        String(Math.max(0, Math.floor(input.lifetimeCredits))),
      );
    }
    if (input.unlockedThemeIds) {
      const themes = new Set(input.unlockedThemeIds);
      themes.add('classic');
      localStorage.setItem(THEMES_KEY, JSON.stringify([...themes]));
    }
    if (input.unlockedPortraitIds) {
      localStorage.setItem(
        PORTRAITS_KEY,
        JSON.stringify(input.unlockedPortraitIds),
      );
    }
    if (input.activeThemeId) {
      localStorage.setItem(ACTIVE_THEME_KEY, input.activeThemeId);
    }
  } catch {
    // Ignore.
  }
}

const LESSON_TRIAD_KEY = 'earmemory.lesson.triad';
const LESSON_TETRAD_KEY = 'earmemory.lesson.tetrad';

export function loadHarmonyLessonDone(kind: 'triad' | 'tetrad'): boolean {
  if (!canPersistProgress()) return false;
  try {
    const key = kind === 'triad' ? LESSON_TRIAD_KEY : LESSON_TETRAD_KEY;
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function saveHarmonyLessonDone(kind: 'triad' | 'tetrad'): void {
  if (!canPersistProgress()) return;
  try {
    const key = kind === 'triad' ? LESSON_TRIAD_KEY : LESSON_TETRAD_KEY;
    localStorage.setItem(key, '1');
  } catch {
    // Ignore.
  }
}

const THEMES_KEY = 'earmemory.awards.themes';
const PORTRAITS_KEY = 'earmemory.awards.portraits';
const ACTIVE_THEME_KEY = 'earmemory.awards.activeTheme';

function loadIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function saveIdSet(key: string, ids: Set<string>): void {
  if (!canPersistProgress()) return;
  try {
    localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // Ignore quota / private mode errors.
  }
}

export function loadUnlockedThemeIds(): Set<string> {
  if (!canPersistProgress()) return new Set(['classic']);
  const set = loadIdSet(THEMES_KEY);
  set.add('classic');
  return set;
}

export function saveUnlockedThemeIds(ids: Set<string>): void {
  if (!canPersistProgress()) return;
  const next = new Set(ids);
  next.add('classic');
  saveIdSet(THEMES_KEY, next);
}

export function loadUnlockedPortraitIds(): Set<string> {
  if (!canPersistProgress()) return new Set();
  return loadIdSet(PORTRAITS_KEY);
}

export function saveUnlockedPortraitIds(ids: Set<string>): void {
  if (!canPersistProgress()) return;
  saveIdSet(PORTRAITS_KEY, ids);
}

export function loadActiveThemeId(): string {
  if (!canPersistProgress()) return 'classic';
  try {
    const raw = localStorage.getItem(ACTIVE_THEME_KEY);
    return raw && raw.length > 0 ? raw : 'classic';
  } catch {
    return 'classic';
  }
}

export function saveActiveThemeId(id: string): void {
  if (!canPersistProgress()) return;
  try {
    localStorage.setItem(ACTIVE_THEME_KEY, id);
  } catch {
    // Ignore.
  }
}

export function loadAvatarConfig(): PlayerAvatarConfig {
  if (!canPersistProgress()) return { ...DEFAULT_AVATAR };
  try {
    const raw = localStorage.getItem(AVATAR_KEY);
    if (!raw) return { ...DEFAULT_AVATAR };
    const parsed = parseAvatarConfig(JSON.parse(raw) as unknown);
    return parsed ?? { ...DEFAULT_AVATAR };
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function saveAvatarConfig(config: PlayerAvatarConfig): void {
  if (!canPersistProgress()) return;
  try {
    localStorage.setItem(
      AVATAR_KEY,
      JSON.stringify({ gender: config.gender, style: config.style }),
    );
  } catch {
    // Ignore.
  }
}
