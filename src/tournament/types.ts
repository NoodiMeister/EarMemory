import type { SequenceEvent } from '../game/types';

export const TOURNAMENT_UNLOCK_LEVEL = 280;
export const TOURNAMENT_STAKE_OPTIONS = [0, 10, 25, 50] as const;
export type TournamentStake = (typeof TOURNAMENT_STAKE_OPTIONS)[number];

export const TOURNAMENT_MIN_PLAYERS = 2;
export const TOURNAMENT_MAX_PLAYERS = 4;
export const TOURNAMENT_LOBBY_COUNTDOWN_MS = 4000;

export type TournamentPhase =
  | 'idle'
  | 'connecting'
  | 'lobby'
  | 'countdown'
  | 'match'
  | 'result'
  | 'error';

export interface TournamentPlayer {
  id: string;
  name: string;
  stake: number;
  score: number;
  finished: boolean;
  isBot?: boolean;
  isYou?: boolean;
}

export interface TournamentMatchPayload {
  seed: number;
  sequence: SequenceEvent[];
  pot: number;
  level: number;
}

export interface TournamentResult {
  pot: number;
  winnerId: string;
  winnerName: string;
  creditDelta: number;
  rankings: TournamentPlayer[];
  mode: 'online' | 'demo';
}

/** Client → server */
export type ClientMessage =
  | {
      type: 'join';
      playerId: string;
      name: string;
      stake: number;
    }
  | { type: 'progress'; score: number }
  | { type: 'finish'; score: number }
  | { type: 'leave' };

/** Server → client */
export type ServerMessage =
  | {
      type: 'lobby_update';
      roomId: string;
      players: TournamentPlayer[];
      pot: number;
      countdownMs: number | null;
    }
  | {
      type: 'match_start';
      seed: number;
      sequence: SequenceEvent[];
      pot: number;
      level: number;
    }
  | {
      type: 'leaderboard';
      players: TournamentPlayer[];
    }
  | {
      type: 'match_result';
      pot: number;
      winnerId: string;
      winnerName: string;
      creditDelta: number;
      rankings: TournamentPlayer[];
    }
  | { type: 'error'; message: string };

export function canEnterTournament(bestLevel: number): boolean {
  return bestLevel >= TOURNAMENT_UNLOCK_LEVEL;
}
