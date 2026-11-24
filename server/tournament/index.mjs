/**
 * EarMemory live tournament WebSocket server.
 * Run: npm run tournament:server
 * Client: VITE_TOURNAMENT_WS=ws://localhost:8787 npm run dev
 */

import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';

// Clients rebuild the sequence from the shared seed; server relays scores + pot.
const PORT = Number(process.env.TOURNAMENT_PORT ?? 8787);
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
const COUNTDOWN_MS = 4000;
const STAKE_OK = new Set([0, 10, 25, 50]);

/** @typedef {{ id: string, name: string, stake: number, score: number, finished: boolean, ws: import('ws').WebSocket }} Seat */

/** @type {Map<string, { id: string, players: Seat[], pot: number, started: boolean, seed: number, countdown: ReturnType<typeof setTimeout>|null }>} */
const rooms = new Map();

function roomIdForStake(stake) {
  return `stake-${stake}`;
}

function publicPlayers(room, youId) {
  return room.players.map((p) => ({
    id: p.id,
    name: p.name,
    stake: p.stake,
    score: p.score,
    finished: p.finished,
    isYou: p.id === youId,
  }));
}

function broadcast(room, msg, exceptId = null) {
  const raw = JSON.stringify(msg);
  for (const p of room.players) {
    if (exceptId && p.id === exceptId) continue;
    if (p.ws.readyState === 1) p.ws.send(raw);
  }
}

function send(ws, msg) {
  if (ws.readyState === 1) ws.send(JSON.stringify(msg));
}

function ensureRoom(stake) {
  const id = roomIdForStake(stake);
  let room = rooms.get(id);
  if (!room || room.started) {
    room = {
      id,
      players: [],
      pot: 0,
      started: false,
      seed: 0,
      countdown: null,
    };
    rooms.set(id, room);
  }
  return room;
}

function lobbyPayload(room, youId) {
  return {
    type: 'lobby_update',
    roomId: room.id,
    players: publicPlayers(room, youId),
    pot: room.pot,
    countdownMs: room.countdown ? COUNTDOWN_MS : null,
  };
}

function maybeStartCountdown(room) {
  if (room.started || room.countdown) return;
  if (room.players.length < MIN_PLAYERS) return;
  if (room.players.length >= MAX_PLAYERS) {
    startMatch(room);
    return;
  }
  room.countdown = setTimeout(() => startMatch(room), COUNTDOWN_MS);
  for (const p of room.players) {
    send(p.ws, {
      ...lobbyPayload(room, p.id),
      countdownMs: COUNTDOWN_MS,
    });
  }
}

function startMatch(room) {
  if (room.started) return;
  if (room.countdown) {
    clearTimeout(room.countdown);
    room.countdown = null;
  }
  if (room.players.length < MIN_PLAYERS) return;
  room.started = true;
  room.seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
  // Clients generate sequence from seed (same algorithm).
  const payload = {
    type: 'match_start',
    seed: room.seed,
    sequence: [], // client regenerates via seed; empty means use seed
    pot: room.pot,
    level: 280,
  };
  // Attach a note that clients must use generateTournamentSequence(seed)
  for (const p of room.players) {
    send(p.ws, payload);
  }
}

function finishIfReady(room) {
  if (!room.started) return;
  if (!room.players.every((p) => p.finished)) return;
  const rankings = [...room.players].sort((a, b) => b.score - a.score);
  const winner = rankings[0];
  for (const p of room.players) {
    send(p.ws, {
      type: 'match_result',
      pot: room.pot,
      winnerId: winner.id,
      winnerName: winner.name,
      creditDelta: p.id === winner.id ? room.pot : 0,
      rankings: rankings.map((r) => ({
        id: r.id,
        name: r.name,
        stake: r.stake,
        score: r.score,
        finished: true,
        isYou: r.id === p.id,
      })),
    });
  }
  rooms.delete(room.id);
}

function removePlayer(ws) {
  for (const [id, room] of rooms) {
    const idx = room.players.findIndex((p) => p.ws === ws);
    if (idx < 0) continue;
    room.players.splice(idx, 1);
    room.pot = room.players.reduce((s, p) => s + p.stake, 0);
    if (room.players.length === 0) {
      if (room.countdown) clearTimeout(room.countdown);
      rooms.delete(id);
      return;
    }
    for (const p of room.players) send(p.ws, lobbyPayload(room, p.id));
  }
}

/** Prefer CDN / proxy country headers; localhost → EE for local demos. */
function countryFromRequest(req) {
  const headers = req.headers ?? {};
  const candidates = [
    headers['cf-ipcountry'],
    headers['x-vercel-ip-country'],
    headers['x-country-code'],
    headers['x-appengine-country'],
  ];
  for (const raw of candidates) {
    const code = String(raw || '')
      .trim()
      .toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1') return code;
  }
  const host = String(headers.host || '');
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) return 'EE';
  return null;
}

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/geo') {
    const countryCode = countryFromRequest(req);
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ countryCode, geoSource: 'ip' }));
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('EarMemory tournament WS\n');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  /** @type {Seat | null} */
  let seat = null;

  ws.on('message', (data) => {
    let msg;
    try {
      msg = JSON.parse(String(data));
    } catch {
      send(ws, { type: 'error', message: 'Vigane sõnum' });
      return;
    }

    if (msg.type === 'join') {
      const stake = Number(msg.stake) || 0;
      if (!STAKE_OK.has(stake)) {
        send(ws, { type: 'error', message: 'Vigane panus' });
        return;
      }
      const room = ensureRoom(stake);
      if (room.started || room.players.length >= MAX_PLAYERS) {
        send(ws, { type: 'error', message: 'Ruum täis — proovi uuesti' });
        return;
      }
      if (room.players.some((p) => p.id === msg.playerId)) {
        send(ws, { type: 'error', message: 'Juba liitunud' });
        return;
      }
      seat = {
        id: String(msg.playerId || `p-${Date.now()}`),
        name: String(msg.name || 'Mängija').slice(0, 24),
        stake,
        score: 0,
        finished: false,
        ws,
      };
      room.players.push(seat);
      room.pot = room.players.reduce((s, p) => s + p.stake, 0);
      for (const p of room.players) send(p.ws, lobbyPayload(room, p.id));
      maybeStartCountdown(room);
      return;
    }

    if (!seat) return;
    const room = [...rooms.values()].find((r) => r.players.includes(seat));
    if (!room) return;

    if (msg.type === 'progress') {
      seat.score = Math.max(0, Number(msg.score) || 0);
      broadcast(room, {
        type: 'leaderboard',
        players: publicPlayers(room, null).map((p) => ({
          ...p,
          isYou: false,
        })),
      });
      // Fix isYou per client
      for (const p of room.players) {
        send(p.ws, {
          type: 'leaderboard',
          players: publicPlayers(room, p.id),
        });
      }
      return;
    }

    if (msg.type === 'finish') {
      seat.score = Math.max(0, Number(msg.score) || 0);
      seat.finished = true;
      for (const p of room.players) {
        send(p.ws, {
          type: 'leaderboard',
          players: publicPlayers(room, p.id),
        });
      }
      finishIfReady(room);
      return;
    }

    if (msg.type === 'leave') {
      removePlayer(ws);
      seat = null;
    }
  });

  ws.on('close', () => removePlayer(ws));
});

server.listen(PORT, () => {
  console.log(`EarMemory tournament WS on ws://localhost:${PORT}`);
});
