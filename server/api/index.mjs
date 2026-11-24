/**
 * EarMemory auth + leaderboard HTTP API.
 * Run: npm run api:server
 * Client: VITE_API_URL=http://localhost:8788 npm run dev
 */

import { createServer } from 'node:http';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '../data');
const USERS_FILE = join(DATA_DIR, 'users.json');
const PORT = Number(process.env.API_PORT ?? 8788);

const CONTINENT = {
  EE: 'EU', FI: 'EU', LV: 'EU', LT: 'EU', SE: 'EU', NO: 'EU', DK: 'EU',
  DE: 'EU', FR: 'EU', GB: 'EU', IE: 'EU', NL: 'EU', BE: 'EU', PL: 'EU',
  CZ: 'EU', AT: 'EU', CH: 'EU', ES: 'EU', PT: 'EU', IT: 'EU', GR: 'EU',
  UA: 'EU', RU: 'EU', US: 'NA', CA: 'NA', MX: 'NA', BR: 'SA', AR: 'SA',
  CL: 'SA', CO: 'SA', JP: 'AS', KR: 'AS', CN: 'AS', IN: 'AS', TR: 'AS',
  IL: 'AS', AE: 'AS', AU: 'OC', NZ: 'OC', ZA: 'AF', EG: 'AF', NG: 'AF',
  KE: 'AF', MA: 'AF',
};

/** @typedef {{ playerId: string, email: string, passwordHash: string, salt: string, displayName: string, countryCode: string, lifetimeCredits: number, bestLevel: number }} User */
/** @typedef {{ token: string, playerId: string, createdAt: number }} Session */

mkdirSync(DATA_DIR, { recursive: true });

/** @type {User[]} */
let users = [];
/** @type {Session[]} */
let sessions = [];

function load() {
  if (!existsSync(USERS_FILE)) return;
  try {
    const raw = JSON.parse(readFileSync(USERS_FILE, 'utf8'));
    users = Array.isArray(raw.users) ? raw.users : [];
    sessions = Array.isArray(raw.sessions) ? raw.sessions : [];
  } catch {
    users = [];
    sessions = [];
  }
}

function persist() {
  writeFileSync(
    USERS_FILE,
    JSON.stringify({ users, sessions }, null, 2),
    'utf8',
  );
}

load();

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, 32).toString('hex');
  return { hash, salt };
}

function verifyPassword(password, salt, expectedHash) {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function publicUser(u) {
  return {
    playerId: u.playerId,
    email: u.email,
    displayName: u.displayName,
    countryCode: u.geoConsent ? u.countryCode : '',
    geoConsent: Boolean(u.geoConsent),
    lifetimeCredits: u.lifetimeCredits,
    bestLevel: u.bestLevel,
  };
}

function makeToken() {
  return randomBytes(24).toString('hex');
}

function authUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  const session = sessions.find((s) => s.token === token);
  if (!session) return null;
  return users.find((u) => u.playerId === session.playerId) ?? null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8') || '{}';
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function send(res, status, body) {
  const raw = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(raw);
}

function leaderboardFor(scope, me) {
  let pool = [...users];
  if (scope === 'nation') {
    pool = pool.filter((u) => u.countryCode === me.countryCode);
  } else if (scope === 'continent') {
    const c = CONTINENT[me.countryCode];
    pool = pool.filter((u) => CONTINENT[u.countryCode] === c);
  }
  pool.sort((a, b) => b.lifetimeCredits - a.lifetimeCredits);
  const entries = pool.slice(0, 50).map((u, i) => ({
    rank: i + 1,
    playerId: u.playerId,
    displayName: u.displayName,
    countryCode: u.countryCode,
    lifetimeCredits: u.lifetimeCredits,
    isYou: u.playerId === me.playerId,
  }));
  const myIndex = pool.findIndex((u) => u.playerId === me.playerId);
  const meEntry =
    myIndex >= 0
      ? {
          rank: myIndex + 1,
          playerId: me.playerId,
          displayName: me.displayName,
          countryCode: me.countryCode,
          lifetimeCredits: me.lifetimeCredits,
          isYou: true,
        }
      : null;
  return { scope, entries, me: meEntry, mode: 'online' };
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    send(res, 204, {});
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  try {
    if (req.method === 'POST' && url.pathname === '/auth/register') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim().slice(0, 24);
      const geoConsent = Boolean(body.geoConsent);
      const countryCode = geoConsent
        ? String(body.countryCode || '').toUpperCase()
        : '';
      if (!email.includes('@') || password.length < 8 || displayName.length < 2) {
        send(res, 400, { error: 'Vigased väljad', code: 'invalid' });
        return;
      }
      if (geoConsent && !CONTINENT[countryCode]) {
        send(res, 400, { error: 'Tundmatu riik', code: 'invalid' });
        return;
      }
      if (users.some((u) => u.email === email)) {
        send(res, 409, { error: 'E-post kasutusel', code: 'exists' });
        return;
      }
      const { hash, salt } = hashPassword(password);
      const user = {
        playerId: randomBytes(12).toString('hex'),
        email,
        passwordHash: hash,
        salt,
        displayName,
        countryCode,
        geoConsent,
        lifetimeCredits: Math.max(0, Number(body.lifetimeCredits) || 0),
        bestLevel: Math.max(0, Number(body.bestLevel) || 0),
      };
      users.push(user);
      const token = makeToken();
      sessions.push({ token, playerId: user.playerId, createdAt: Date.now() });
      persist();
      send(res, 200, { token, user: publicUser(user) });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/auth/login') {
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const user = users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
        send(res, 401, { error: 'Vale e-post või parool', code: 'invalid' });
        return;
      }
      const token = makeToken();
      sessions.push({ token, playerId: user.playerId, createdAt: Date.now() });
      persist();
      send(res, 200, { token, user: publicUser(user) });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/me/sync') {
      const user = authUser(req);
      if (!user) {
        send(res, 401, { error: 'Pole sisse logitud' });
        return;
      }
      const body = await readBody(req);
      if (body.lifetimeCredits != null) {
        user.lifetimeCredits = Math.max(
          user.lifetimeCredits,
          Math.floor(Number(body.lifetimeCredits) || 0),
        );
      }
      if (body.bestLevel != null) {
        user.bestLevel = Math.max(
          user.bestLevel,
          Math.floor(Number(body.bestLevel) || 0),
        );
      }
      if (body.displayName) {
        user.displayName = String(body.displayName).trim().slice(0, 24) || user.displayName;
      }
      if (body.countryCode && CONTINENT[String(body.countryCode).toUpperCase()]) {
        user.countryCode = String(body.countryCode).toUpperCase();
      }
      persist();
      send(res, 200, { user: publicUser(user) });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/leaderboard') {
      const user = authUser(req);
      if (!user) {
        send(res, 401, { error: 'Pole sisse logitud' });
        return;
      }
      const scope = url.searchParams.get('scope') || 'world';
      if (!['world', 'nation', 'continent'].includes(scope)) {
        send(res, 400, { error: 'Vigane scope' });
        return;
      }
      send(res, 200, leaderboardFor(scope, user));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/health') {
      send(res, 200, { ok: true });
      return;
    }

    send(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error(err);
    send(res, 500, { error: 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`EarMemory API on http://localhost:${PORT}`);
});
