import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import {
  GK_CATEGORIES,
  ICON_PUZZLE_PACKS,
  WORD_RUSH_ROUNDS,
  WORD_SCRAMBLE_PACKS,
  generateDeterministicMathQuestion,
  generateDynamicDeck,
  generateDynamicVaultMission,
  generateDynamicWordRack,
  getAvailableGkDeck,
  getAvailableIconPuzzleDeck,
  getAvailableWordScrambleDeck
} from './server/contentBank.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const ARBITRATION_WINDOW_MS = 180;
const MAX_ROOMS = 250;
const MAX_PLAYERS_PER_ROOM = 100;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

const rateBucket = new Map();
function rateLimit(maxPerMin = 60) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const list = (rateBucket.get(ip) || []).filter((t) => now - t < 60_000);
    if (list.length >= maxPerMin) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    list.push(now);
    rateBucket.set(ip, list);
    next();
  };
}

const ALLOWED_THEMES = new Set([
  'studio',
  'alabaster',
  'new_year',
  'diwali',
  'christmas',
  'halloween',
  'valentine',
  'thanksgiving'
]);
const ALLOWED_LOCATIONS = new Set(['us', 'global', 'uk_eu', 'ca', 'au', 'in']);
const ALLOWED_AGE_GROUPS = new Set(['little', 'kids', 'teens', 'adults', 'seniors']);
const ALLOWED_SOUNDS = new Set(['airhorn', 'bell', 'laser', 'ding', 'fanfare']);
const ALLOWED_GAMES = new Set([
  'lobby',
  'icon_puzzle',
  'word_scramble',
  'buzzer',
  'tambola',
  'gk_math',
  'memory',
  'word_rush',
  'vault',
  'reflex',
  'treasure'
]);
const PLAYER_COLORS = [
  '#2563eb',
  '#e11d48',
  '#15803d',
  '#d97706',
  '#0d9488',
  '#dc2626',
  '#4f46e5',
  '#65a30d'
];

// ============================================================
// Authentic 90-Ball Bingo / Tambola Generator & Verification
// ============================================================
function generateTambolaTicket() {
  const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
  const colCounts = Array(9).fill(1);
  let remaining = 6;
  while (remaining > 0) {
    const c = crypto.randomInt(0, 9);
    if (colCounts[c] < 3) {
      colCounts[c]++;
      remaining--;
    }
  }
  const rowCounts = [0, 0, 0];
  const colOrder = [...Array(9).keys()].sort((a, b) => colCounts[b] - colCounts[a]);
  for (const c of colOrder) {
    const count = colCounts[c];
    const minVal = c === 0 ? 1 : c * 10;
    const maxVal = c === 8 ? 90 : c * 10 + 9;
    const pool = [];
    for (let v = minVal; v <= maxVal; v++) pool.push(v);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosen = pool.slice(0, count).sort((a, b) => a - b);
    const candidateRows = [0, 1, 2].sort((r1, r2) => rowCounts[r1] - rowCounts[r2]);
    const pickedRows = candidateRows.slice(0, count).sort((a, b) => a - b);
    pickedRows.forEach((r, idx) => {
      grid[r][c] = chosen[idx];
      rowCounts[r]++;
    });
  }
  return grid;
}

function generateTambolaTickets(count = 1) {
  const safeCount = Math.max(1, Math.min(3, Number(count) || 1));
  return Array.from({ length: safeCount }, () => generateTambolaTicket());
}

function verifyTambolaClaim(ticket, calledSet, claimType) {
  if (!ticket) return false;
  const allNums = ticket.flat().filter((n) => typeof n === 'number');
  const hitCount = allNums.filter((n) => calledSet.has(n)).length;
  if (claimType === 'early5') return hitCount >= 5;
  if (claimType === 'fullHouse') return allNums.length > 0 && hitCount === allNums.length;
  if (claimType === 'topLine') {
    const row = ticket[0].filter((n) => typeof n === 'number');
    return row.length > 0 && row.every((n) => calledSet.has(n));
  }
  if (claimType === 'middleLine') {
    const row = ticket[1].filter((n) => typeof n === 'number');
    return row.length > 0 && row.every((n) => calledSet.has(n));
  }
  if (claimType === 'bottomLine') {
    const row = ticket[2].filter((n) => typeof n === 'number');
    return row.length > 0 && row.every((n) => calledSet.has(n));
  }
  if (claimType === 'corners') {
    const topNums = ticket[0].filter((n) => typeof n === 'number');
    const botNums = ticket[2].filter((n) => typeof n === 'number');
    const corners = [topNums[0], topNums[topNums.length - 1], botNums[0], botNums[botNums.length - 1]].filter(
      (n) => typeof n === 'number'
    );
    return corners.length >= 4 && corners.every((n) => calledSet.has(n));
  }
  return false;
}

// ============================================================
// Room State & Scheduled Invites Store
// ============================================================
const rooms = new Map();
const scheduledInvites = new Map();

function sanitizeText(value, maxLen = 60) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function generateRoomCode(prefix = 'PLAY') {
  const digits = crypto.randomInt(1000, 9999);
  return `${prefix}-${digits}`;
}

function createRoomWrapper(code, themeId = 'studio', locationId = 'us') {
  const safeTheme = ALLOWED_THEMES.has(themeId) ? themeId : 'studio';
  const safeLocation = ALLOWED_LOCATIONS.has(locationId) ? locationId : 'us';
  const initialIconDeck = getAvailableIconPuzzleDeck('regional', safeLocation, true, 10);
  const initialScrambleDeck = getAvailableWordScrambleDeck('regional', safeLocation, true, 10);
  const initialGkDeck = getAvailableGkDeck('Location & World Mix', safeLocation, true, 10);
  const initialVault = generateDynamicVaultMission(safeTheme);

  return {
    iconDeck: initialIconDeck,
    scrambleDeck: initialScrambleDeck,
    gkDeck: initialGkDeck,
    vaultCluesList: initialVault.clues,
    aiConfig: null, // Volatile RAM only — never serialized to clients or persisted
    state: {
      code,
      themeId: safeTheme,
      locationId: safeLocation,
      roomLocked: false,
      activeGame: 'lobby',
      hostRemote: {
        active: false,
        hostName: '',
        refereeOnly: false,
        aiProvider: null
      },
      players: [],
      buzzer: {
        status: 'locked',
        armedAt: null,
        earlyLockoutEnabled: true,
        entries: [],
        activeResponderIndex: 0,
        questionLabel: 'Tap "Arm Buzzers" when ready!'
      },
      iconPuzzle: {
        deckId: 'regional',
        sourceMode: 'available',
        sourceLabel: `Location Favorites (${initialIconDeck.length} puzzles)`,
        sourceEngine: 'curated',
        index: 0,
        revealed: false,
        showHint: false,
        solvedBy: null,
        currentItem: initialIconDeck[0] || null,
        totalItems: initialIconDeck.length
      },
      wordScramble: {
        deckId: 'regional',
        sourceMode: 'available',
        sourceLabel: `Location Favorites (${initialScrambleDeck.length} puzzles)`,
        sourceEngine: 'curated',
        index: 0,
        revealed: false,
        showHint: false,
        solvedBy: null,
        currentItem: initialScrambleDeck[0] || null,
        totalItems: initialScrambleDeck.length
      },
      tambola: {
        calledNumbers: [],
        currentNumber: null,
        autoCall: false,
        ticketsPerPlayer: 1,
        claims: {
          early5: null,
          corners: null,
          topLine: null,
          middleLine: null,
          bottomLine: null,
          fullHouse: null
        },
        lastBanner: null
      },
      gkMath: {
        mode: 'mixed',
        category: 'Location & World Mix',
        sourceMode: 'available',
        sourceLabel: `Location & World Mix (${initialGkDeck.length} verified + Math)`,
        sourceEngine: 'curated',
        index: 0,
        question: initialGkDeck[0] || null,
        showHint: false,
        revealed: false,
        answers: {},
        questionStartedAt: null
      },
      memory: {
        round: 1,
        phase: 'memorize',
        gridSize: 3,
        pattern: [0, 4, 8, 2],
        startedAt: null,
        submissions: {}
      },
      wordRush: {
        sourceMode: 'available',
        sourceLabel: 'Curated Party Rack',
        letters: WORD_RUSH_ROUNDS[0].letters,
        showHint: false,
        themeHint: WORD_RUSH_ROUNDS[0].themeHint,
        endsAt: null,
        active: false,
        submissions: {}
      },
      vault: {
        sourceMode: 'available',
        missionTitle: initialVault.title,
        story: initialVault.story,
        targetCode: initialVault.code,
        dials: [0, 0, 0, 0],
        unlocked: false,
        endsAt: null,
        cluesByPlayer: {},
        attempts: 0
      },
      reflex: {
        phase: 'idle',
        fakeoutLabel: null,
        goAt: null,
        results: []
      },
      treasure: {
        title: 'Living-Room Treasure Hunt',
        venue: 'home',
        active: false,
        clues: [],
        winnerName: null
      }
    },
    sockets: new Set(),
    arbitrationTimer: null,
    reflexTimers: [],
    wordRushTimer: null,
    memoryTimer: null,
    tambolaTimer: null
  };
}

