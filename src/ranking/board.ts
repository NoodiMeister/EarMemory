import { loadRegistration } from '../registration';
import { getOrCreatePlayerId, loadDisplayName } from '../tournament/identity';
import { getTournamentWsUrl } from '../tournament/wsClient';
import { RANKING_TOP_N, type RankingEntry } from './types';

function localGeoFields(): Pick<RankingEntry, 'countryCode' | 'geoRegion'> {
  const reg = loadRegistration();
  if (!reg.geoConsent || !reg.geoCapturedOnce) {
    return { countryCode: null, geoRegion: null };
  }
  return {
    countryCode: reg.countryCode,
    geoRegion: reg.geoRegion,
  };
}

const LOCAL_BOARD_KEY = 'earmemory.ranking.board';

function loadLocalBoard(): RankingEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_BOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is RankingEntry =>
        !!e &&
        typeof e === 'object' &&
        typeof (e as RankingEntry).id === 'string' &&
        typeof (e as RankingEntry).credits === 'number',
    );
  } catch {
    return [];
  }
}

function saveLocalBoard(entries: RankingEntry[]): void {
  try {
    localStorage.setItem(LOCAL_BOARD_KEY, JSON.stringify(entries.slice(0, RANKING_TOP_N)));
  } catch {
    // Ignore.
  }
}

function sortByCredits(entries: RankingEntry[]): RankingEntry[] {
  return [...entries].sort((a, b) => {
    if (b.credits !== a.credits) return b.credits - a.credits;
    if (b.bestLevel !== a.bestLevel) return b.bestLevel - a.bestLevel;
    return a.name.localeCompare(b.name, 'et');
  });
}

/** Upsert the local player into the cached board and return ranked list. */
export function upsertLocalPlayer(credits: number, bestLevel: number): RankingEntry[] {
  const id = getOrCreatePlayerId();
  const name = loadDisplayName();
  const board = loadLocalBoard().filter((e) => e.id !== id);
  const geo = localGeoFields();
  board.push({
    id,
    name,
    credits: Math.max(0, Math.floor(credits)),
    bestLevel: Math.max(0, Math.floor(bestLevel)),
    updatedAt: Date.now(),
    countryCode: geo.countryCode,
    geoRegion: geo.geoRegion,
  });
  const sorted = sortByCredits(board);
  saveLocalBoard(sorted);
  return markYou(sorted, id);
}

function markYou(entries: RankingEntry[], youId: string): RankingEntry[] {
  return entries.map((e) => ({ ...e, isYou: e.id === youId }));
}

export function getLocalRank(credits: number, bestLevel: number): {
  rank: number;
  total: number;
  entries: RankingEntry[];
} {
  const entries = upsertLocalPlayer(credits, bestLevel);
  const id = getOrCreatePlayerId();
  const idx = entries.findIndex((e) => e.id === id);
  return {
    rank: idx >= 0 ? idx + 1 : entries.length,
    total: entries.length,
    entries,
  };
}

/**
 * Merge remote entries with local player, prefer higher credits per id.
 */
export function mergeBoards(
  remote: RankingEntry[],
  localCredits: number,
  localBestLevel: number,
): RankingEntry[] {
  const id = getOrCreatePlayerId();
  const name = loadDisplayName();
  const map = new Map<string, RankingEntry>();
  for (const e of remote) {
    map.set(e.id, { ...e, isYou: e.id === id });
  }
  const geo = localGeoFields();
  const self: RankingEntry = {
    id,
    name,
    credits: Math.max(0, Math.floor(localCredits)),
    bestLevel: Math.max(0, Math.floor(localBestLevel)),
    updatedAt: Date.now(),
    isYou: true,
    countryCode: geo.countryCode,
    geoRegion: geo.geoRegion,
  };
  const prev = map.get(id);
  if (!prev || self.credits >= prev.credits) {
    map.set(id, self);
  } else {
    map.set(id, { ...prev, isYou: true, name });
  }
  const sorted = sortByCredits([...map.values()]);
  saveLocalBoard(sorted);
  return markYou(sorted, id);
}

/** HTTP ranking API (same host as WS, http(s) instead of ws(s)). */
export function rankingHttpUrl(): string | null {
  const ws = getTournamentWsUrl();
  if (!ws) return null;
  try {
    const u = new URL(ws);
    u.protocol = u.protocol === 'wss:' ? 'https:' : 'http:';
    u.pathname = '/ranking';
    u.search = '';
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

export async function fetchAndMergeRanking(
  credits: number,
  bestLevel: number,
): Promise<{ entries: RankingEntry[]; rank: number; online: boolean }> {
  const youId = getOrCreatePlayerId();
  const http = rankingHttpUrl();

  if (http) {
    try {
      await fetch(http, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: youId,
          name: loadDisplayName(),
          credits: Math.max(0, Math.floor(credits)),
          bestLevel: Math.max(0, Math.floor(bestLevel)),
          ...localGeoFields(),
        }),
      });
      const res = await fetch(http);
      if (res.ok) {
        const data = (await res.json()) as { entries?: RankingEntry[] };
        const remote = Array.isArray(data.entries) ? data.entries : [];
        const entries = mergeBoards(remote, credits, bestLevel);
        const idx = entries.findIndex((e) => e.id === youId);
        return {
          entries,
          rank: idx >= 0 ? idx + 1 : entries.length,
          online: true,
        };
      }
    } catch {
      // Fall through to local.
    }
  }

  const local = getLocalRank(credits, bestLevel);
  return { entries: local.entries, rank: local.rank, online: false };
}

export function rankTitle(rank: number): string {
  if (rank <= 0) return '—';
  return `${rank}.`;
}
