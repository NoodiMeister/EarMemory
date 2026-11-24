import { getApiBaseUrl } from '../auth';
import { loadSession } from '../auth/session';
import { localAllPublicPlayers } from '../auth/localAuth';
import { continentForCountry } from './countries';
import type { LeaderboardEntry, LeaderboardResult, LeaderboardScope } from './types';

interface BoardPlayer {
  playerId: string;
  displayName: string;
  countryCode: string;
  lifetimeCredits: number;
}

const DEMO_RIVALS: BoardPlayer[] = [
  { playerId: 'demo-1', displayName: 'Sofia', countryCode: 'EE', lifetimeCredits: 4200 },
  { playerId: 'demo-2', displayName: 'Mati', countryCode: 'EE', lifetimeCredits: 3100 },
  { playerId: 'demo-3', displayName: 'Aino', countryCode: 'FI', lifetimeCredits: 5100 },
  { playerId: 'demo-4', displayName: 'Lars', countryCode: 'SE', lifetimeCredits: 2800 },
  { playerId: 'demo-5', displayName: 'Ines', countryCode: 'DE', lifetimeCredits: 6400 },
  { playerId: 'demo-6', displayName: 'Yuki', countryCode: 'JP', lifetimeCredits: 7200 },
  { playerId: 'demo-7', displayName: 'Noah', countryCode: 'US', lifetimeCredits: 3900 },
  { playerId: 'demo-8', displayName: 'Amara', countryCode: 'NG', lifetimeCredits: 2500 },
  { playerId: 'demo-9', displayName: 'Diego', countryCode: 'BR', lifetimeCredits: 4500 },
  { playerId: 'demo-10', displayName: 'Mia', countryCode: 'AU', lifetimeCredits: 3300 },
];

function filterPool(
  pool: Array<{ playerId: string; displayName: string; countryCode: string; lifetimeCredits: number }>,
  scope: LeaderboardScope,
  myCountry: string,
): typeof pool {
  if (scope === 'world') return pool;
  if (!myCountry) return pool;
  if (scope === 'nation') {
    return pool.filter((p) => p.countryCode === myCountry);
  }
  const myContinent = continentForCountry(myCountry);
  if (!myContinent) return pool;
  return pool.filter((p) => continentForCountry(p.countryCode) === myContinent);
}

function rankList(
  pool: Array<{ playerId: string; displayName: string; countryCode: string; lifetimeCredits: number }>,
  myId: string,
): { entries: LeaderboardEntry[]; me: LeaderboardEntry | null } {
  const sorted = [...pool].sort((a, b) => b.lifetimeCredits - a.lifetimeCredits);
  const entries: LeaderboardEntry[] = sorted.slice(0, 50).map((p, i) => ({
    rank: i + 1,
    playerId: p.playerId,
    displayName: p.displayName,
    countryCode: p.countryCode,
    lifetimeCredits: p.lifetimeCredits,
    isYou: p.playerId === myId,
  }));
  const myIndex = sorted.findIndex((p) => p.playerId === myId);
  const me =
    myIndex >= 0
      ? {
          rank: myIndex + 1,
          playerId: sorted[myIndex]!.playerId,
          displayName: sorted[myIndex]!.displayName,
          countryCode: sorted[myIndex]!.countryCode,
          lifetimeCredits: sorted[myIndex]!.lifetimeCredits,
          isYou: true,
        }
      : null;
  return { entries, me };
}

function buildDemo(scope: LeaderboardScope): LeaderboardResult {
  const session = loadSession();
  const meUser = session?.user;
  const locals = localAllPublicPlayers();
  const byId = new Map<string, BoardPlayer>();
  for (const d of DEMO_RIVALS) {
    byId.set(d.playerId, { ...d });
  }
  for (const u of locals) {
    byId.set(u.playerId, {
      playerId: u.playerId,
      displayName: u.displayName,
      countryCode: u.countryCode || 'XX',
      lifetimeCredits: u.lifetimeCredits,
    });
  }
  if (meUser) {
    byId.set(meUser.playerId, {
      playerId: meUser.playerId,
      displayName: meUser.displayName,
      countryCode: meUser.countryCode || 'XX',
      lifetimeCredits: meUser.lifetimeCredits,
    });
  }
  const myCountry = meUser?.countryCode || '';
  const myId = meUser?.playerId ?? '';
  const filtered = filterPool([...byId.values()], scope, myCountry);
  const { entries, me } = rankList(filtered, myId);
  return { scope, entries, me, mode: 'demo' };
}

export async function fetchLeaderboard(
  scope: LeaderboardScope,
): Promise<LeaderboardResult> {
  const base = getApiBaseUrl();
  const session = loadSession();
  if (!base || !session) return buildDemo(scope);

  try {
    const res = await fetch(
      `${base}/leaderboard?scope=${encodeURIComponent(scope)}`,
      {
        headers: { Authorization: `Bearer ${session.token}` },
      },
    );
    if (!res.ok) return buildDemo(scope);
    const data = (await res.json()) as LeaderboardResult;
    return { ...data, mode: 'online' };
  } catch {
    return buildDemo(scope);
  }
}