function getOrCreateRoom(code, themeId = 'studio', locationId = 'us') {
  const normalized = sanitizeText(code, 20).toUpperCase() || generateRoomCode('PLAY');
  if (!rooms.has(normalized)) {
    if (rooms.size >= MAX_ROOMS) {
      const oldestKey = rooms.keys().next().value;
      if (oldestKey) rooms.delete(oldestKey);
    }
    rooms.set(normalized, createRoomWrapper(normalized, themeId, locationId));
  }
  return rooms.get(normalized);
}

function assignVaultClues(roomWrapper) {
  const clues = roomWrapper.vaultCluesList || [];
  const map = {};
  roomWrapper.state.players.forEach((p, idx) => {
    if (clues.length > 0) {
      map[p.id] = clues[idx % clues.length];
    }
  });
  roomWrapper.state.vault.cluesByPlayer = map;
}

function getRoomAgeGroups(roomWrapper) {
  const set = new Set();
  roomWrapper.state.players.forEach((p) => {
    (p.ageGroups || []).forEach((ag) => set.add(ag));
  });
  return set.size > 0 ? [...set] : ['kids', 'teens', 'adults'];
}

function pickGkQuestionForRoom(roomWrapper) {
  const gk = roomWrapper.state.gkMath;
  if (gk.mode === 'math') {
    return generateDeterministicMathQuestion(gk.index + 1);
  }
  const deck =
    roomWrapper.gkDeck.length > 0
      ? roomWrapper.gkDeck
      : getAvailableGkDeck('Location & World Mix', roomWrapper.state.locationId, false);
  if (gk.mode === 'gk' || gk.sourceMode !== 'available') {
    return deck[gk.index % deck.length];
  }
  if (gk.index % 2 === 1) {
    return generateDeterministicMathQuestion(Math.floor(gk.index / 2) + 1);
  }
  return deck[Math.floor(gk.index / 2) % deck.length];
}

function armBuzzerForRound(state) {
  state.buzzer.status = 'armed';
  state.buzzer.armedAt = Date.now();
  state.buzzer.entries = [];
  state.buzzer.activeResponderIndex = 0;
}

function broadcastRoom(roomWrapper, extraEvent = null) {
  const safeState = {
    ...roomWrapper.state,
    vault: {
      ...roomWrapper.state.vault,
      targetCode: roomWrapper.state.vault.unlocked ? roomWrapper.state.vault.targetCode : '****'
    }
  };
  const payload = JSON.stringify({
    type: 'room_state',
    state: safeState,
    event: extraEvent,
    serverTime: Date.now()
  });
  for (const ws of roomWrapper.sockets) {
    if (ws.readyState === 1) {
      ws.send(payload);
    }
  }
}

function generateMemoryPattern(gridSize, count) {
  const total = gridSize * gridSize;
  const pool = [...Array(total).keys()];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, total - 1)).sort((a, b) => a - b);
}

function canBuildWordFromLetters(word, letters) {
  const counts = {};
  for (const ch of letters) {
    const k = ch.toUpperCase();
    counts[k] = (counts[k] || 0) + 1;
  }
  for (const ch of word.toUpperCase()) {
    if (!counts[ch]) return false;
    counts[ch]--;
  }
  return true;
}

async function applyDeckSource(roomWrapper, {
  gameType,
  sourceMode = 'available',
  packOrCategory = '',
  promptText = '',
  puzzleCount = 10,
  apiKey = '',
  aiConfig = null,
  shuffle = true
}) {
  const state = roomWrapper.state;
  const safeCount = Math.max(3, Math.min(30, Math.round(Number(puzzleCount) || 10)));
  const effectiveAiConfig = aiConfig || roomWrapper.aiConfig || null;

  if (gameType === 'icon_puzzle') {
    if (sourceMode === 'available') {
      const packId = packOrCategory || 'regional';
      const deck = getAvailableIconPuzzleDeck(packId, state.locationId, shuffle, safeCount);
      roomWrapper.iconDeck = deck;
      const packMeta = ICON_PUZZLE_PACKS.find((p) => p.id === packId);
      state.iconPuzzle.deckId = packId;
      state.iconPuzzle.sourceMode = 'available';
      state.iconPuzzle.sourceEngine = 'curated';
      state.iconPuzzle.sourceLabel = `${packMeta?.label || 'Location Favorites'} (${deck.length} puzzles)`;
    } else {
      const res = await generateDynamicDeck({
        gameType: 'icon_puzzle',
        mode: sourceMode,
        packOrCategory,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig
      });
      if (Array.isArray(res.items) && res.items.length > 0) {
        roomWrapper.iconDeck = res.items;
        state.iconPuzzle.deckId = packOrCategory || sourceMode;
        state.iconPuzzle.sourceMode = sourceMode;
        state.iconPuzzle.sourceEngine = res.source;
        state.iconPuzzle.sourceLabel = `${res.label} (${res.items.length} puzzles)`;
      }
    }
    state.iconPuzzle.index = 0;
    state.iconPuzzle.revealed = false;
    state.iconPuzzle.showHint = false;
    state.iconPuzzle.solvedBy = null;
    state.iconPuzzle.currentItem = roomWrapper.iconDeck[0] || null;
    state.iconPuzzle.totalItems = roomWrapper.iconDeck.length;
    armBuzzerForRound(state);
    return;
  }

  if (gameType === 'word_scramble') {
    if (sourceMode === 'available') {
      const packId = packOrCategory || 'regional';
      const deck = getAvailableWordScrambleDeck(packId, state.locationId, shuffle, safeCount);
      roomWrapper.scrambleDeck = deck;
      const packMeta = WORD_SCRAMBLE_PACKS.find((p) => p.id === packId);
      state.wordScramble.deckId = packId;
      state.wordScramble.sourceMode = 'available';
      state.wordScramble.sourceEngine = 'curated';
      state.wordScramble.sourceLabel = `${packMeta?.label || 'Location Favorites'} (${deck.length} puzzles)`;
    } else {
      const res = await generateDynamicDeck({
        gameType: 'word_scramble',
        mode: sourceMode,
        packOrCategory,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig
      });
      if (Array.isArray(res.items) && res.items.length > 0) {
        roomWrapper.scrambleDeck = res.items;
        state.wordScramble.deckId = packOrCategory || sourceMode;
        state.wordScramble.sourceMode = sourceMode;
        state.wordScramble.sourceEngine = res.source;
        state.wordScramble.sourceLabel = `${res.label} (${res.items.length} puzzles)`;
      }
    }
    state.wordScramble.index = 0;
    state.wordScramble.revealed = false;
    state.wordScramble.showHint = false;
    state.wordScramble.solvedBy = null;
    state.wordScramble.currentItem = roomWrapper.scrambleDeck[0] || null;
    state.wordScramble.totalItems = roomWrapper.scrambleDeck.length;
    armBuzzerForRound(state);
    return;
  }

  if (gameType === 'gk_math') {
    if (sourceMode === 'available') {
      const cat = packOrCategory || 'Location & World Mix';
      const deck = getAvailableGkDeck(cat, state.locationId, shuffle, safeCount);
      roomWrapper.gkDeck = deck;
      state.gkMath.category = cat;
      state.gkMath.sourceMode = 'available';
      state.gkMath.sourceEngine = 'curated';
      state.gkMath.sourceLabel = `${cat} (${deck.length} verified + Math)`;
    } else {
      const res = await generateDynamicDeck({
        gameType: 'gk_math',
        mode: sourceMode,
        packOrCategory,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig
      });
      if (Array.isArray(res.questions) && res.questions.length > 0) {
        roomWrapper.gkDeck = res.questions;
        state.gkMath.category = packOrCategory || sourceMode;
        state.gkMath.sourceMode = sourceMode;
        state.gkMath.sourceEngine = res.source;
        state.gkMath.sourceLabel = `${res.label} (${res.questions.length} questions)`;
      }
    }
    state.gkMath.index = 0;
    state.gkMath.question = pickGkQuestionForRoom(roomWrapper);
    state.gkMath.showHint = false;
    state.gkMath.revealed = false;
    state.gkMath.answers = {};
    state.gkMath.questionStartedAt = Date.now();
    armBuzzerForRound(state);
    return;
  }

  if (gameType === 'word_rush') {
    if (sourceMode === 'available') {
      const idx = crypto.randomInt(0, WORD_RUSH_ROUNDS.length);
      const r = WORD_RUSH_ROUNDS[idx];
      state.wordRush.letters = r.letters;
      state.wordRush.themeHint = r.themeHint;
      state.wordRush.sourceMode = 'available';
      state.wordRush.sourceLabel = 'Curated Theme Rack';
    } else {
      const r = generateDynamicWordRack(sourceMode === 'custom_prompt' ? promptText : state.themeId);
      state.wordRush.letters = r.letters;
      state.wordRush.themeHint = r.themeHint;
      state.wordRush.sourceMode = sourceMode;
      state.wordRush.sourceLabel =
        sourceMode === 'custom_prompt' && promptText
          ? `Custom Rack: ${promptText}`
          : 'AI Dynamic Vowel-Balanced Rack';
    }
    state.wordRush.showHint = false;
    state.wordRush.submissions = {};
    state.wordRush.active = true;
    state.wordRush.endsAt = Date.now() + 45_000;
    if (roomWrapper.wordRushTimer) clearTimeout(roomWrapper.wordRushTimer);
    roomWrapper.wordRushTimer = setTimeout(() => {
      state.wordRush.active = false;
      broadcastRoom(roomWrapper, { kind: 'word_rush_ended' });
    }, 45_000);
    return;
  }

  if (gameType === 'vault') {
    const mission = generateDynamicVaultMission(
      state.themeId,
      sourceMode === 'custom_prompt' ? promptText : ''
    );
    roomWrapper.vaultCluesList = mission.clues;
    state.vault.sourceMode = sourceMode;
    state.vault.missionTitle = mission.title;
    state.vault.story = mission.story;
    state.vault.targetCode = mission.code;
    state.vault.dials = [0, 0, 0, 0];
    state.vault.unlocked = false;
    state.vault.attempts = 0;
    state.vault.endsAt = Date.now() + 180_000;
    assignVaultClues(roomWrapper);
  }
}

