export const RANKING_TOP_N = 50;

/** Legacy / WS tournament board entry. */
export interface RankingEntry {
  id: string;
  name: string;
  credits: number;
  bestLevel: number;
  updatedAt: number;
  isYou?: boolean;
  countryCode?: string | null;
  geoRegion?: string | null;
}

export type LeaderboardScope = 'nation' | 'continent' | 'world';

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  countryCode: string;
  lifetimeCredits: number;
  isYou?: boolean;
}

export interface LeaderboardResult {
  scope: LeaderboardScope;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
  mode: 'online' | 'demo';
}
