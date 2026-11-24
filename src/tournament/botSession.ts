import {
  TOURNAMENT_LOBBY_COUNTDOWN_MS,
  TOURNAMENT_MAX_PLAYERS,
  type ClientMessage,
  type ServerMessage,
  type TournamentPlayer,
} from './types';
import { generateTournamentSequence } from './sequence';
import { createSeededRandom } from './seededRandom';

type Listener = (msg: ServerMessage) => void;

const BOT_NAMES = ['Aria', 'Beats', 'Cadence'];

/**
 * Local live-demo: 1 human + 3 bots, same seed/sequence, bots score with delay.
 * Implements the same message surface as the WS server.
 */
export class BotTournamentSession {
  private listeners = new Set<Listener>();
  private players: TournamentPlayer[] = [];
  private pot = 0;
  private seed = 0;
  private humanId = '';
  private finishedCount = 0;
  private botTimers: number[] = [];
  private started = false;

  onMessage(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(msg: ServerMessage): void {
    for (const listener of this.listeners) listener(msg);
  }

  send(msg: ClientMessage): void {
    if (msg.type === 'join') {
      this.handleJoin(msg.playerId, msg.name, msg.stake);
      return;
    }
    if (msg.type === 'progress') {
      this.updateScore(this.humanId, msg.score, false);
      return;
    }
    if (msg.type === 'finish') {
      this.updateScore(this.humanId, msg.score, true);
      this.finishedCount += 1;
      this.maybeFinish();
      return;
    }
    if (msg.type === 'leave') {
      this.dispose();
    }
  }

  private handleJoin(playerId: string, name: string, stake: number): void {
    this.disposeTimers();
    this.humanId = playerId;
    this.finishedCount = 0;
    this.started = false;
    this.seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;

    this.players = [
      {
        id: playerId,
        name,
        stake,
        score: 0,
        finished: false,
        isYou: true,
      },
      ...BOT_NAMES.slice(0, TOURNAMENT_MAX_PLAYERS - 1).map((botName, i) => ({
        id: `bot-${i}`,
        name: botName,
        stake,
        score: 0,
        finished: false,
        isBot: true,
      })),
    ];
    this.pot = this.players.reduce((sum, p) => sum + p.stake, 0);

    this.emit({
      type: 'lobby_update',
      roomId: 'demo-local',
      players: this.snapshot(),
      pot: this.pot,
      countdownMs: TOURNAMENT_LOBBY_COUNTDOWN_MS,
    });

    window.setTimeout(() => this.startMatch(), TOURNAMENT_LOBBY_COUNTDOWN_MS);
  }

  private startMatch(): void {
    if (this.started) return;
    this.started = true;
    const sequence = generateTournamentSequence(this.seed);
    this.emit({
      type: 'match_start',
      seed: this.seed,
      sequence,
      pot: this.pot,
      level: 280,
    });
    this.scheduleBots(sequence.length);
  }

  private scheduleBots(eventCount: number): void {
    const random = createSeededRandom(this.seed ^ 0xabc);
    for (const player of this.players) {
      if (!player.isBot) continue;
      const thinkMs = 9000 + Math.floor(random() * 7000);
      const accuracy = 0.55 + random() * 0.35;
      const timer = window.setTimeout(() => {
        const correct = Math.round(eventCount * accuracy);
        const score = correct * 100 + Math.floor(random() * 40 * correct);
        this.updateScore(player.id, score, true);
        this.finishedCount += 1;
        this.maybeFinish();
      }, thinkMs);
      this.botTimers.push(timer);
    }
  }

  private updateScore(id: string, score: number, finished: boolean): void {
    this.players = this.players.map((p) =>
      p.id === id ? { ...p, score, finished: finished || p.finished } : p,
    );
    this.emit({ type: 'leaderboard', players: this.snapshot() });
  }

  private maybeFinish(): void {
    const allDone = this.players.every((p) => p.finished);
    if (!allDone && this.finishedCount < this.players.length) return;

    const rankings = [...this.players].sort((a, b) => b.score - a.score);
    const winner = rankings[0]!;
    const creditDelta = winner.id === this.humanId ? this.pot : 0;

    this.emit({
      type: 'match_result',
      pot: this.pot,
      winnerId: winner.id,
      winnerName: winner.name,
      creditDelta,
      rankings: rankings.map((p) => ({
        ...p,
        isYou: p.id === this.humanId,
      })),
    });
  }

  private snapshot(): TournamentPlayer[] {
    return this.players.map((p) => ({
      ...p,
      isYou: p.id === this.humanId,
    }));
  }

  private disposeTimers(): void {
    for (const t of this.botTimers) window.clearTimeout(t);
    this.botTimers = [];
  }

  dispose(): void {
    this.disposeTimers();
    this.listeners.clear();
  }
}