// ============================================================
// REST API Endpoints
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', serverTime: Date.now(), activeRooms: rooms.size });
});

app.get('/api/packs', (req, res) => {
  res.json({
    iconPuzzlePacks: ICON_PUZZLE_PACKS,
    wordScramblePacks: WORD_SCRAMBLE_PACKS,
    gkCategories: GK_CATEGORIES
  });
});

app.post('/api/ai/treasure', rateLimit(20), async (req, res) => {
  const body = req.body || {};
  const promptText = sanitizeText(body.promptText, 240);
  const themeId = ALLOWED_THEMES.has(body.themeId) ? body.themeId : 'studio';
  const locationId = ALLOWED_LOCATIONS.has(body.locationId) ? body.locationId : 'us';
  const ageGroups = Array.isArray(body.ageGroups)
    ? body.ageGroups.filter((a) => ALLOWED_AGE_GROUPS.has(a))
    : ['kids', 'teens', 'adults'];
  const headerKey =
    (typeof req.headers['x-ai-key'] === 'string' && req.headers['x-ai-key'].trim()) ||
    (typeof req.headers['x-gemini-key'] === 'string' && req.headers['x-gemini-key'].trim()) ||
    '';
  const aiConfig = headerKey
    ? {
        provider: typeof req.headers['x-ai-provider'] === 'string' ? req.headers['x-ai-provider'].trim() : 'gemini',
        apiKey: headerKey,
        model: typeof req.headers['x-ai-model'] === 'string' ? req.headers['x-ai-model'].trim() : '',
        baseUrl: typeof req.headers['x-ai-base-url'] === 'string' ? req.headers['x-ai-base-url'].trim() : ''
      }
    : null;

  const result = await generateDynamicDeck({
    gameType: 'treasure',
    mode: promptText ? 'custom_prompt' : 'dynamic_ai',
    promptText,
    themeId,
    locationId,
    ageGroups,
    apiKey: headerKey,
    aiConfig
  });
  res.json(result);
});

app.post('/api/invites', rateLimit(30), (req, res) => {
  const body = req.body || {};
  const title = sanitizeText(body.title, 100) || 'Family & Friends Game Night';
  const hostName = sanitizeText(body.hostName, 60) || 'Host';
  const themeId = ALLOWED_THEMES.has(body.themeId) ? body.themeId : 'studio';
  const validHours = body.validHours === 24 ? 24 : 48;
  const startTimeIso = sanitizeText(body.startTimeIso, 40) || new Date(Date.now() + 3600_000).toISOString();
  const games = Array.isArray(body.games)
    ? body.games.filter((g) => ALLOWED_GAMES.has(g)).slice(0, 12)
    : ['icon_puzzle', 'word_scramble', 'gk_math', 'tambola', 'buzzer'];
  const inviteCode =
    sanitizeText(body.inviteCode, 20).toUpperCase().replace(/[^A-Z0-9-]/g, '') ||
    generateRoomCode('PLAY');

  const expiresAt = new Date(Date.now() + validHours * 3600_000).toISOString();
  const record = {
    inviteCode,
    title,
    hostName,
    themeId,
    startTimeIso,
    validHours,
    expiresAt,
    games,
    rsvps: []
  };
  scheduledInvites.set(inviteCode, record);
  getOrCreateRoom(inviteCode, themeId);
  res.status(201).json(record);
});

app.get('/api/invites/:code', (req, res) => {
  const code = sanitizeText(req.params.code, 20).toUpperCase();
  const invite = scheduledInvites.get(code);
  if (!invite) {
    const live = rooms.get(code);
    if (live) {
      return res.json({
        inviteCode: code,
        title: 'Live Party Room',
        hostName: 'Host',
        themeId: live.state.themeId,
        startTimeIso: new Date().toISOString(),
        validHours: 48,
        expiresAt: new Date(Date.now() + 48 * 3600_000).toISOString(),
        games: ['icon_puzzle', 'word_scramble', 'gk_math', 'tambola', 'buzzer'],
        rsvps: live.state.players.map((p) => ({
          name: p.name,
          isTeam: p.isTeam,
          ageGroups: p.ageGroups,
          avatar: p.avatar
        })),
        isLive: true
      });
    }
    return res.status(404).json({ error: 'Invite link not found or expired.' });
  }
  res.json({ ...invite, isLive: rooms.has(code) });
});

app.post('/api/invites/:code/rsvp', rateLimit(30), (req, res) => {
  const code = sanitizeText(req.params.code, 20).toUpperCase();
  const invite = scheduledInvites.get(code);
  if (!invite) return res.status(404).json({ error: 'Invite not found.' });
  const name = sanitizeText(req.body?.name, 40);
  if (!name) return res.status(400).json({ error: 'Name is required.' });
  const isTeam = Boolean(req.body?.isTeam);
  const ageGroups = Array.isArray(req.body?.ageGroups)
    ? req.body.ageGroups.filter((a) => ALLOWED_AGE_GROUPS.has(a))
    : ['adults'];
  const avatar = sanitizeText(req.body?.avatar, 8) || '🦁';
  if (!invite.rsvps.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
    invite.rsvps.push({ name, isTeam, ageGroups, avatar, rsvpedAt: new Date().toISOString() });
  }
  res.json({ ok: true, rsvps: invite.rsvps });
});

app.get('/api/invites/:code/calendar.ics', (req, res) => {
  const code = sanitizeText(req.params.code, 20).toUpperCase();
  const invite = scheduledInvites.get(code) || {
    inviteCode: code,
    title: 'Wooplio Family Game Night',
    hostName: 'Host',
    startTimeIso: new Date(Date.now() + 3600_000).toISOString()
  };
  const start = new Date(invite.startTimeIso);
  const end = new Date(start.getTime() + 90 * 60_000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const proto = req.headers['x-forwarded-proto'] || req.protocol;
  const joinUrl = `${proto}://${req.get('host')}/play?room=${encodeURIComponent(code)}`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wooplio//GameHub//EN',
    'BEGIN:VEVENT',
    `UID:${code}@wooplio`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${invite.title.replace(/[\r\n]/g, ' ')}`,
    `DESCRIPTION:Join with your phone at ${joinUrl} (Room Code: ${code})`,
    `URL:${joinUrl}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="wooplio-${code}.ics"`);
  res.send(ics);
});

const distDir = path.join(__dirname, 'dist');
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '1y',
    immutable: true
  })
);
app.use(
  '/images',
  express.static(path.join(distDir, 'images'), {
    maxAge: '1d'
  })
);
app.use(express.static(distDir, { maxAge: 0 }));

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'index.html'));
});

// ============================================================
// WebSocket Realtime Engine (/ws)
// ============================================================
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });

wss.on('connection', (ws) => {
  let currentRoom = null;
  let clientRole = 'guest';
  let isHostRemote = false;
  let playerId = null;
  let msgCount = 0;
  let windowStart = Date.now();

  function sanitizeAiConfig(rawCfg) {
    if (!rawCfg || typeof rawCfg !== 'object') return null;
    const apiKey = typeof rawCfg.apiKey === 'string' ? rawCfg.apiKey.trim().slice(0, 200) : '';
    if (!apiKey) return null;
    const allowedProviders = new Set(['gemini', 'openai', 'anthropic', 'groq', 'openrouter', 'openai_compatible']);
    const provider = allowedProviders.has(rawCfg.provider) ? rawCfg.provider : 'gemini';
    const model = typeof rawCfg.model === 'string' ? rawCfg.model.trim().slice(0, 80) : '';
    const baseUrl = typeof rawCfg.baseUrl === 'string' ? rawCfg.baseUrl.trim().slice(0, 200) : '';
    return { provider, apiKey, model, baseUrl };
  }

  ws.on('message', async (raw) => {
    const now = Date.now();
    if (now - windowStart > 5000) {
      msgCount = 0;
      windowStart = now;
    }
    msgCount++;
    if (msgCount > 80) return;

    let msg;
    try {
      msg = JSON.parse(raw.toString('utf8'));
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    if (msg.type === 'clock_ping') {
      ws.send(JSON.stringify({ type: 'clock_pong', t0: Number(msg.t0) || 0, serverTime: Date.now() }));
      return;
    }

    if (msg.type === 'host_attach') {
      const code = sanitizeText(msg.code, 20).toUpperCase() || generateRoomCode('PLAY');
      const themeId = ALLOWED_THEMES.has(msg.themeId) ? msg.themeId : 'studio';
      const locationId = ALLOWED_LOCATIONS.has(msg.locationId) ? msg.locationId : 'us';
      const wrapper = getOrCreateRoom(code, themeId, locationId);
      if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
      currentRoom = wrapper;
      clientRole = 'host';
      wrapper.sockets.add(ws);
      ws.send(JSON.stringify({ type: 'attached', role: 'host', code: wrapper.state.code }));
      broadcastRoom(wrapper);
      return;
    }

    // Mobile Host Remote claims an active TV room (Dual-Role or Referee-Only) + optional volatile RAM AI config
    if (msg.type === 'host_claim_room') {
      const code = sanitizeText(msg.code, 20).toUpperCase();
      if (!code) {
        ws.send(JSON.stringify({ type: 'error', message: 'Enter the TV room code to claim Host Remote.' }));
        return;
      }
      const wrapper = getOrCreateRoom(code, 'studio', 'us');
      if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
      currentRoom = wrapper;
      isHostRemote = true;
      wrapper.sockets.add(ws);

      const hostName = sanitizeText(msg.hostName, 40) || 'Mobile Host';
      const refereeOnly = Boolean(msg.refereeOnly);
      if (msg.aiConfig !== undefined) {
        wrapper.aiConfig = sanitizeAiConfig(msg.aiConfig);
      }

      wrapper.state.hostRemote = {
        active: true,
        hostName,
        refereeOnly,
        aiProvider: wrapper.aiConfig ? wrapper.aiConfig.provider : null
      };

      ws.send(JSON.stringify({ type: 'host_claimed', code: wrapper.state.code, aiProvider: wrapper.state.hostRemote.aiProvider }));
      broadcastRoom(wrapper, { kind: 'host_paired', hostName, aiProvider: wrapper.state.hostRemote.aiProvider });
      return;
    }

    if (msg.type === 'host_set_ai_config' && currentRoom && (clientRole === 'host' || isHostRemote)) {
      currentRoom.aiConfig = sanitizeAiConfig(msg.aiConfig);
      currentRoom.state.hostRemote = {
        ...currentRoom.state.hostRemote,
        aiProvider: currentRoom.aiConfig ? currentRoom.aiConfig.provider : null
      };
      broadcastRoom(currentRoom, { kind: 'ai_config_updated', aiProvider: currentRoom.state.hostRemote.aiProvider });
      return;
    }

    if (msg.type === 'host_release_remote' && currentRoom && isHostRemote) {
      isHostRemote = false;
      currentRoom.aiConfig = null;
      currentRoom.state.hostRemote = {
        active: false,
        hostName: '',
        refereeOnly: false,
        aiProvider: null
      };
      broadcastRoom(currentRoom, { kind: 'host_released' });
      return;
    }

    if (msg.type === 'player_join') {
      const code = sanitizeText(msg.code, 20).toUpperCase();
      if (!code) {
        ws.send(JSON.stringify({ type: 'error', message: 'Please enter a valid room code.' }));
        return;
      }
      const wrapper = getOrCreateRoom(code, 'studio', 'us');
      const name = sanitizeText(msg.name, 40) || `Player ${wrapper.state.players.length + 1}`;
      const requestedId = sanitizeText(msg.playerId, 40);

      let existing = requestedId ? wrapper.state.players.find((p) => p.id === requestedId) : null;
      if (!existing) {
        existing = wrapper.state.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
      }

      // Enforce room lock once a game has started (allow existing players to reconnect seamlessly)
      if (!existing && wrapper.state.roomLocked) {
        ws.send(
          JSON.stringify({
            type: 'error',
            code: 'ROOM_LOCKED',
            message: 'This game has already started! New players cannot join until the host returns to the lobby.'
          })
        );
        return;
      }

      if (!existing && wrapper.state.players.length >= MAX_PLAYERS_PER_ROOM) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full (100 players max).' }));
        return;
      }

      const isTeam = Boolean(msg.isTeam);
      const members = Array.isArray(msg.members)
        ? msg.members.map((m) => sanitizeText(m, 30)).filter(Boolean).slice(0, 10)
        : [];
      const ageGroups = Array.isArray(msg.ageGroups)
        ? msg.ageGroups.filter((a) => ALLOWED_AGE_GROUPS.has(a))
        : ['adults'];
      const safeAgeGroups = ageGroups.length ? ageGroups : ['adults'];
      const avatar = sanitizeText(msg.avatar, 8) || '🦁';
      const buzzerSound = ALLOWED_SOUNDS.has(msg.buzzerSound) ? msg.buzzerSound : 'ding';
      const rttMs = Math.max(0, Math.min(2000, Math.round(Number(msg.rttMs) || 35)));

      if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
      currentRoom = wrapper;
      clientRole = 'player';
      wrapper.sockets.add(ws);

      if (existing) {
        existing.connected = true;
        existing.name = name;
        existing.isTeam = isTeam;
        existing.members = members;
        existing.ageGroups = safeAgeGroups;
        existing.avatar = avatar;
        existing.buzzerSound = buzzerSound;
        existing.rttMs = rttMs;
        const desiredTickets = wrapper.state.tambola.ticketsPerPlayer || 1;
        if (!Array.isArray(existing.tambolaTickets) || existing.tambolaTickets.length !== desiredTickets) {
          existing.tambolaTickets = generateTambolaTickets(desiredTickets);
          existing.tambolaTicket = existing.tambolaTickets[0];
        } else if (!existing.tambolaTicket) {
          existing.tambolaTicket = existing.tambolaTickets[0];
        }
        playerId = existing.id;
      } else {
        playerId = `p_${crypto.randomBytes(5).toString('hex')}`;
        const color = PLAYER_COLORS[wrapper.state.players.length % PLAYER_COLORS.length];
        const tickets = generateTambolaTickets(wrapper.state.tambola.ticketsPerPlayer || 1);
        wrapper.state.players.push({
          id: playerId,
          name,
          isTeam,
          members,
          ageGroups: safeAgeGroups,
          avatar,
          color,
          buzzerSound,
          score: 0,
          connected: true,
          rttMs,
          fastestBuzzMs: null,
          tambolaTicket: tickets[0],
          tambolaTickets: tickets,
          tambolaMarked: [],
          treasureStep: 0
        });
      }

      assignVaultClues(wrapper);
      ws.send(JSON.stringify({ type: 'attached', role: 'player', code: wrapper.state.code, playerId }));
      broadcastRoom(wrapper, { kind: 'player_joined', playerName: name });
      return;
    }

    if (!currentRoom) return;
    const state = currentRoom.state;

    if (msg.type === 'update_rtt' && playerId) {
      const p = state.players.find((x) => x.id === playerId);
      if (p) p.rttMs = Math.max(0, Math.min(2000, Math.round(Number(msg.rttMs) || p.rttMs)));
      return;
    }

    // ============================================================
    // Host Actions (TV Host OR Paired Mobile Host Remote)
    // ============================================================
    if (clientRole === 'host' || isHostRemote) {
      if (msg.type === 'set_theme' && ALLOWED_THEMES.has(msg.themeId)) {
        state.themeId = msg.themeId;
        broadcastRoom(currentRoom, { kind: 'theme_changed', themeId: msg.themeId });
        return;
      }

      if (msg.type === 'set_location' && ALLOWED_LOCATIONS.has(msg.locationId)) {
        state.locationId = msg.locationId;
        // Refresh regional decks cleanly when host switches location in Lobby
        if (state.iconPuzzle.sourceMode === 'available' && state.iconPuzzle.deckId === 'regional') {
          await applyDeckSource(currentRoom, {
            gameType: 'icon_puzzle',
            sourceMode: 'available',
            packOrCategory: 'regional',
            puzzleCount: state.iconPuzzle.totalItems || 10,
            shuffle: true
          });
        }
        if (state.wordScramble.sourceMode === 'available' && state.wordScramble.deckId === 'regional') {
          await applyDeckSource(currentRoom, {
            gameType: 'word_scramble',
            sourceMode: 'available',
            packOrCategory: 'regional',
            puzzleCount: state.wordScramble.totalItems || 10,
            shuffle: true
          });
        }
        if (state.gkMath.sourceMode === 'available') {
          await applyDeckSource(currentRoom, {
            gameType: 'gk_math',
            sourceMode: 'available',
            packOrCategory: state.gkMath.category || 'Location & World Mix',
            puzzleCount: 10,
            shuffle: true
          });
        }
        broadcastRoom(currentRoom, { kind: 'location_changed', locationId: msg.locationId });
        return;
      }

      if (msg.type === 'toggle_room_lock') {
        state.roomLocked = !state.roomLocked;
        broadcastRoom(currentRoom, { kind: 'room_lock_changed', locked: state.roomLocked });
        return;
      }

      // Atomic Start Game from Game Selection Screen (configures count, category, AI/custom mode & locks room!)
      if (msg.type === 'start_game' && ALLOWED_GAMES.has(msg.gameId)) {
        clearRoomTimers(currentRoom);
        const gameId = msg.gameId;
        state.activeGame = gameId;
        state.roomLocked = gameId !== 'lobby';
        const reqAiConfig = sanitizeAiConfig(msg.aiConfig) || currentRoom.aiConfig || null;

        if (['icon_puzzle', 'word_scramble', 'gk_math', 'word_rush', 'vault'].includes(gameId)) {
          await applyDeckSource(currentRoom, {
            gameType: gameId,
            sourceMode: ['available', 'dynamic_ai', 'custom_prompt'].includes(msg.sourceMode)
              ? msg.sourceMode
              : 'available',
            packOrCategory: sanitizeText(msg.packOrCategory, 40),
            promptText: sanitizeText(msg.promptText, 240),
            puzzleCount: Number(msg.puzzleCount) || 10,
            apiKey: typeof msg.apiKey === 'string' ? msg.apiKey.trim().slice(0, 120) : '',
            aiConfig: reqAiConfig,
            shuffle: msg.shuffle !== false
          });
        } else if (gameId === 'buzzer') {
          state.buzzer.status = 'locked';
          state.buzzer.entries = [];
          state.buzzer.activeResponderIndex = 0;
        } else if (gameId === 'reflex') {
          state.reflex.phase = 'idle';
          state.reflex.results = [];
          state.reflex.fakeoutLabel = null;
        } else if (gameId === 'memory') {
          state.memory.phase = 'memorize';
          state.memory.submissions = {};
        } else if (gameId === 'tambola') {
          const count = Math.max(1, Math.min(3, Number(msg.ticketsPerPlayer) || state.tambola.ticketsPerPlayer || 1));
          state.tambola.ticketsPerPlayer = count;
          state.tambola.calledNumbers = [];
          state.tambola.currentNumber = null;
          state.tambola.lastBanner = null;
          state.tambola.claims = {
            early5: null,
            corners: null,
            topLine: null,
            middleLine: null,
            bottomLine: null,
            fullHouse: null
          };
          state.players.forEach((p) => {
            const tickets = generateTambolaTickets(count);
            p.tambolaTickets = tickets;
            p.tambolaTicket = tickets[0];
            p.tambolaMarked = [];
          });
        }

        broadcastRoom(currentRoom, { kind: 'game_started', gameId });
        return;
      }

      if (msg.type === 'select_game' && ALLOWED_GAMES.has(msg.gameId)) {
        clearRoomTimers(currentRoom);
        state.activeGame = msg.gameId;
        state.roomLocked = msg.gameId !== 'lobby';

        if (msg.gameId === 'buzzer') {
          state.buzzer.status = 'locked';
          state.buzzer.entries = [];
          state.buzzer.activeResponderIndex = 0;
        } else if (msg.gameId === 'icon_puzzle') {
          state.iconPuzzle.revealed = false;
          state.iconPuzzle.showHint = false;
          state.iconPuzzle.solvedBy = null;
          state.iconPuzzle.currentItem =
            currentRoom.iconDeck[state.iconPuzzle.index % Math.max(1, currentRoom.iconDeck.length)] || null;
          armBuzzerForRound(state);
        } else if (msg.gameId === 'word_scramble') {
          state.wordScramble.revealed = false;
          state.wordScramble.showHint = false;
          state.wordScramble.solvedBy = null;
          state.wordScramble.currentItem =
            currentRoom.scrambleDeck[state.wordScramble.index % Math.max(1, currentRoom.scrambleDeck.length)] || null;
          armBuzzerForRound(state);
        } else if (msg.gameId === 'gk_math') {
          state.gkMath.question = pickGkQuestionForRoom(currentRoom);
          state.gkMath.showHint = false;
          state.gkMath.revealed = false;
          state.gkMath.answers = {};
          state.gkMath.questionStartedAt = Date.now();
          armBuzzerForRound(state);
        } else if (msg.gameId === 'vault') {
          assignVaultClues(currentRoom);
          state.vault.dials = [0, 0, 0, 0];
          state.vault.unlocked = false;
          state.vault.attempts = 0;
          state.vault.endsAt = Date.now() + 180_000;
        } else if (msg.gameId === 'reflex') {
          state.reflex.phase = 'idle';
          state.reflex.results = [];
          state.reflex.fakeoutLabel = null;
        }
        broadcastRoom(currentRoom, { kind: 'game_changed', gameId: msg.gameId });
        return;
      }

      if (msg.type === 'load_content_source') {
        const gameType = String(msg.gameType || '');
        const sourceMode = ['available', 'dynamic_ai', 'custom_prompt'].includes(msg.sourceMode)
          ? msg.sourceMode
          : 'available';
        await applyDeckSource(currentRoom, {
          gameType,
          sourceMode,
          packOrCategory: sanitizeText(msg.packOrCategory, 40),
          promptText: sanitizeText(msg.promptText, 240),
          puzzleCount: Number(msg.puzzleCount) || 10,
          apiKey: typeof msg.apiKey === 'string' ? msg.apiKey.trim().slice(0, 120) : '',
          shuffle: Boolean(msg.shuffle)
        });
        broadcastRoom(currentRoom, { kind: 'deck_loaded', gameType });
        return;
      }

      if (msg.type === 'award_points') {
        const target = state.players.find((p) => p.id === msg.playerId);
        const delta = Math.max(-500, Math.min(500, Math.round(Number(msg.delta) || 0)));
        if (target) {
          target.score = Math.max(0, target.score + delta);
          broadcastRoom(currentRoom, { kind: 'points_awarded', playerName: target.name, delta });
        }
        return;
      }

      if (msg.type === 'buzzer_arm') {
        if (currentRoom.arbitrationTimer) clearTimeout(currentRoom.arbitrationTimer);
        armBuzzerForRound(state);
        if (typeof msg.questionLabel === 'string') {
          state.buzzer.questionLabel = sanitizeText(msg.questionLabel, 120) || 'Buzz in first!';
        }
        broadcastRoom(currentRoom, { kind: 'buzzer_armed' });
        return;
      }

      if (msg.type === 'buzzer_lock') {
        if (currentRoom.arbitrationTimer) clearTimeout(currentRoom.arbitrationTimer);
        state.buzzer.status = 'locked';
        state.buzzer.entries = [];
        state.buzzer.activeResponderIndex = 0;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'buzzer_pass_next') {
        if (state.buzzer.activeResponderIndex + 1 < state.buzzer.entries.length) {
          state.buzzer.activeResponderIndex += 1;
          broadcastRoom(currentRoom, { kind: 'buzzer_passed' });
        }
        return;
      }

      // ---- ICON PUZZLES NAVIGATION & ON-DEMAND HINT ----
      if (msg.type === 'icon_next' || msg.type === 'icon_prev') {
        const dir = msg.type === 'icon_next' ? 1 : -1;
        const len = Math.max(1, currentRoom.iconDeck.length);
        state.iconPuzzle.index = (state.iconPuzzle.index + dir + len) % len;
        state.iconPuzzle.currentItem = currentRoom.iconDeck[state.iconPuzzle.index] || null;
        state.iconPuzzle.revealed = false;
        state.iconPuzzle.showHint = false;
        state.iconPuzzle.solvedBy = null;
        armBuzzerForRound(state);
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'icon_reveal') {
        state.iconPuzzle.revealed = !state.iconPuzzle.revealed;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'icon_toggle_hint') {
        state.iconPuzzle.showHint = !state.iconPuzzle.showHint;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- WORD SCRAMBLE NAVIGATION & ON-DEMAND HINT ----
      if (msg.type === 'scramble_next' || msg.type === 'scramble_prev') {
        const dir = msg.type === 'scramble_next' ? 1 : -1;
        const len = Math.max(1, currentRoom.scrambleDeck.length);
        state.wordScramble.index = (state.wordScramble.index + dir + len) % len;
        state.wordScramble.currentItem = currentRoom.scrambleDeck[state.wordScramble.index] || null;
        state.wordScramble.revealed = false;
        state.wordScramble.showHint = false;
        state.wordScramble.solvedBy = null;
        armBuzzerForRound(state);
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'scramble_reveal') {
        state.wordScramble.revealed = !state.wordScramble.revealed;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'scramble_toggle_hint') {
        state.wordScramble.showHint = !state.wordScramble.showHint;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- 90-BALL BINGO / TAMBOLA ----
      if (msg.type === 'tambola_draw') {
        const calledSet = new Set(state.tambola.calledNumbers);
        const remaining = [];
        for (let i = 1; i <= 90; i++) if (!calledSet.has(i)) remaining.push(i);
        if (remaining.length > 0) {
          const picked = remaining[crypto.randomInt(0, remaining.length)];
          state.tambola.calledNumbers.push(picked);
          state.tambola.currentNumber = picked;
          state.tambola.lastBanner = null;
          broadcastRoom(currentRoom, { kind: 'tambola_number', number: picked });
        }
        return;
      }

      if (msg.type === 'tambola_reset') {
        state.tambola.calledNumbers = [];
        state.tambola.currentNumber = null;
        state.tambola.lastBanner = null;
        state.tambola.claims = {
          early5: null,
          corners: null,
          topLine: null,
          middleLine: null,
          bottomLine: null,
          fullHouse: null
        };
        const ticketCount = Math.max(
          1,
          Math.min(3, Number(msg.ticketsPerPlayer) || state.tambola.ticketsPerPlayer || 1)
        );
        state.tambola.ticketsPerPlayer = ticketCount;
        state.players.forEach((p) => {
          const tickets = generateTambolaTickets(ticketCount);
          p.tambolaTickets = tickets;
          p.tambolaTicket = tickets[0];
          p.tambolaMarked = [];
        });
        broadcastRoom(currentRoom, { kind: 'tambola_reset' });
        return;
      }

      // ---- GK & MATH ----
      if (msg.type === 'gk_mode') {
        const mode = ['mixed', 'gk', 'math'].includes(msg.mode) ? msg.mode : 'mixed';
        state.gkMath.mode = mode;
        state.gkMath.index = 0;
        state.gkMath.question = pickGkQuestionForRoom(currentRoom);
        state.gkMath.showHint = false;
        state.gkMath.revealed = false;
        state.gkMath.answers = {};
        state.gkMath.questionStartedAt = Date.now();
        armBuzzerForRound(state);
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'gk_next' || msg.type === 'gk_prev') {
        const dir = msg.type === 'gk_next' ? 1 : -1;
        state.gkMath.index = Math.max(0, state.gkMath.index + dir);
        state.gkMath.question = pickGkQuestionForRoom(currentRoom);
        state.gkMath.showHint = false;
        state.gkMath.revealed = false;
        state.gkMath.answers = {};
        state.gkMath.questionStartedAt = Date.now();
        armBuzzerForRound(state);
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'gk_toggle_hint') {
        state.gkMath.showHint = !state.gkMath.showHint;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'gk_reveal') {
        state.gkMath.revealed = true;
        state.buzzer.status = 'locked';
        broadcastRoom(currentRoom, { kind: 'gk_revealed' });
        return;
      }

      // ---- MEMORY CLASH ----
      if (msg.type === 'memory_start') {
        if (currentRoom.memoryTimer) clearTimeout(currentRoom.memoryTimer);
        const gridSize = [3, 4, 5].includes(msg.gridSize) ? msg.gridSize : 3;
        const tiles = gridSize === 5 ? 8 : gridSize === 4 ? 6 : 4;
        state.memory.round += 1;
        state.memory.gridSize = gridSize;
        state.memory.pattern = generateMemoryPattern(gridSize, tiles);
        state.memory.phase = 'memorize';
        state.memory.submissions = {};
        state.memory.startedAt = null;
        broadcastRoom(currentRoom, { kind: 'memory_memorize' });
        currentRoom.memoryTimer = setTimeout(() => {
          state.memory.phase = 'recall';
          state.memory.startedAt = Date.now();
          broadcastRoom(currentRoom, { kind: 'memory_recall' });
        }, 3200);
        return;
      }

      if (msg.type === 'memory_reveal') {
        state.memory.phase = 'reveal';
        broadcastRoom(currentRoom);
        return;
      }

      // ---- WORD RUSH ----
      if (msg.type === 'word_rush_start') {
        if (currentRoom.wordRushTimer) clearTimeout(currentRoom.wordRushTimer);
        const roundIdx = Math.max(0, Number(msg.roundIndex) || 0) % WORD_RUSH_ROUNDS.length;
        const round = WORD_RUSH_ROUNDS[roundIdx];
        state.wordRush.letters = round.letters;
        state.wordRush.themeHint = round.themeHint;
        state.wordRush.showHint = false;
        state.wordRush.active = true;
        state.wordRush.submissions = {};
        state.wordRush.endsAt = Date.now() + 45_000;
        broadcastRoom(currentRoom, { kind: 'word_rush_started' });
        currentRoom.wordRushTimer = setTimeout(() => {
          state.wordRush.active = false;
          broadcastRoom(currentRoom, { kind: 'word_rush_ended' });
        }, 45_000);
        return;
      }

      if (msg.type === 'word_rush_toggle_hint') {
        state.wordRush.showHint = !state.wordRush.showHint;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- VAULT BREAKERS ----
      if (msg.type === 'vault_reset') {
        const mission = generateDynamicVaultMission(state.themeId);
        currentRoom.vaultCluesList = mission.clues;
        state.vault.missionTitle = mission.title;
        state.vault.story = mission.story;
        state.vault.targetCode = mission.code;
        assignVaultClues(currentRoom);
        state.vault.dials = [0, 0, 0, 0];
        state.vault.unlocked = false;
        state.vault.attempts = 0;
        state.vault.endsAt = Date.now() + 180_000;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- REFLEX DUEL ----
      if (msg.type === 'reflex_start') {
        currentRoom.reflexTimers.forEach((t) => clearTimeout(t));
        currentRoom.reflexTimers = [];
        state.reflex.phase = 'waiting';
        state.reflex.fakeoutLabel = null;
        state.reflex.goAt = null;
        state.reflex.results = [];
        broadcastRoom(currentRoom, { kind: 'reflex_waiting' });

        const doFakeout = crypto.randomInt(0, 2) === 1;
        const fakeDelay = 1400 + crypto.randomInt(0, 1400);
        const goDelay = doFakeout ? fakeDelay + 1200 + crypto.randomInt(0, 1500) : 1800 + crypto.randomInt(0, 2200);

        if (doFakeout) {
          currentRoom.reflexTimers.push(
            setTimeout(() => {
              if (state.reflex.phase === 'waiting') {
                state.reflex.phase = 'fakeout';
                state.reflex.fakeoutLabel = 'WAIT... BLUE! DON’T TAP!';
                broadcastRoom(currentRoom);
              }
            }, fakeDelay)
          );
        }

        currentRoom.reflexTimers.push(
          setTimeout(() => {
            state.reflex.phase = 'go';
            state.reflex.fakeoutLabel = null;
            state.reflex.goAt = Date.now();
            broadcastRoom(currentRoom, { kind: 'reflex_go' });
          }, goDelay)
        );
        return;
      }

      // ---- TREASURE HUNT ----
      if (msg.type === 'treasure_launch' && Array.isArray(msg.clues)) {
        state.activeGame = 'treasure';
        state.roomLocked = true;
        state.treasure.title = sanitizeText(msg.title, 100) || 'Treasure Hunt';
        state.treasure.venue = sanitizeText(msg.venue, 40) || 'home';
        state.treasure.clues = msg.clues.slice(0, 10).map((c, idx) => ({
          step: idx + 1,
          hidingSpot: sanitizeText(c.hidingSpot, 120),
          hint: sanitizeText(c.hint, 240),
          kidsHint: sanitizeText(c.kidsHint, 180),
          hintStyle: ['Rhyme', 'Emoji', 'Rebus'].includes(c.hintStyle) ? c.hintStyle : 'Rhyme',
          unlockCode: sanitizeText(c.unlockCode, 10).toUpperCase() || String(100 + idx * 111)
        }));
        state.treasure.active = true;
        state.treasure.winnerName = null;
        state.players.forEach((p) => {
          p.treasureStep = 0;
        });
        broadcastRoom(currentRoom, { kind: 'treasure_started' });
        return;
      }
    }

    // ============================================================
    // Player Actions
    // ============================================================
    if (!playerId) return;
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;

    if (msg.type === 'buzz_press') {
      if (state.buzzer.status === 'locked') {
        if (state.buzzer.earlyLockoutEnabled) {
          ws.send(JSON.stringify({ type: 'early_buzz_penalty', lockoutMs: 1500 }));
        }
        return;
      }
      if (state.buzzer.status !== 'armed' && state.buzzer.status !== 'arbitrating') return;
      if (state.buzzer.entries.some((e) => e.playerId === player.id)) return;

      const serverRecvTs = Date.now();
      const rawClientCorrected = Number(msg.correctedTs) || serverRecvTs;
      const maxAllowance = Math.min(600, Math.max(80, player.rttMs * 1.5 + 40));
      const clampedTs = Math.max(
        serverRecvTs - maxAllowance,
        Math.min(serverRecvTs, rawClientCorrected)
      );

      state.buzzer.entries.push({
        playerId: player.id,
        playerName: player.name,
        color: player.color,
        avatar: player.avatar,
        buzzerSound: player.buzzerSound,
        correctedTs: clampedTs,
        deltaMs: 0,
        rttMs: player.rttMs
      });

      if (state.buzzer.status === 'armed') {
        state.buzzer.status = 'arbitrating';
        broadcastRoom(currentRoom);
        currentRoom.arbitrationTimer = setTimeout(() => {
          state.buzzer.entries.sort((a, b) => a.correctedTs - b.correctedTs);
          const firstTs = state.buzzer.entries[0]?.correctedTs || Date.now();
          state.buzzer.entries.forEach((e) => {
            e.deltaMs = Math.max(0, Math.round(e.correctedTs - firstTs));
          });
          state.buzzer.status = 'resolved';
          state.buzzer.activeResponderIndex = 0;
          const winner = state.buzzer.entries[0];
          if (winner && state.buzzer.armedAt) {
            const reaction = Math.max(50, Math.round(winner.correctedTs - state.buzzer.armedAt));
            const wp = state.players.find((x) => x.id === winner.playerId);
            if (wp && (wp.fastestBuzzMs === null || reaction < wp.fastestBuzzMs)) {
              wp.fastestBuzzMs = reaction;
            }
          }
          broadcastRoom(currentRoom, {
            kind: 'buzzer_resolved',
            winnerId: winner?.playerId,
            winnerName: winner?.playerName,
            buzzerSound: winner?.buzzerSound
          });
        }, ARBITRATION_WINDOW_MS);
      }
      return;
    }

    if (
      (msg.type === 'icon_guess' && state.activeGame === 'icon_puzzle') ||
      (msg.type === 'scramble_guess' && state.activeGame === 'word_scramble')
    ) {
      const guess = sanitizeText(msg.guess, 80).toLowerCase();
      const deckState = state.activeGame === 'icon_puzzle' ? state.iconPuzzle : state.wordScramble;
      const item = deckState.currentItem;
      if (!item || deckState.solvedBy) return;
      const normalizedAccepted = (item.acceptedAnswers || []).map((a) => a.toLowerCase());
      if (normalizedAccepted.includes(guess) || guess === item.answer.toLowerCase()) {
        deckState.solvedBy = player.name;
        deckState.revealed = true;
        player.score += 100;
        broadcastRoom(currentRoom, { kind: 'puzzle_solved', playerName: player.name, answer: item.answer });
      } else {
        ws.send(JSON.stringify({ type: 'guess_feedback', correct: false, guess }));
      }
      return;
    }

    if (msg.type === 'tambola_mark' && state.activeGame === 'tambola') {
      const num = Math.round(Number(msg.number));
      if (num >= 1 && num <= 90) {
        const list = Array.isArray(player.tambolaMarked) ? [...player.tambolaMarked] : [];
        const idx = list.indexOf(num);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(num);
        player.tambolaMarked = list;
        broadcastRoom(currentRoom);
      }
      return;
    }

    if (msg.type === 'tambola_claim' && state.activeGame === 'tambola') {
      const claimType = msg.claimType;
      if (!['early5', 'corners', 'topLine', 'middleLine', 'bottomLine', 'fullHouse'].includes(claimType)) return;
      if (state.tambola.claims[claimType]) {
        ws.send(JSON.stringify({ type: 'claim_result', valid: false, message: 'Already claimed!' }));
        return;
      }
      const calledSet = new Set(state.tambola.calledNumbers);
      const tickets =
        Array.isArray(player.tambolaTickets) && player.tambolaTickets.length > 0
          ? player.tambolaTickets
          : player.tambolaTicket
            ? [player.tambolaTicket]
            : [];
      const valid = tickets.some((t) => verifyTambolaClaim(t, calledSet, claimType));
      if (valid) {
        state.tambola.claims[claimType] = player.name;
        const pts = claimType === 'fullHouse' ? 300 : 120;
        player.score += pts;
        const labels = {
          early5: 'Early Five',
          corners: 'Four Corners',
          topLine: 'Top Line',
          middleLine: 'Middle Line',
          bottomLine: 'Bottom Line',
          fullHouse: 'FULL HOUSE!'
        };
        state.tambola.lastBanner = `🎉 ${player.name} won ${labels[claimType]} (+${pts} pts)!`;
        broadcastRoom(currentRoom, { kind: 'tambola_claim_won', playerName: player.name, claimType });
      } else {
        ws.send(
          JSON.stringify({
            type: 'claim_result',
            valid: false,
            message: 'Bogey check: Not all required numbers have been called yet!'
          })
        );
      }
      return;
    }

    if (msg.type === 'gk_answer' && state.activeGame === 'gk_math') {
      const q = state.gkMath.question;
      if (!q || state.gkMath.revealed || state.gkMath.answers[player.id]) return;
      const optionIndex = Number(msg.optionIndex);
      const usesKids = Boolean(msg.usesKidsVariant) && Boolean(q.kidsVariant);
      const correctIdx = usesKids ? q.kidsVariant.correctIndex : q.correctIndex;
      const correct = optionIndex === correctIdx;
      const timeMs = Math.max(100, Date.now() - (state.gkMath.questionStartedAt || Date.now()));
      state.gkMath.answers[player.id] = { optionIndex, correct, timeMs };
      if (correct) {
        const speedBonus = Math.max(10, Math.round((15000 - Math.min(15000, timeMs)) / 150));
        player.score += 100 + speedBonus;
      }
      broadcastRoom(currentRoom);
      return;
    }

    if (msg.type === 'memory_submit' && state.activeGame === 'memory' && state.memory.phase === 'recall') {
      if (state.memory.submissions[player.id]) return;
      const picked = Array.isArray(msg.cells) ? [...new Set(msg.cells.map(Number))].sort((a, b) => a - b) : [];
      const target = state.memory.pattern;
      const matched = picked.filter((c) => target.includes(c)).length;
      const correct = picked.length === target.length && matched === target.length;
      const timeMs = Math.max(150, Date.now() - (state.memory.startedAt || Date.now()));
      state.memory.submissions[player.id] = { correct, timeMs, matched };
      if (correct) {
        player.score += 120 + Math.max(10, Math.round((10000 - Math.min(10000, timeMs)) / 100));
      } else if (matched > 0) {
        player.score += matched * 15;
      }
      broadcastRoom(currentRoom);
      return;
    }

    if (msg.type === 'word_rush_submit' && state.activeGame === 'word_rush' && state.wordRush.active) {
      const word = sanitizeText(msg.word, 16).toUpperCase().replace(/[^A-Z]/g, '');
      if (word.length < 3 || !canBuildWordFromLetters(word, state.wordRush.letters)) {
        ws.send(JSON.stringify({ type: 'word_feedback', valid: false, word }));
        return;
      }
      const list = state.wordRush.submissions[player.id] || [];
      if (list.includes(word)) {
        ws.send(JSON.stringify({ type: 'word_feedback', valid: false, word, duplicate: true }));
        return;
      }
      list.push(word);
      state.wordRush.submissions[player.id] = list;
      player.score += word.length * 15;
      ws.send(JSON.stringify({ type: 'word_feedback', valid: true, word }));
      broadcastRoom(currentRoom);
      return;
    }

    if (msg.type === 'vault_dial' && state.activeGame === 'vault' && !state.vault.unlocked) {
      const dialIndex = Number(msg.dialIndex);
      const digit = Number(msg.digit);
      if (dialIndex >= 0 && dialIndex < 4 && digit >= 0 && digit <= 9) {
        state.vault.dials[dialIndex] = digit;
        state.vault.attempts += 1;
        if (state.vault.dials.join('') === state.vault.targetCode) {
          state.vault.unlocked = true;
          state.players.forEach((p) => {
            p.score += 200;
          });
          broadcastRoom(currentRoom, { kind: 'vault_unlocked' });
        } else {
          broadcastRoom(currentRoom);
        }
      }
      return;
    }

    if (msg.type === 'reflex_tap' && state.activeGame === 'reflex') {
      if (state.reflex.results.some((r) => r.playerId === player.id)) return;
      if (state.reflex.phase === 'waiting' || state.reflex.phase === 'fakeout') {
        state.reflex.results.push({
          playerId: player.id,
          playerName: player.name,
          color: player.color,
          reactionMs: 9999,
          falseStart: true
        });
        broadcastRoom(currentRoom);
        return;
      }
      if (state.reflex.phase === 'go' && state.reflex.goAt) {
        const clientCorrected = Number(msg.correctedTs) || Date.now();
        const clamped = Math.max(state.reflex.goAt + 60, Math.min(Date.now(), clientCorrected));
        const reactionMs = Math.max(60, Math.round(clamped - state.reflex.goAt));
        state.reflex.results.push({
          playerId: player.id,
          playerName: player.name,
          color: player.color,
          reactionMs,
          falseStart: false
        });
        state.reflex.results.sort((a, b) => a.reactionMs - b.reactionMs);
        if (player.fastestBuzzMs === null || reactionMs < player.fastestBuzzMs) {
          player.fastestBuzzMs = reactionMs;
        }
        const rank = state.reflex.results.filter((r) => !r.falseStart).findIndex((r) => r.playerId === player.id);
        if (rank === 0) player.score += 150;
        else if (rank === 1) player.score += 100;
        else player.score += 50;
        broadcastRoom(currentRoom, { kind: 'reflex_tapped', playerName: player.name, reactionMs });
      }
      return;
    }

    if (msg.type === 'treasure_unlock' && state.activeGame === 'treasure' && state.treasure.active) {
      const code = sanitizeText(msg.code, 10).toUpperCase();
      const step = player.treasureStep || 0;
      const clue = state.treasure.clues[step];
      if (!clue) return;
      if (code === clue.unlockCode) {
        player.treasureStep = step + 1;
        player.score += 100;
        if (player.treasureStep >= state.treasure.clues.length && !state.treasure.winnerName) {
          state.treasure.winnerName = player.name;
          player.score += 200;
          broadcastRoom(currentRoom, { kind: 'treasure_won', playerName: player.name });
        } else {
          broadcastRoom(currentRoom, { kind: 'treasure_step', playerName: player.name, step: player.treasureStep });
        }
      } else {
        ws.send(JSON.stringify({ type: 'treasure_feedback', valid: false }));
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      currentRoom.sockets.delete(ws);
      if (playerId) {
        const p = currentRoom.state.players.find((x) => x.id === playerId);
        if (p) {
          p.connected = false;
          broadcastRoom(currentRoom);
        }
      }
    }
  });
});

function clearRoomTimers(roomWrapper) {
  if (roomWrapper.arbitrationTimer) clearTimeout(roomWrapper.arbitrationTimer);
  if (roomWrapper.wordRushTimer) clearTimeout(roomWrapper.wordRushTimer);
  if (roomWrapper.memoryTimer) clearTimeout(roomWrapper.memoryTimer);
  if (roomWrapper.tambolaTimer) clearTimeout(roomWrapper.tambolaTimer);
  roomWrapper.reflexTimers.forEach((t) => clearTimeout(t));
  roomWrapper.reflexTimers = [];
}

server.listen(PORT, HOST, () => {
  console.log(`Wooplio Game Hub listening at http://localhost:${PORT}`);
});
