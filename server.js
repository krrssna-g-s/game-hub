import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import compression from 'compression';
import express from 'express';
import { WebSocketServer } from 'ws';
import {
  GK_CATEGORIES,
  ICON_PUZZLE_PACKS,
  WORD_RUSH_ROUNDS,
  WORD_SCRAMBLE_PACKS,
  enrichIconPuzzleDeck,
  generateDeterministicMathQuestion,
  generateDynamicDeck,
  generateDynamicVaultMission,
  generateDynamicWordRack,
  generateRandomizedTreasureHunt,
  getAvailableGkDeck,
  getAvailableIconPuzzleDeck,
  getAvailableWordScrambleDeck,
  hasEffectiveAiConfig
} from './server/contentBank.js';
import { fetchProxiedMedia } from './server/puzzleMedia.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const CANONICAL_ORIGIN = (
  process.env.PUBLIC_ORIGIN ||
  (process.env.K_SERVICE ? 'https://wooplio.app' : `http://localhost:${PORT}`)
).replace(/\/+$/, '');
const ARBITRATION_WINDOW_MS = 180;
const MAX_ROOMS = 250;
const MAX_PLAYERS_PER_ROOM = 100;
const IDLE_ROOM_TTL_MS = 30 * 60_000;

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));
app.use(compression());

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://*.firebaseapp.com https://*.googleapis.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com",
  "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'"
].join('; ');

app.use((req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Content-Security-Policy', CSP_HEADER);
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
    const routeKey = `${req.method}:${req.route?.path || req.path || maxPerMin}`;
    const bucketKey = `${ip}|${routeKey}`;
    const now = Date.now();
    const list = (rateBucket.get(bucketKey) || []).filter((t) => now - t < 60_000);
    if (list.length >= maxPerMin) {
      return res.status(429).json({ error: 'Too many requests. Please slow down.' });
    }
    list.push(now);
    rateBucket.set(bucketKey, list);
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
    aiConfigOwnerWs: null,
    hostRemoteWs: null,
    seenAnswers: new Set(), // Cross-round & cross-session anti-repeat history
    mathSeedOffset: crypto.randomInt(10, 99999), // Unique per-room math sprint seed
    usedWordRushIndices: new Set(), // Prevents consecutive identical Word Rush racks
    scoredGkQuestions: new Set(), // Prevents gk_prev double-scoring exploit
    playerTokens: new Map(), // playerId -> secret token (never broadcast)
    playerSockets: new Map(), // playerId -> active WebSocket
    playerLockouts: new Map(), // playerId -> lockoutUntil timestamp
    lastActivityAt: Date.now(),
    state: {
      code,
      roomName: '',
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
        cluesListByPlayer: {},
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

function evictRoom(code, wrapper) {
  if (!wrapper) return;
  clearRoomTimers(wrapper);
  wrapper.aiConfig = null;
  wrapper.aiConfigOwnerWs = null;
  wrapper.hostRemoteWs = null;
  for (const sock of wrapper.sockets) {
    try {
      sock.close(1001, 'Room expired');
    } catch {
      // ignore socket close errors during eviction
    }
  }
  wrapper.sockets.clear();
  wrapper.playerSockets.clear();
  rooms.delete(code);
}

function getOrCreateRoom(code, themeId = 'studio', locationId = 'us') {
  const normalized = sanitizeText(code, 20).toUpperCase() || generateRoomCode('PLAY');
  if (!rooms.has(normalized)) {
    if (rooms.size >= MAX_ROOMS) {
      let lruKey = null;
      let lruTime = Infinity;
      for (const [k, w] of rooms.entries()) {
        if (w.lastActivityAt < lruTime) {
          lruTime = w.lastActivityAt;
          lruKey = k;
        }
      }
      if (lruKey) {
        evictRoom(lruKey, rooms.get(lruKey));
      }
    }
    rooms.set(normalized, createRoomWrapper(normalized, themeId, locationId));
  }
  const wrapper = rooms.get(normalized);
  wrapper.lastActivityAt = Date.now();
  return wrapper;
}

function assignVaultClues(roomWrapper) {
  const clues = roomWrapper.vaultCluesList || [];
  const map = {};
  const listMap = {};
  const connected = roomWrapper.state.players.filter((p) => p.connected);
  const activePlayers = connected.length > 0 ? connected : roomWrapper.state.players;
  if (clues.length > 0 && activePlayers.length > 0) {
    activePlayers.forEach((p) => {
      listMap[p.id] = [];
    });
    const totalAssignments = Math.max(clues.length, activePlayers.length);
    for (let i = 0; i < totalAssignments; i++) {
      const p = activePlayers[i % activePlayers.length];
      const clue = clues[i % clues.length];
      if (!listMap[p.id].includes(clue)) {
        listMap[p.id].push(clue);
      }
    }
    activePlayers.forEach((p) => {
      if (listMap[p.id].length > 0) {
        map[p.id] = listMap[p.id][0];
      }
    });
  }
  roomWrapper.state.vault.cluesByPlayer = map;
  roomWrapper.state.vault.cluesListByPlayer = listMap;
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
  const seedBase = Number(roomWrapper.mathSeedOffset) || crypto.randomInt(10, 99999);
  if (gk.mode === 'math') {
    return generateDeterministicMathQuestion(seedBase + gk.index + 1);
  }
  const deck =
    roomWrapper.gkDeck.length > 0
      ? roomWrapper.gkDeck
      : getAvailableGkDeck('Location & World Mix', roomWrapper.state.locationId, true);
  if (gk.mode === 'gk' || gk.sourceMode !== 'available') {
    return deck[gk.index % deck.length];
  }
  if (gk.index % 2 === 1) {
    return generateDeterministicMathQuestion(seedBase + Math.floor(gk.index / 2) + 1);
  }
  return deck[Math.floor(gk.index / 2) % deck.length];
}

function armBuzzerForRound(state) {
  state.buzzer.status = 'armed';
  state.buzzer.armedAt = Date.now();
  state.buzzer.entries = [];
  state.buzzer.activeResponderIndex = 0;
}

function resetBuzzerState(roomWrapper) {
  if (roomWrapper.arbitrationTimer) {
    clearTimeout(roomWrapper.arbitrationTimer);
    roomWrapper.arbitrationTimer = null;
  }
  roomWrapper.state.buzzer.status = 'locked';
  roomWrapper.state.buzzer.armedAt = null;
  roomWrapper.state.buzzer.entries = [];
  roomWrapper.state.buzzer.activeResponderIndex = 0;
  roomWrapper.playerLockouts.clear();
}

function drawNextTambolaBall(roomWrapper) {
  const state = roomWrapper.state;
  if (state.activeGame !== 'tambola' || state.tambola.claims.fullHouse) {
    if (roomWrapper.tambolaTimer) {
      clearInterval(roomWrapper.tambolaTimer);
      roomWrapper.tambolaTimer = null;
    }
    if (state.tambola.autoCall) {
      state.tambola.autoCall = false;
      broadcastRoom(roomWrapper, { kind: 'tambola_auto_changed', autoCall: false });
    }
    return false;
  }
  const calledSet = new Set(state.tambola.calledNumbers);
  const remaining = [];
  for (let i = 1; i <= 90; i++) if (!calledSet.has(i)) remaining.push(i);
  if (remaining.length === 0) {
    if (roomWrapper.tambolaTimer) {
      clearInterval(roomWrapper.tambolaTimer);
      roomWrapper.tambolaTimer = null;
    }
    state.tambola.autoCall = false;
    broadcastRoom(roomWrapper, { kind: 'tambola_auto_changed', autoCall: false });
    return false;
  }
  const picked = remaining[crypto.randomInt(0, remaining.length)];
  state.tambola.calledNumbers.push(picked);
  state.tambola.currentNumber = picked;
  state.tambola.lastBanner = null;
  if (state.tambola.calledNumbers.length >= 90 && roomWrapper.tambolaTimer) {
    clearInterval(roomWrapper.tambolaTimer);
    roomWrapper.tambolaTimer = null;
    state.tambola.autoCall = false;
  }
  broadcastRoom(roomWrapper, { kind: 'tambola_number', number: picked });
  return true;
}

const seenKeyToAnswer = new Map(); // opaque sk_<hash> -> UPPERCASE answer (max 5000)

function getOpaqueSeenKey(answer) {
  const clean = String(answer || '').trim().toUpperCase();
  if (!clean) return undefined;
  const key = `sk_${crypto.createHash('sha256').update(clean).digest('hex').slice(0, 12)}`;
  if (!seenKeyToAnswer.has(key)) {
    if (seenKeyToAnswer.size >= 5000) {
      const oldest = seenKeyToAnswer.keys().next().value;
      if (oldest !== undefined) seenKeyToAnswer.delete(oldest);
    }
    seenKeyToAnswer.set(key, clean);
  }
  return key;
}

function redactPuzzleItem(item, revealed, showHint) {
  if (!item) return null;
  const seenKey = getOpaqueSeenKey(item.answer);
  if (revealed) return seenKey ? { ...item, seenKey } : item;
  const { answer: _a, acceptedAnswers: _aa, hint, kidsHint, media, ...rest } = item;
  let safeMedia;
  if (media) {
    const { revealPosterUrl: _rp, ...restMedia } = media;
    if (Object.keys(restMedia).length > 0) safeMedia = restMedia;
  }
  return {
    ...rest,
    ...(seenKey ? { seenKey } : {}),
    ...(safeMedia ? { media: safeMedia } : {}),
    ...(showHint && hint !== undefined ? { hint } : {}),
    ...(showHint && kidsHint !== undefined ? { kidsHint } : {})
  };
}

function redactGkQuestion(question, revealed, showHint) {
  if (!question) return null;
  if (revealed) return question;
  const { correctIndex: _ci, didYouKnow: _dyk, hint, kidsVariant, ...rest } = question;
  let safeKidsVariant;
  if (kidsVariant) {
    const { correctIndex: _kci, hint: kHint, ...kRest } = kidsVariant;
    safeKidsVariant = showHint && kHint !== undefined ? { ...kRest, hint: kHint } : kRest;
  }
  return {
    ...rest,
    ...(showHint && hint !== undefined ? { hint } : {}),
    ...(safeKidsVariant ? { kidsVariant: safeKidsVariant } : {})
  };
}

function redactGkAnswers(answers, revealed, playerId = null) {
  if (revealed || !answers) return answers || {};
  const redacted = {};
  for (const [id, ans] of Object.entries(answers)) {
    redacted[id] = {
      optionIndex: playerId && id === playerId ? ans.optionIndex : -1,
      answered: true
    };
  }
  return redacted;
}

function broadcastRoom(roomWrapper, extraEvent = null) {
  const st = roomWrapper.state;
  const now = Date.now();

  const baseState = {
    ...st,
    iconPuzzle: {
      ...st.iconPuzzle,
      currentItem: redactPuzzleItem(st.iconPuzzle.currentItem, st.iconPuzzle.revealed, st.iconPuzzle.showHint)
    },
    wordScramble: {
      ...st.wordScramble,
      currentItem: redactPuzzleItem(st.wordScramble.currentItem, st.wordScramble.revealed, st.wordScramble.showHint)
    },
    gkMath: {
      ...st.gkMath,
      question: redactGkQuestion(st.gkMath.question, st.gkMath.revealed, st.gkMath.showHint),
      answers: redactGkAnswers(st.gkMath.answers, st.gkMath.revealed, null)
    },
    memory: {
      ...st.memory,
      patternLength: Array.isArray(st.memory.pattern) ? st.memory.pattern.length : 0,
      pattern: st.memory.phase === 'recall' ? [] : st.memory.pattern
    },
    vault: {
      ...st.vault,
      targetCode: st.vault.unlocked ? st.vault.targetCode : '****'
    }
  };

  let hostPayload = null;
  let redactedTreasureClues = null;

  for (const ws of roomWrapper.sockets) {
    if (ws.readyState !== 1) continue;
    const isPrivileged = ws._role === 'host' || ws._isHostRemote;
    if (isPrivileged) {
      if (!hostPayload) {
        hostPayload = JSON.stringify({
          type: 'room_state',
          state: baseState,
          event: extraEvent,
          serverTime: now
        });
      }
      ws.send(hostPayload);
    } else {
      if (!redactedTreasureClues) {
        redactedTreasureClues = (st.treasure.clues || []).map(({ hidingSpot: _hs, unlockCode: _uc, ...rest }) => rest);
      }
      const pid = ws._playerId;
      const ownClue = pid && st.vault.cluesByPlayer[pid] ? { [pid]: st.vault.cluesByPlayer[pid] } : {};
      const ownClueList =
        pid && st.vault.cluesListByPlayer && st.vault.cluesListByPlayer[pid]
          ? { [pid]: st.vault.cluesListByPlayer[pid] }
          : {};
      const playerState = {
        ...baseState,
        gkMath: {
          ...baseState.gkMath,
          answers: redactGkAnswers(st.gkMath.answers, st.gkMath.revealed, pid)
        },
        treasure: {
          ...baseState.treasure,
          clues: redactedTreasureClues
        },
        vault: {
          ...baseState.vault,
          cluesByPlayer: ownClue,
          cluesListByPlayer: ownClueList
        }
      };
      ws.send(
        JSON.stringify({
          type: 'room_state',
          state: playerState,
          event: extraEvent,
          serverTime: now
        })
      );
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

// Curated English dictionary for Word Rush validation (rejects gibberish like PRT / PARTYSMOE)
const WORD_RUSH_BASE_WORDS = [
  // Common 3-letter words
  'ACE ACT ADD AGE AGO AID AIM AIR ALE ALL AND ANT ANY APE APT ARC ARE ARK ARM ART ASH ASK ATE AWE AXE',
  'BAD BAG BAN BAR BAT BAY BED BEE BEG BET BID BIG BIN BIT BOA BOB BOG BOO BOW BOX BOY BRA BUD BUG BUN BUS BUT BUY',
  'CAB CAD CAM CAN CAP CAR CAT CAW COB COD COG CON COO COP COT COW COY CRY CUB CUD CUE CUP CUR CUT',
  'DAB DAD DAM DAY DEN DEW DID DIE DIG DIM DIN DIP DOC DOE DOG DON DOT DRY DUB DUD DUE DUG DUN DUO DYE',
  'EAR EAT EBB EEL EGG EGO ELF ELK ELM EMU END ERA EVE EWE EYE',
  'FAB FAD FAN FAR FAT FAX FED FEE FEN FEW FIB FIG FIN FIR FIT FIX FLU FLY FOB FOE FOG FOR FOX FRY FUN FUR',
  'GAB GAG GAL GAP GAS GEL GEM GET GIG GIN GNU GOB GOD GOO GOT GUM GUN GUT GUY GYM',
  'HAD HAG HAM HAS HAT HAY HEM HEN HER HEW HEX HEY HID HIM HIP HIS HIT HOB HOE HOG HOP HOT HOW HUB HUE HUG HUM HUT',
  'ICE ICY ILL IMP INK INN ION IRE IRK ITS IVY JAB JAG JAM JAR JAW JAY JET JIG JOB JOG JOT JOY JUG JUT',
  'KEG KEN KEY KID KIN KIT LAB LAD LAG LAP LAW LAX LAY LEA LED LEG LET LID LIE LIP LIT LOB LOG LOP LOT LOW LUG LYE',
  'MAD MAN MAP MAR MAT MAW MAX MAY MEN MET MEW MID MIX MOB MOD MOM MOO MOP MOW MUD MUG MUM',
  'NAB NAG NAP NAY NET NEW NIB NIL NIP NIT NOD NOR NOT NOW NUB NUN NUT',
  'OAF OAK OAR OAT ODD ODE OFF OFT OHM OIL OLD ONE OPT ORB ORE OUR OUT OWE OWL OWN',
  'PAD PAL PAN PAP PAR PAT PAW PAY PEA PEG PEN PEP PER PET PEW PIE PIG PIN PIP PIT PLY POD POP POT POW PRO PRY PUB PUG PUN PUP PUT',
  'RAD RAG RAM RAN RAP RAT RAW RAY RED REF REP RIB RID RIG RIM RIP ROB ROD ROE ROT ROW RUB RUE RUG RUM RUN RUT RYE',
  'SAC SAD SAG SAP SAT SAW SAX SAY SEA SEC SEE SET SEW SHE SHY SIN SIP SIR SIS SIT SIX SKI SKY SLY SOB SOD SON SOP SOT SOW SOY SPA SPY STY SUB SUE SUM SUN SUP',
  'TAB TAD TAG TAN TAP TAR TAT TAX TEA TEE TEN THE THY TIC TIE TIN TIP TOE TOG TOM TON TOO TOP TOT TOW TOY TRY TUB TUG TUN TWO',
  'URN USE VAN VAT VET VEX VIA VIE VOW WAD WAG WAN WAR WAS WAX WAY WEB WED WEE WET WHO WHY WIG WIN WIT WOE WOK WON WOO WOW WRY YAK YAM YAP YAW YEA YEN YEP YES YET YEW YIN YIP YOU ZAP ZED ZEE ZEN ZIG ZIP ZIT ZOO',
  // Common 4-to-9 letter party, family, nature, music, space, winter & everyday words
  'ABLE ACHE ACID ACRE ACTS AGED AIDE AIMS AIRS AIRY AJAR AKIN ALAS ALLY ALMS ALOE ALSO ALTO AMID ANEW ANTE ANTI APEX ARCH AREA ARIA ARMY ARTS ARTY ASHY ATOM AUNT AURA AUTO AVID AWAY AWED AWRY AXES AXIS AXLE',
  'BABE BABY BACK BADE BAGS BAIL BAIT BAKE BALD BALE BALL BALM BAND BANE BANG BANK BARE BARK BARN BARS BASE BASH BASK BASS BATH BATS BAWL BAYS BEAD BEAK BEAM BEAN BEAR BEAT BEAU BEDS BEEF BEEN BEEP BEER BEES BEET BELL BELT BEND BENT BERG BERM BEST BETA BETS BIAS BIDE BIDS BIKE BILE BILL BIND BINS BIRD BITE BITS BLAB BLOB BLOC BLOT BLOW BLUE BLUR BOAR BOAT BOBS BODE BODY BOGS BOIL BOLD BOLE BOLL BOLT BOMB BOND BONE BONG BONY BOOK BOOM BOON BOOR BOOT BORE BORN BOSS BOTH BOUT BOWL BOWS BOXY BOYS BRAD BRAG BRAN BRAS BRAT BRAY BRED BREW BRIE BRIG BRIM BROW BUBS BUCK BUDS BUFF BUGS BULB BULK BULL BUMP BUMS BUNG BUNK BUNS BUNT BUOY BURN BURP BURR BURY BUSH BUSK BUSS BUST BUSY BUTS BUTT BUYS BUZZ BYTE',
  'CABS CAFE CAGE CAGY CAKE CALF CALL CALM CAME CAMP CAMS CANE CANS CAPE CAPS CARD CARE CARP CARS CART CASE CASH CASK CAST CATS CAVE CAWS CEIL CELL CENT CHAD CHAI CHAP CHAR CHAT CHEF CHEM CHEW CHIC CHIN CHIP CHIT CHOP CHOW CHUG CHUM CITE CITY CLAD CLAM CLAN CLAP CLAW CLAY CLEF CLIP CLOD CLOG CLOP CLOT CLUB CLUE COAL COAT COAX COBS COCK CODA CODE CODS COED COGS COIL COIN COKE COLD COLE COLT COMA COMB COME CONE CONS COOK COOL COOP COOT COPE COPS COPY CORD CORE CORK CORM CORN CORP COST COSY COTE COTS COUP COVE COWL COWS COZY CRAB CRAG CRAM CRAN CRAP CRAW CREW CRIB CRIM CROP CROW CRUD CRUX CUBE CUBS CUDS CUED CUES CUFF CULL CULT CUPS CURB CURD CURE CURL CURS CURT CUSP CUSS CUTE CUTS CYAN CYST',
  'DABS DACE DADA DADO DADS DAFT DALE DAME DAMP DAMS DANE DANG DANK DARE DARK DARN DART DASH DATA DATE DAUB DAWN DAYS DAZE DEAD DEAF DEAL DEAN DEAR DEBT DECK DEED DEEM DEEP DEER DEFT DEFY DELI DELL DEMO DENS DENT DENY DESK DEWS DEWY DIAL DICE DIED DIES DIET DIGS DIKE DILL DIME DIMS DINE DING DINK DINO DINT DIPS DIRE DIRK DIRT DISC DISH DISK DIVE DOCK DODO DOER DOES DOGE DOGS DOJO DOLE DOLL DOLT DOME DONE DONG DOOM DOOR DOPE DOPY DORK DORM DOSE DOTE DOTH DOTS DOUR DOVE DOWN DOZE DRAB DRAG DRAM DRAW DRAY DREW DRIP DROP DRUG DRUM DUAL DUBS DUCK DUCT DUDE DUDS DUEL DUET DUFF DUKE DULL DULY DUMB DUMP DUNE DUNG DUNK DUNS DUOS DUPE DURA DUSK DUST DUTY DYAD DYED DYER DYES',
  'EACH EARL EARN EARS EASE EAST EASY EATS EAVE EBBS ECHO ECRU EDDY EDGE EDGY EDIT EELS EGAD EGGS EGOS EKED EKES ELAN ELFS ELKS ELMS ELSE EMIR EMIT EMUS ENDS ENVY EONS EPIC ERAS ERGO ERGS ERRS ETCH EURO EVEN EVER EVES EVIL EWER EWES EXAM EXEC EXES EXIT EXPO EYED EYES',
  'FACE FACT FADE FADS FAIL FAIN FAIR FAKE FALL FAME FANG FANS FARE FARM FARO FAST FATE FATS FAUN FAUX FAVE FAWN FAZE FEAR FEAT FEDS FEED FEEL FEES FEET FELL FELT FEND FENS FERN FEST FETE FEUD FIAT FIBS FIEF FIFE FIGS FILE FILL FILM FILO FIND FINE FINK FINO FINS FIRE FIRM FIRS FISH FIST FITS FIVE FIXE FIZZ FLAB FLAG FLAK FLAM FLAN FLAP FLAT FLAW FLAX FLAY FLEA FLED FLEE FLEW FLEX FLIP FLIT FLOE FLOG FLOP FLOW FLUB FLUE FLUX FOAL FOAM FOBS FOCI FOES FOGS FOGY FOIL FOLD FOLK FOND FONT FOOD FOOL FOOT FORD FORE FORK FORM FORT FOUL FOUR FOWL FOXY FRAT FRAY FREE FRET FRIG FRIT FROG FROM FROW FRUG FUEL FULL FUME FUMY FUND FUNK FUNS FURL FURS FURY FUSE FUSS FUZE FUZZ',
  'GABS GADS GAFF GAGE GAGS GAIN GAIT GALA GALE GALL GALS GAME GAMS GAMY GANG GAPE GAPS GARB GASH GASP GATE GATS GAVE GAWK GAWP GAYS GAZE GEAR GECK GEDS GEED GEEK GEES GEEZ GELD GELS GELT GEMS GENE GENS GENT GERM GETS GHEE GIBE GIBS GIDS GIFT GIGS GILD GILL GILT GIMP GINS GIRD GIRL GIRN GIRT GIST GIVE GLAD GLEE GLEN GLIB GLIM GLOB GLOM GLOP GLOW GLUE GLUG GLUM GLUT GNAR GNAT GNAW GNUS GOAD GOAL GOAT GOBS GODS GOER GOES GOLD GOLF GONE GONG GOOD GOOF GOOK GOON GOOP GOOS GORE GORY GOSH GOTH GOUT GOWN GRAB GRAD GRAM GRAN GRAY GREE GREW GREY GRID GRIG GRIM GRIN GRIP GRIT GROG GROK GROT GROW GRUB GRUE GRUM GUAN GUAR GUCK GUDE GUFF GULF GULL GULP GUMS GUNK GUNS GURU GUSH GUST GUTS GUYS GYMS GYPS GYRE GYRO',
  'HACK HADE HADS HAFT HAGS HAIL HAIR HAKE HALE HALF HALL HALM HALO HALT HAME HAMS HAND HANG HANK HAPS HARD HARE HARK HARM HARP HART HASH HASP HAST HATE HATH HATS HAUL HAVE HAWK HAWS HAYS HAZE HAZY HEAD HEAL HEAP HEAR HEAT HEBE HECK HEED HEEL HEFT HEIR HELD HELL HELM HELP HEME HEMP HEMS HENS HERB HERD HERE HERO HERS HEST HEWN HEWS HICK HIDE HIED HIES HIGH HIKE HILL HILT HIND HINS HINT HIPS HIRE HISN HISS HIST HITS HIVE HOAR HOAX HOBS HOCK HODS HOED HOER HOES HOGG HOGS HOLD HOLE HOLK HOLM HOLP HOLT HOLY HOME HOMO HOMY HONE HONG HONK HONS HOOD HOOF HOOK HOOP HOOT HOPE HOPS HORA HORN HOSE HOST HOTS HOUR HOVE HOWE HOWF HOWK HOWL HOWS HOYA HOYS HUBS HUCK HUED HUES HUFF HUGE HUGS HULA HULK HULL HUMP HUMS HUNG HUNK HUNS HUNT HURL HURT HUSH HUSK HUTS HYMN HYPE HYPO',
  'IAMB IBEX IBIS ICED ICES ICKY ICON IDEA IDEM IDES IDLE IDLY IDOL IDYL IFFY IGGS IKON ILIA ILKA ILKS ILLS IMAM IMPI IMPS INCH INFO INKS INKY INNS INTO IONS IOTA IRED IRES IRKS IRON ISLE ISMS ITCH ITEM IWIs',
  'JABS JACK JADE JAGG JAGS JAIL JAKE JAMB JAMS JANE JAPE JARS JATO JAUK JAUP JAWS JAYS JAZZ JEAN JEDI JEED JEEL JEEP JEER JEES JEEZ JEFE JELL JERK JEST JETE JETS JEUX JIAO JIBB JIBE JIBS JIFF JIGS JILT JINK JINN JINX JIVE JOBS JOCK JOES JOEY JOGS JOHN JOIN JOKE JOKY JOLE JOLT JOSH JOSS JOTA JOTS JOUK JOWL JOWS JOYS JUBA JUBE JUCO JUDO JUGA JUGS JUJU JUKE JUMP JUNK JUPE JURA JURY JUST JUTE JUTS',
  'KALE KAME KAMI KANA KANE KAON KAPA KAPH KARN KART KATA KATS KAVA KAYO KAYS KBAR KEAS KECK KEEL KEEN KEEP KEFS KEGS KELP KELT KEMP KENO KENS KENT KEPI KEPS KEPT KERB KERF KERN KETO KEYS KHAF KHAN KHAT KHET KIBE KICK KIDS KIEF KIER KIFS KILL KILN KILO KILT KINA KIND KINE KING KINK KINO KINS KIPS KIRK KIRN KIRS KISS KIST KITE KITH KITS KIWI KNAP KNAR KNEE KNEW KNIT KNOB KNOP KNOT KNOW KNUR KOAN KOAS KOBO KOBS KOEL KOHL KOIS KOJI KOLA KOLO KONK KOOK KOPH KOPS KORA KORE KORS KOTO KRIS KUDO KUDU KUES KUFU KUNA KUNE KURU KVAS KYAK KYAR KYAT KYES KYTE',
  'LABS LACE LACK LACS LACY LADE LADS LADY LAGS LAIC LAID LAIN LAIR LAKE LAKH LAKS LAMA LAMB LAME LAMP LAMS LAND LANE LANG LANK LAPS LARD LARI LARK LARS LASE LASH LASS LAST LATE LATH LATI LATS LAUD LAVA LAVE LAWS LAYS LAZE LAZY LEAD LEAF LEAK LEAL LEAN LEAP LEAR LEAS LECH LEED LEEK LEER LEES LEET LEFT LEGS LEHR LEIS LEKE LEKS LEKU LEND LENO LENS LENT LEPT LESS LEST LETS LEUD LEVA LEVO LEVY LEWD LEYS LIAR LIAS LIBS LICE LICH LICK LIDO LIDS LIED LIEN LIER LIES LIEU LIFE LIFT LIKE LILT LILY LIMA LIMB LIME LIMN LIMO LIMP LIMY LINE LING LINK LINN LINO LINS LINT LINY LION LIPA LIPE LIPS LIRE LIRI LISP LIST LITE LITS LITU LIVE LOAD LOAF LOAM LOAN LOBE LOBI LOBO LOBS LOCA LOCH LOCI LOCK LOCO LODE LOFT LOGE LOGO LOGS LOGY LOID LOIN LOLL LONE LONG LOOK LOOM LOON LOOP LOOR LOOS LOOT LOPE LOPS LORD LORE LORN LORY LOSE LOSS LOST LOTA LOTE LOTH LOTS LOUD LOUP LOUR LOUT LOVE LOWE LOWS LUAU LUBE LUCE LUCK LUDE LUES LUFF LUGE LUGS LULL LULU LUMP LUMS LUNA LUNE LUNG LUNK LUNT LUNY LURE LURK LUSH LUST LUTE LUTZ LUXE LWEI LYCH LYES LYNX LYRE LYSE',
  'MACE MACH MACK MACS MADE MADS MAGE MAGI MAGS MAID MAIL MAIM MAIN MAIR MAKE MAKO MALE MALL MALM MALT MAMA MANA MANE MANO MANS MANY MAPS MARA MARC MARE MARK MARL MARS MART MASH MASK MASS MAST MATE MATH MATS MATT MAUD MAUL MAUN MAUT MAWN MAWS MAXI MAYA MAYO MAYS MAZE MAZY MEAD MEAL MEAN MEAT MECK MEDS MEED MEEK MEET MEGA MEGS MELA MELD MELL MELO MELT MEME MEMO MEMS MEND MENO MENU MEOW MERC MERE MERK MERL MESA MESH MESS META METE METH METS MEWL MEWS MEZE MHOS MIBS MICA MICE MICK MICS MIDI MIDS MIEN MIFF MIGG MIGS MIKE MILD MILE MILK MILL MILO MILS MILT MIME MINA MIND MINE MING MINI MINK MINO MINT MINX MIRE MIRI MIRK MIRS MIRY MISE MISO MISS MIST MITE MITT MITY MIXT MOAN MOAS MOAT MOBS MOCK MOCS MODE MODI MODS MOGS MOIL MOJO MOKE MOLA MOLD MOLE MOLL MOLS MOLT MOLY MOME MOMI MOMS MONA MONG MONK MONO MONS MONY MOOD MOOL MOON MOOP MOOR MOOS MOOT MOPE MOPS MOPY MORA MORE MORN MORS MORT MOSH MOSK MOSS MOST MOTE MOTH MOTS MOTT MOUE MOUP MOVE MOWN MOWS MOXA MOZO MUCH MUCK MUDS MUFF MUGG MUGS MULE MULL MUMM MUMP MUMS MUMU MUNG MUNI MUNS MUON MURA MURE MURK MURR MUSE MUSH MUSK MUSO MUSS MUST MUTE MUTS MUTT MYCS MYNA MYTH',
  'NAAN NABE NABS NADA NAFF NAGS NAIF NAIL NALA NAME NANA NANS NAOI NAOS NAPA NAPE NAPS NARC NARD NARK NARY NAVE NAVY NAYS NEAP NEAR NEAT NEBS NECK NEED NEEM NEEP NEGS NEIF NEMA NENE NEON NERD NERK NESH NESS NEST NETS NETT NEUK NEUM NEVE NEVI NEWS NEWT NEXT NIBS NICE NICK NIDE NIDI NIGH NILL NILS NIMS NINE NIPA NIPS NISI NITE NITS NIXE NIXY NOBS NOCK NODE NODI NODS NOEL NOES NOGG NOGS NOIL NOIR NOLO NOMA NOME NOMS NONA NONE NONG NOOK NOON NOPE NORI NORK NORM NOSE NOSY NOTA NOTE NOUN NOUP NOUS NOVA NOWS NOWT NUBS NUDE NUKE NULL NUMB NUNS NURD NURL NUTS',
  'OAFS OAKS OAKY OARS OAST OATH OATS OBAS OBES OBEY OBIA OBIS OBIT OBOE OBOL OCAS ODAS ODDS ODEA ODES ODIC ODOR ODYL OFAY OFFS OGAM OGEE OGLE OGRE OHED OHIA OHMS OILS OILY OINK OKAS OKAY OKEH OKES OKRA OLDS OLDY OLEA OLEO OLES OLIO OLLA OMEN OMER OMIT ONCE ONER ONES ONLY ONOS ONTO ONUS ONYX OOHS OOMS OONS OONT OOPS OOSE OOSY OOTS OOZE OOZY OPAL OPED OPEN OPES OPTS OPUS ORAD ORAL ORBS ORBY ORCA ORCS ORDO ORES ORGY ORLE ORRA ORTS ORYX ORZO OSAR OSES OSSA OTIC OTTO OUDS OUPH OURS OUST OUTS OUZO OVAL OVEN OVER OVUM OWED OWES OWLS OWNS OWSE OXEN OXES OXID OXIM OYER OYES OYEZ',
  'PACE PACK PACS PACT PACY PADI PADS PAGE PAID PAIK PAIL PAIN PAIR PALE PALL PALM PALP PALS PALY PAMS PANE PANG PANS PANT PAPA PAPS PARA PARD PARE PARK PARR PARS PART PASE PASH PASS PAST PATE PATH PATS PATY PAVE PAWL PAWN PAWS PAYS PEAG PEAK PEAL PEAN PEAR PEAS PEAT PECH PECK PECS PEDS PEED PEEK PEEL PEEN PEEP PEER PEES PEGS PEHS PEIN PEKE PELA PELE PELF PELT PEND PENE PENI PENK PENS PENT PEON PEPO PEPS PERE PERI PERK PERM PERP PERT PERV PESO PEST PETS PEWS PFFT PFUI PHAT PHEW PHIS PHIZ PHOH PHON PHOT PHUT PIAL PIAN PIAS PICA PICE PICK PICS PIED PIER PIES PIGS PIKA PIKE PIKI PILA PILE PILI PILL PILY PIMA PIMP PINA PINE PING PINK PINS PINT PINY PION PIPA PIPE PIPS PIPY PIRN PISH PISO PISS PITA PITH PITS PITY PIXY PLAN PLAT PLAY PLEA PLEB PLED PLEW PLEX PLIE PLOD PLOP PLOT PLOW PLOY PLUG PLUM PLUS POCK POCO PODS POEM POET POGY POIS POKE POKY POLE POLL POLO POLS POLY POME POMO POMP POMS POND PONE PONG PONK PONS PONY POOD POOF POOH POOK POOL POON POOP POOR POOS POPE POPS PORE PORK PORN PORT POSE POSH POST POSY POTS POUF POUR POUT POWS POXY PRAM PRAO PRAT PRAU PRAY PREE PREP PREX PREY PRIG PRIM PROA PROB PROD PROF PROG PROM PROP PROS PROW PRYS PSIS PSST PTUI PUBS PUCE PUCK PUDS PUFF PUGH PUGS PUJA PUKE PULA PULE PULI PULK PULL PULP PULS PULU PULY PUMA PUMP PUNA PUNG PUNK PUNS PUNT PUNY PUPA PUPS PUPU PURE PURI PURL PURR PURS PUSH PUSS PUTS PUTT PUTZ PYAS PYES PYIC PYIN PYRE PYRO',
  'QADI QAID QATS QOPH QUAD QUAG QUAI QUAY QUEY QUID QUIN QUIP QUIT QUIZ QUOD',
  'RACE RACK RACY Rads RAFF RAGA RAGE RAGG RAGS RAIA RAID RAIL RAIN RAIS RAJA RAKE RAKI RAKU RALE RAMI RAMP RAMS RAND RANG RANI RANK RANT RAPE RAPS RAPT RARE RASE RASH RASP RATE RATH RATO RATS RAVE RAWS RAYA RAYS RAZE RAZZ READ REAL REAM REAP REAR REBS RECK RECS REDD REDE REDO REDS REED REEF REEK REEL REES REFS REFT REGS REIF REIN REIS RELY REMS REND RENT REPO REPP REPS RESH REST RETE RETS REVS RHEA RHOS RHUS RIAL RIAS RIBS RICE RICH RICK RIDE RIDS RIFE RIFF RIFS RIFT RIGS RILE RILL RIME RIMS RIMY RIND RING RINK RINS RIOT RIPE RIPS RISE RISK RITE RITZ ROAD ROAM ROAN ROAR ROBE ROBS ROCK RODE RODS ROES ROIL ROLE ROLF ROLL ROMP ROMS ROOD ROOF ROOK ROOM ROOT ROPE ROPY ROSE ROSY ROTA ROTE ROTI ROTL ROTO ROTS ROUE ROUP ROUT ROUX ROVE ROWS RUBE RUBS RUBY RUCK RUDD RUDE RUED RUER RUES RUFF RUGA RUGS RUIN RULE RULY RUMP RUMS RUNE RUNG RUNS RUNT RUSE RUSH RUSK RUST RUTH RUTS RYAS RYES RYKE RYND RYOT',
  'SABE SABS SACK SACS SADE SADI SADO SADS SAFE SAGA SAGE SAGO SAGS SAGY SAID SAIL SAIN SAKE SAKI SALE SALL SALP SALS SALT SAME SAMP SAND SANE SANG SANK SANS SAPS SARD SARI SARK SASH SASS SATE SATI SAUL SAVE SAWN SAWS SAYS SCAB SCAD SCAG SCAM SCAN SCAR SCAT SCOP SCOT SCOW SCRY SCUD SCUM SCUP SCUT SEAL SEAM SEAR SEAS SEAT SECS SECT SEED SEEK SEEL SEEM SEEN SEEP SEER SEES SEGO SEGS SEIF SEIS SELF SELL SEME SEMI SEND SENE SENT SEPT SERA SERE SERF SERS SETA SETS SETT SEWN SEWS SEXT SEXY SHAD SHAG SHAH SHAM SHAT SHAW SHAY SHEA SHED SHES SHEW SHIM SHIN SHIP SHIT SHIV SHMO SHOD SHOE SHOG SHOO SHOP SHOT SHOW SHRI SHUL SHUN SHUT SHWA SIAL SIBB SIBS SICE SICK SICS SIDE SIDH SIFT SIGH SIGN SIKA SIKE SILD SILK SILL SILO SILT SIMA SIMP SIMS SINE SING SINH SINK SINS SIPE SIPS SIRE SIRI SIRS SITE SITH SITS SIZE SIZY SKAG SKAS SKAT SKEE SKEG SKEN SKEO SKEP SKEW SKID SKIM SKIN SKIP SKIS SKIT SKUA SLAB SLAG SLAM SLAP SLAT SLAW SLAY SLED SLEW SLID SLIM SLIP SLIT SLOB SLOE SLOG SLOP SLOT SLOW SLUB SLUE SLUG SLUM SLUR SLUT SMEW SMIT SMOG SMUG SMUT SNAG SNAP SNAW SNED SNIB SNIP SNIT SNOB SNOG SNOT SNOW SNUB SNUG SNYE SOAK SOAP SOAR SOBS SOCA SOCK SODA SODS SOFA SOFT SOIL SOJA SOKE SOLA SOLD SOLE SOLI SOLO SOLS SOMA SOME SOMS SONE SONG SONS SOOK SOON SOOT SOPH SOPS SORA SORB SORD SORE SORI SORN SORT SOTH SOTS SOUK SOUL SOUP SOUR SOUS SOWN SOWS SOYA SOYS SPAE SPAM SPAN SPAR SPAS SPAT SPAY SPAZ SPEC SPED SPEW SPIC SPED SPIN SPIT SPIV SPOT SPRY SPUD SPUE SPUN SPUR SRIS STAB STAG STAR STAT STAW STAY STEM STEP STEW STEY STIR STOA STOB STOP STOT STOW STUB STUD STUM STUN STYE SUBA SUBS SUCH SUCK SUDS SUED SUER SUES SUET SUGH SUIT SUKH SULK SULU SUMO SUMP SUMS SUNG SUNK SUNN SUNS SUPE SUPS SUQS SURA SURD SURE SURF SUSS SWAB SWAG SWAM SWAN SWAP SWAT SWAY SWIG SWIM SWIZ SWOB SWOP SWUM SYBO SYCE SYKE SYLI SYNC SYNE SYPH',
  'TABS TABU TACE TACH TACK TACO TACT TADS TAEL TAGS TAHA TAIL TAIN TAKE TAKI TALA TALC TALE TALI TALK TALL TAME TAMP TAMS TANG TANK TANS TAOS TAPA TAPE TAPS TARE TARN TARO TARP TARS TART TASE TASK TASS TATE TATS TAUS TAUT TAVS TAWS TAXA TAXI TEAK TEAL TEAM TEAR TEAS TEAT TECH TEDS TEDY TEED TEEK TEEL TEEM TEEN TEES TEFF TEGG TEGS TEGU TEIL TELA TELE TELL TELS TEMP TEND TENS TENT TEPA TERM TERN TEST TETH TETS TEWS TEXT THAE THAN THAT THAW THEE THEM THEN THEW THEY THIG THIN THIO THIR THIS THOU THRO THRU THUD THUG THUS TICK TICS TIDE TIDY TIED TIER TIES TIFF TIFT TIGE TIGS TIKE TIKI TILE TILL TILS TILT TIME TINE TING TINS TINT TINY TIPI TIPS TIRE TIRL TIRO TITI TITS TOAD TOBY TODE TODS TODY TOEA TOED TOES TOFF TOFT TOFU TOGA TOGS TOIL TOIT TOKE TOLA TOLD TOLE TOLL TOLT TOLU TOMB TOME TOMS TONE TONG TONK TONS TONY TOOK TOOL TOOM TOON TOOT TOPE TOPH TOPI TOPO TOPS TORA TORC TORE TORI TORN TORO TORR TORS TORT TORY TOSA TOSH TOSS TOST TOTE TOTS TOUK TOUN TOUR TOUT TOWN TOWS TOWY TOYO TOYS TRAD TRAM TRAP TRAY TREE TREF TREK TRES TRET TREW TRIG TRIM TRIO TRIP TROD TROG TROP TROT TROW TROY TRUE TRUG TSAR TSKS TUBA TUBE TUBS TUCK TUFA TUFF TUFT TUGS TUIS TULE TUMP TUNA TUNE TUNG TUNS TUPS TURD TURF TURK TURN TUSH TUSK TUTS TUTU TWAE TWAS TWAT TWEE TWIG TWIN TWIT TWOS TYEE TYER TYES TYIN TYKE TYNE TYPE TYPO TYPP TYPY TYRE TYRO TZAR',
  'UDON UDOS UGHS UKES ULAN ULNA ULUS ULVA UMBO UMPS UNCO UNDE UNDO UNDY UNIT UNTO UPAS UPBY UPDO UPON URBS URDS UREA URGE URIC URNS URPS URSA URUS USED USER USES UTAS UTES UVEA',
  'VACS VAGI VAIL VAIN VAIR VALE VAMP VANE VANG VANS VARA VARS VARY VASA VASE VAST VATS VATU VAUS VAVS VAWS VEAL VEEP VEER VEES VEGA VEIL VEIN VELA VELD VENA VEND VENT VERA VERB VERT VERY VEST VETO VETS VEXT VIAL VIAS VIBE VICE VIDE VIDS VIED VIER VIES VIEW VIGA VIGS VILE VILL VIMS VINA VINE VINO VINS VINY VIOL VIRE VIRL VISA VISE VITA VIVA VIVE VIZY VOES VOID VOLE VOLK VOLT VOTE VOWS VROW VUGG VUGH VUGS VULN',
  'WABS WACK WADE WADI WADS WADY WAES WAFF WAFT WAGE WAGS WAIF WAIL WAIN WAIR WAIT WAKE WALE WALI WALK WALL WALY WAME WAND WANE WANK WANS WANT WANY WAPS WARD WARE WARK WARM WARN WARP WARS WART WARY WASH WASP WAST WATS WATT WAUK WAUL WAUR WAVE WAVY WAWA WAWE WAWL WAWS WAXY WAYS WEAK WEAL WEAN WEAR WEBS WEDS WEED WEEK WEEL WEEN WEEP WEER WEES WEET WEFT WEIR WEKA WELD WELL WELT WEND WENS WENT WEPT WERE WERT WEST WETS WHAM WHAP WHAT WHEE WHEN WHET WHEW WHEY WHID WHIG WHIM WHIN WHIP WHIR WHIT WHIZ WHOA WHOM WHOP WHUP WHYS WICH WICK WIDE WIFE WIGS WILD WILE WILL WILT WILY WIMP WIND WINE WING WINK WINO WINS WINY WIPE WIRE WIRY WISE WISH WISP WISS WIST WITE WITH WITS WIVE WOAD WOCK WOES WOGS WOKE WOKS WOLD WOLF WOMB WONK WONS WONT WOOD WOOF WOOL WOON WOOS WOPS WORD WORE WORK WORM WORN WORT WOST WOTS WOVE WOWS WRAN WRAP WREN WRIT WUSS WYCH WYES WYLE WYND WYNN WYNS WYTE',
  'XRAY XYST YACK YAFF YAGI YAGS YAHS YAKS YALD YAMS YANG YANK YAPS YARD YARE YARN YAUD YAUP YAWL YAWN YAWP YAWS YAYS YEAH YEAN YEAR YEAS YECH YEGG YELD YELK YELL YELP YENS YEPS YERK YESK YEST YETI YETT YEUK YEWS YIDS YILL YINS YIPE YIPS YIRD YIRK YIRR YITE YLEM YLKE YOBS YOCK YODE YODH YODS YOGA YOGH YOGI YOKE YOKS YOND YONI YORE YOUR YOUS YOWE YOWL YOWS YUAN YUCA YUCH YUCK YUFT YUGA YUGS YUKE YUKO YUKS YUKY YULE YUPS YURT YUTZ YWIS',
  'ZAGS ZANY ZAPS ZARF ZEAL ZEBU ZEDS ZEES ZEIN ZEKS ZELS ZEPS ZERK ZERO ZEST ZETA ZIGS ZILL ZINC ZINE ZING ZINS ZIPS ZITI ZITS ZOEA ZOIC ZONA ZONE ZONK ZOOM ZOON ZOOS ZORI ZOUK ZYME',
  // Longer 5-9 letter common words & Word Rush rack favorites
  'PARTY SMART ROAST STORM STEAM STAMP STARE STARE SPORT SPORE STORE STORY STRAY SPRAY STRAW STEEP SLEEP SWEEP SWEET SWEAT SPEAR SPEAK SPARK SPARE SPACE SPADE SPICE SPIKE SPINE SPIRE SPITE SPOKE SPOON SPOOK SPOUT',
  'WINTER WINNER WRITER WATER WAITER WAIST WASTE WATERY SWORN SWORE SWORD SWING SWIFT SWIRL SWOOP SWAMP',
  'FAMILY FINAL FLAME FLING FLINT FLOAT FLOCK FLOOD FLOOR FLORA FLOSS FLOUR FLOWN FLUID FLUKE FLUME FLUNG FLUNK FLUSH FLUTE',
  'CRATE CRANE CRAVE CRAZE CRAZY CREAM CREAK CREED CREEK CREEP CREPT CRESS CREST CRIED CRIER CRIME CRIMP CRISP CROAK CROCK CROFT CRONE CRONY CROOK CROON CROPS CROSS CROUP CROWD CROWN CRUDE CRUEL CRUET CRUMB CRUMP CRUSH CRUST CRYPT',
  'MUSIC MAGIC MANIC MANOR MAPLE MARCH MARRY MARSH MASON MATCH MATED MATER MATTE MAUVE MAYOR MEALY MEANT MEATY MEDAL MEDIA MEDIC MELEE MELON MERCY MERGE MERIT MERRY MESSY METAL METER METRO MICRO MIDGE MIDST MIGHT MILKY MIMIC MINCE MINED MINER MINOR MINTY MINUS MIRTH MISER MISTY MITER MIXED MIXER MOCHA MODAL MODEL MODEM MOGUL MOIST MOLAR MOLDY MONEY MONTH MOODY MOOSE MORAL MOREL MORON MORPH MOSSY MOTEL MOTIF MOTOR MOTTO MOULD MOULT MOUND MOUNT MOURN MOUSE MOUSY MOUTH MOVED MOVER MOVIE MOWED MOWER MUCUS MUDDY MUFFIN MULCH MUMMY MUNCH MURAL MURKY MUSHY MUSIC MUSKY MUSTY MUTED MYRRH',
  'DANCE DANDY DATED DATER DATUM DAUNT DEALT DEATH DEBAR DEBIT DEBUG DEBUT DECAL DECAY DECOR DECOY DECRY DEFER DEIGN DEITY DELAY DELTA DELVE DEMON DEMUR DENIM DENSE DEPOT DEPTH DERBY DETER DETOX DEUCE DEVIL DIARY DICEY DIGIT DILLY DIMLY DINER DINGO DINGY DIODE DIRGE DIRTY DISCO DITCH DITTO DITTY DIVER DIVOT DIVVY DIZZY DODGE DODGY DOGMA DOING DOLLY DONOR DONUT DOPEY DOUBT DOUGH DOUSE DOWDY DOWEL DOWER DOWNS DOWNY DOWRY DOWSE DOZEN DRAFT DRAIN DRAKE DRAMA DRANK DRAPE DRAWL DRAWN DREAD DREAM DREAR DRECK DREGS DRESS DRIED DRIER DRIFT DRILL DRINK DRIVE DROIT DROLL DRONE DROOL DROOP DROSS DROVE DROWN DRUID DRUNK DRYAD DRYER DRYLY',
  'TREASURE TREASURED TRADE TRADER TRADES TRAIT TRAMP TRASH TRAWL TREAD TREAT TREED TREND TRIAD TRIAL TRIBE TRICE TRICK TRIED TRIER TRIES TRILL TRIPE TRITE TROLL TROMP TROOP TROPE TROTH TROUT TROVE TRUCE TRUCK TRUED TRUER TRULY TRUMP TRUNK TRUSS TRUST TRUTH TRYST TUBAL TUBBY TUBER TULIP TULLE TUMOR TUNIC TURBO TURFY TUTOR TWANG TWEAK TWEED TWEET TWERP TWICE TWILL TWINE TWIRL TWIST TWIXT TYING',
  'ABOUT ABOVE ABUSE ACTOR ACUTE ADMIT ADOPT ADULT AFTER AGAIN AGENT AGREE AHEAD ALARM ALBUM ALERT ALIKE ALIVE ALLOW ALONE ALONG ALTER AMONG ANGER ANGLE ANGRY APART APPLE APPLY ARENA ARGUE ARISE ARRAY ASIDE ASSET AUDIO AUDIT AVOID AWARD AWARE',
  'BADLY BAKER BASES BASIC BASIS BEACH BEGAN BEGIN BEGUN BEING BELOW BENCH BILLY BIRTH BLACK BLAME BLIND BLOCK BLOOD BOARD BOOST BOOTH BOUND BRAIN BRAND BREAD BREAK BREED BRIEF BRING BROAD BROKE BROWN BUILD BUILT BUYER',
  'CABLE CALIF CARRY CATCH CAUSE CHAIN CHAIR CHART CHASE CHEAP CHECK CHEST CHIEF CHILD CHINA CHOSE CIVIL CLAIM CLASS CLEAN CLEAR CLICK CLOCK CLOSE COACH COAST COULD COUNT COURT COVER CRAFT CRASH CREAM CRIME CROSS CROWD CROWN CURVE CYCLE',
  'DAILY DANCE DATED DEALT DEATH DEBUT DELAY DEPTH DOING DOUBT DOZEN DRAFT DRAMA DRAWN DREAM DRESS DRILL DRINK DRIVE DROVE DYING EAGER EARLY EARTH EIGHT ELITE EMPTY ENEMY ENJOY ENTER ENTRY EQUAL ERROR EVENT EVERY EXACT EXIST EXTRA',
  'FAITH FALSE FAULT FIBER FIELD FIFTH FIFTY FIGHT FINAL FIRST FIXED FLASH FLEET FLOOR FLUID FOCUS FORCE FORTH FORTY FORUM FOUND FRAME FRANK FRAUD FRESH FRONT FRUIT FULLY FUNNY GIANT GIVEN GLASS GLOBE GOING GRACE GRADE GRAND GRANT GRASS GREAT GREEN GROSS GROUP GROWN GUARD GUESS GUEST GUIDE',
  'HAPPY HARRY HEART HEAVY HENCE HENRY HORSE HOTEL HOUSE HUMAN IDEAL IMAGE INDEX INNER INPUT ISSUE JAPAN JIMMY JOINT JONES JUDGE KNOWN LABEL LARGE LASER LATER LAUGH LAYER LEARN LEASE LEAST LEAVE LEGAL LEVEL LEWIS LIGHT LIMIT LINKS LIVES LOCAL LOGIC LOOSE LOWER LUCKY LUNCH',
  'LYING MAGIC MAJOR MAKER MARCH MARIA MATCH MAYBE MAYOR MEANT MEDIA METAL MIGHT MINOR MINUS MIXED MODEL MONEY MONTH MORAL MOTOR MOUNT MOUSE MOUTH MOVIE MUSIC NEEDS NEVER NEWLY NIGHT NOISE NORTH NOTED NOVEL NURSE OCCUR OCEAN OFFER OFTEN ORDER OTHER OUGHT',
  'PAINT PANEL PAPER PARTY PEACE PETER PHASE PHONE PHOTO PIECE PILOT PITCH PLACE PLAIN PLANE PLANT PLATE POINT POUND POWER PRESS PRICE PRIDE PRIME PRINT PRIOR PRIZE PROOF PROUD PROVE QUEEN QUICK QUIET QUITE RADIO RAISE RANGE RAPID RATIO REACH REACT READY REFER RIGHT RIVAL RIVER ROBIN ROGER ROMAN ROUGH ROUND ROUTE ROYAL RURAL',
  'SCALE SCENE SCOPE SCORE SENSE SERVE SEVEN SHALL SHAPE SHARE SHARP SHEET SHELF SHELL SHIFT SHIRT SHOCK SHOOT SHORT SHOWN SIGHT SINCE SIXTH SIXTY SIZED SKILL SLEEP SLIDE SMALL SMART SMILE SMITH SMOKE SOLID SOLVE SORRY SOUND SOUTH SPACE SPARE SPEAK SPEED SPEND SPENT SPLIT SPOKE SPORT STAFF STAGE STAKE STAND START STATE STEAM STEEL STICK STILL STOCK STONE STOOD STORE STORM STORY STRIP STUCK STUDY STUFF STYLE SUGAR SUITE SUPER SWEET',
  'TABLE TAKEN TASTE TAXES TEACH TEETH TERRA TEXAS THANK THEFT THEIR THEME THERE THESE THICK THING THINK THIRD THOSE THREE THREW THROW TIGHT TIMES TIRED TITLE TODAY TOPIC TOTAL TOUCH TOUGH TOWER TRACK TRADE TRAIN TREAT TREND TRIAL TRIED TRIES TRUCK TRULY TRUST TRUTH TWICE UNDER UNDUE UNION UNITY UNTIL UPPER UPSET URBAN USAGE USUAL VALID VALUE VIDEO VIRUS VISIT VITAL VOICE WASTE WATCH WATER WHEEL WHERE WHICH WHILE WHITE WHOLE WHOSE WOMAN WOMEN WORLD WORRY WORSE WORST WORTH WOULD WOUND WRITE WRONG WROTE YIELD YOUNG YOUTH',
  'ANIMAL ANSWER PLANET GARDEN FAMILY FRIEND WINTER SUMMER SPRING AUTUMN ISLAND FOREST DESERT VALLEY CANYON CASTLE BRIDGE MARKET STREET SCHOOL OFFICE CHURCH TEMPLE PALACE MUSEUM CINEMA CIRCUS DINNER SUPPER COFFEE BUTTER CHEESE ORANGE BANANA CHERRY GRAPES MELONS TOMATO POTATO CARROT ONIONS PEPPER GARLIC GINGER COOKIE MUFFIN DONUTS WAFFLE BURGER NOODLE SALADS SAUCES SPICES',
  'PLAYER GAMERS PUZZLE RIDDLE BUZZER TICKET NUMBER WINNER LEADER TROPHY REWARD POINTS ROUNDS STREAK MASTER LEGEND HEROES PIRATE KNIGHT WIZARD DRAGON UNICORN MONKEY RABBIT TURTLE PARROT FALCON DOLPHIN WHALES SHARKS TIGERS ZEBRAS GIRAFFE PANDA KOALA PENGUIN',
  'PLANETS ROCKETS COMETS METEOR GALAXY NEBULA QUASAR ORBITS SATURN URANUS VENUS JUPITER MERCURY NEPTUNE',
  'GUITAR VIOLIN DRUMS FLUTES TRUMPET PIANOS SINGER CHORUS RHYTHM MELODY CONCERT BALLAD ANTHEM OPERAS',
  'READER LEADER HEADER HEATER SEATER BEATER EATER WATERY ROASTS TOASTS COASTS BOASTS POSTER ROSTER FOSTER FASTER MASTER PASTER CASTER TASTER WASTER'
];

const WORD_RUSH_DICT = new Set();
for (const line of WORD_RUSH_BASE_WORDS) {
  for (const w of line.split(/\s+/)) {
    const clean = w.trim().toUpperCase();
    if (clean.length >= 3) {
      WORD_RUSH_DICT.add(clean);
      // Add regular English plural/verb inflections for 3+ letter roots
      if (clean.length <= 7 && !clean.endsWith('S') && !clean.endsWith('Y')) {
        WORD_RUSH_DICT.add(`${clean}S`);
      }
      if (clean.length <= 7 && clean.endsWith('E')) {
        WORD_RUSH_DICT.add(`${clean}D`);
        WORD_RUSH_DICT.add(`${clean}R`);
        WORD_RUSH_DICT.add(`${clean}RS`);
      }
    }
  }
}

for (const extraWord of [
  'PASTRY', 'STOMP', 'ROAST', 'SPORT', 'STORM', 'STORY', 'STRAP', 'STAMP', 'SMART',
  'STEAM', 'STREAM', 'MASTER', 'PASTOR', 'PARTS', 'PORTS', 'POSTS', 'SPOTS', 'STOPS',
  'TRAPS', 'TARPS', 'RATES', 'TEARS', 'STARE', 'PASTRIES', 'ROASTS', 'GARDEN', 'ISLAND',
  'CASTLE', 'COAST', 'SCORE', 'PLANET', 'PLANT', 'PLATE', 'STONE', 'BRIGHT', 'BRAIN',
  'TRAIN', 'NIGHT', 'OCEAN', 'SUMMER', 'DREAM', 'TREASURE', 'TRADE', 'MUSIC', 'DANCE',
  'WINTER', 'FAMILY', 'SPACE', 'CRATE', 'STORE', 'PARTY', 'TEAM', 'STAR', 'MORE',
  'SNOW', 'TONE', 'RAIN', 'LION', 'NAIL', 'FILM', 'SOIL', 'NOTE', 'MINE', 'SAND', 'IDEA',
  'REST', 'READ', 'RING', 'LINE', 'ROAD', 'WAVE', 'STOMPS', 'SPORTS', 'STORMS', 'STRAPS'
]) {
  WORD_RUSH_DICT.add(extraWord);
}

function isValidEnglishWord(word) {
  if (typeof word !== 'string' || word.length < 3 || word.length > 16) return false;
  const upper = word.toUpperCase();
  if (WORD_RUSH_DICT.has(upper)) return true;
  // Also allow simple regular inflections of dictionary roots (e.g., -ED, -ER, -ING, -ES, -IES)
  if (upper.endsWith('IES') && upper.length >= 5 && WORD_RUSH_DICT.has(`${upper.slice(0, -3)}Y`)) return true;
  if (upper.endsWith('ES') && upper.length >= 5 && WORD_RUSH_DICT.has(upper.slice(0, -2))) return true;
  if (upper.endsWith('ED') && upper.length >= 5 && WORD_RUSH_DICT.has(upper.slice(0, -2))) return true;
  if (upper.endsWith('ER') && upper.length >= 5 && WORD_RUSH_DICT.has(upper.slice(0, -2))) return true;
  if (upper.endsWith('ING') && upper.length >= 6) {
    const stem = upper.slice(0, -3);
    if (WORD_RUSH_DICT.has(stem) || WORD_RUSH_DICT.has(`${stem}E`)) return true;
  }
  return false;
}

function recordSeenAnswers(roomWrapper, entries = []) {
  if (!roomWrapper.seenAnswers) roomWrapper.seenAnswers = new Set();
  for (const raw of entries) {
    const trimmed = sanitizeText(raw, 120);
    if (!trimmed) continue;
    const resolved = trimmed.startsWith('sk_') ? (seenKeyToAnswer.get(trimmed) || '') : trimmed.toUpperCase();
    if (resolved) roomWrapper.seenAnswers.add(resolved);
  }
  while (roomWrapper.seenAnswers.size > 300) {
    const first = roomWrapper.seenAnswers.values().next().value;
    if (first === undefined) break;
    roomWrapper.seenAnswers.delete(first);
  }
}

async function applyDeckSource(roomWrapper, {
  gameType,
  sourceMode = 'available',
  packOrCategory = '',
  promptText = '',
  puzzleCount = 10,
  apiKey = '',
  aiConfig = null,
  shuffle = true,
  excludeAnswers = []
}) {
  const state = roomWrapper.state;
  const safeCount = Math.max(3, Math.min(30, Math.round(Number(puzzleCount) || 10)));
  const effectiveAiConfig = aiConfig || roomWrapper.aiConfig || null;
  if (Array.isArray(excludeAnswers) && excludeAnswers.length > 0) {
    recordSeenAnswers(roomWrapper, excludeAnswers.slice(-150));
  }
  const excludeList = roomWrapper.seenAnswers ? [...roomWrapper.seenAnswers] : [];
  const aiAvailable = hasEffectiveAiConfig(effectiveAiConfig, apiKey);

  if (gameType === 'icon_puzzle') {
    const packId = packOrCategory || 'regional';
    let loadedLive = false;
    if (sourceMode !== 'available' || aiAvailable) {
      const res = await generateDynamicDeck({
        gameType: 'icon_puzzle',
        mode: sourceMode === 'available' ? 'dynamic_ai' : sourceMode,
        packOrCategory: packId,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig,
        excludeAnswers: excludeList
      });
      if (Array.isArray(res.items) && res.items.length > 0 && (sourceMode !== 'available' || res.source?.endsWith('_live'))) {
        roomWrapper.iconDeck = res.items;
        const packMeta = ICON_PUZZLE_PACKS.find((p) => p.id === packId);
        state.iconPuzzle.deckId = packId || sourceMode;
        state.iconPuzzle.sourceMode = sourceMode;
        state.iconPuzzle.sourceEngine = res.source;
        state.iconPuzzle.sourceLabel =
          sourceMode === 'available' && packMeta
            ? `${packMeta.label} · Fresh AI (${res.items.length} puzzles)`
            : `${res.label} (${res.items.length} puzzles)`;
        loadedLive = true;
      }
    }
    if (!loadedLive) {
      const rawDeck = getAvailableIconPuzzleDeck(packId, state.locationId, shuffle, safeCount, excludeList);
      const deck = await enrichIconPuzzleDeck(rawDeck);
      roomWrapper.iconDeck = deck;
      const packMeta = ICON_PUZZLE_PACKS.find((p) => p.id === packId);
      state.iconPuzzle.deckId = packId;
      state.iconPuzzle.sourceMode = 'available';
      state.iconPuzzle.sourceEngine = 'curated';
      state.iconPuzzle.sourceLabel = `${packMeta?.label || 'Location Favorites'} (${deck.length} puzzles)`;
    }
    recordSeenAnswers(roomWrapper, roomWrapper.iconDeck.map((it) => it?.answer));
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
    const packId = packOrCategory || 'regional';
    let loadedLive = false;
    if (sourceMode !== 'available' || aiAvailable) {
      const res = await generateDynamicDeck({
        gameType: 'word_scramble',
        mode: sourceMode === 'available' ? 'dynamic_ai' : sourceMode,
        packOrCategory: packId,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig,
        excludeAnswers: excludeList
      });
      if (Array.isArray(res.items) && res.items.length > 0 && (sourceMode !== 'available' || res.source?.endsWith('_live'))) {
        roomWrapper.scrambleDeck = res.items;
        const packMeta = WORD_SCRAMBLE_PACKS.find((p) => p.id === packId);
        state.wordScramble.deckId = packId || sourceMode;
        state.wordScramble.sourceMode = sourceMode;
        state.wordScramble.sourceEngine = res.source;
        state.wordScramble.sourceLabel =
          sourceMode === 'available' && packMeta
            ? `${packMeta.label} · Fresh AI (${res.items.length} puzzles)`
            : `${res.label} (${res.items.length} puzzles)`;
        loadedLive = true;
      }
    }
    if (!loadedLive) {
      const deck = getAvailableWordScrambleDeck(packId, state.locationId, shuffle, safeCount, excludeList);
      roomWrapper.scrambleDeck = deck;
      const packMeta = WORD_SCRAMBLE_PACKS.find((p) => p.id === packId);
      state.wordScramble.deckId = packId;
      state.wordScramble.sourceMode = 'available';
      state.wordScramble.sourceEngine = 'curated';
      state.wordScramble.sourceLabel = `${packMeta?.label || 'Location Favorites'} (${deck.length} puzzles)`;
    }
    recordSeenAnswers(roomWrapper, roomWrapper.scrambleDeck.map((it) => it?.answer));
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
    const cat = packOrCategory || 'Location & World Mix';
    let loadedLive = false;
    if (sourceMode !== 'available' || aiAvailable) {
      const res = await generateDynamicDeck({
        gameType: 'gk_math',
        mode: sourceMode === 'available' ? 'dynamic_ai' : sourceMode,
        packOrCategory: cat,
        promptText,
        count: safeCount,
        themeId: state.themeId,
        locationId: state.locationId,
        ageGroups: getRoomAgeGroups(roomWrapper),
        apiKey,
        aiConfig: effectiveAiConfig,
        excludeAnswers: excludeList
      });
      if (Array.isArray(res.questions) && res.questions.length > 0 && (sourceMode !== 'available' || res.source?.endsWith('_live'))) {
        roomWrapper.gkDeck = res.questions;
        state.gkMath.category = cat || sourceMode;
        state.gkMath.sourceMode = sourceMode;
        state.gkMath.sourceEngine = res.source;
        state.gkMath.sourceLabel =
          sourceMode === 'available'
            ? `${cat} · Fresh AI (${res.questions.length} questions)`
            : `${res.label} (${res.questions.length} questions)`;
        loadedLive = true;
      }
    }
    if (!loadedLive) {
      const deck = getAvailableGkDeck(cat, state.locationId, shuffle, safeCount, excludeList);
      roomWrapper.gkDeck = deck;
      state.gkMath.category = cat;
      state.gkMath.sourceMode = 'available';
      state.gkMath.sourceEngine = 'curated';
      state.gkMath.sourceLabel = `${cat} (${deck.length} verified + Math)`;
    }
    recordSeenAnswers(roomWrapper, roomWrapper.gkDeck.map((q) => q?.question));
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
      if (!roomWrapper.usedWordRushIndices) roomWrapper.usedWordRushIndices = new Set();
      if (roomWrapper.usedWordRushIndices.size >= WORD_RUSH_ROUNDS.length) {
        roomWrapper.usedWordRushIndices.clear();
      }
      const availableIdx = [];
      for (let i = 0; i < WORD_RUSH_ROUNDS.length; i++) {
        if (!roomWrapper.usedWordRushIndices.has(i)) availableIdx.push(i);
      }
      const idx = availableIdx[crypto.randomInt(0, availableIdx.length)];
      roomWrapper.usedWordRushIndices.add(idx);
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
  try {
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

    const clueCount = Math.max(3, Math.min(8, Number(body.clueCount) || 5));
    const result = await generateDynamicDeck({
      gameType: 'treasure',
      mode: promptText ? 'custom_prompt' : 'dynamic_ai',
      promptText,
      themeId,
      locationId,
      ageGroups,
      clueCount,
      apiKey: headerKey,
      aiConfig
    });
    res.json(result);
  } catch (err) {
    console.error('[api/ai/treasure] error:', err?.message || err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate treasure hunt clues.' });
    }
  }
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
  const requestedCode = sanitizeText(body.inviteCode, 20)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  let inviteCode = requestedCode || generateRoomCode('PLAY');

  const now = Date.now();
  const existingInvite = scheduledInvites.get(inviteCode);
  if (existingInvite) {
    if (Date.parse(existingInvite.expiresAt) > now) {
      if (requestedCode) {
        return res.status(409).json({ error: 'An active invite with this code already exists.' });
      }
      // Retry auto-generation on random collision
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateRoomCode('PLAY');
        const hit = scheduledInvites.get(candidate);
        if (!hit || Date.parse(hit.expiresAt) <= now) {
          inviteCode = candidate;
          break;
        }
      }
      if (scheduledInvites.has(inviteCode) && Date.parse(scheduledInvites.get(inviteCode).expiresAt) > now) {
        return res.status(409).json({ error: 'Unable to allocate unique invite code. Please retry.' });
      }
    } else {
      scheduledInvites.delete(inviteCode);
    }
  }

  const expiresAt = new Date(now + validHours * 3600_000).toISOString();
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
  let invite = scheduledInvites.get(code);
  if (invite && Date.parse(invite.expiresAt) <= Date.now()) {
    scheduledInvites.delete(code);
    invite = null;
  }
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
  if (!invite || Date.parse(invite.expiresAt) <= Date.now()) {
    if (invite) scheduledInvites.delete(code);
    return res.status(404).json({ error: 'Invite not found or expired.' });
  }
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
  const code = sanitizeText(req.params.code, 20)
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  const invite = scheduledInvites.get(code) || {
    inviteCode: code || 'WOOPLIO',
    title: 'Wooplio Family Game Night',
    hostName: 'Host',
    startTimeIso: new Date(Date.now() + 3600_000).toISOString()
  };
  const parsedStart = new Date(invite.startTimeIso);
  const start = Number.isNaN(parsedStart.getTime()) ? new Date(Date.now() + 3600_000) : parsedStart;
  const end = new Date(start.getTime() + 90 * 60_000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const cleanIcsField = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim();
  const safeCode = cleanIcsField(code || 'WOOPLIO');
  const joinUrl = `${CANONICAL_ORIGIN}/play?room=${encodeURIComponent(safeCode)}`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Wooplio//GameHub//EN',
    'BEGIN:VEVENT',
    `UID:${safeCode}@wooplio`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${cleanIcsField(invite.title)}`,
    `DESCRIPTION:Join with your phone at ${cleanIcsField(joinUrl)} (Room Code: ${safeCode})`,
    `URL:${cleanIcsField(joinUrl)}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="wooplio-${safeCode}.ics"`);
  res.send(ics);
});

// Cached opaque image proxy (prevents Wikimedia filename spoilers & 429 bursts)
app.get('/api/media/:token', rateLimit(360), async (req, res) => {
  const result = await fetchProxiedMedia(req.params.token);
  if (!result) {
    return res.status(404).end();
  }
  res.setHeader('Content-Type', result.contentType);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(result.buffer);
});

// ============================================================
// Native Smart TV HTTP Room Bridge (Roku BrightScript / SceneGraph)
// Shares the exact same live rooms Map with WebSocket phones!
// ============================================================
app.post('/api/tv/rooms', rateLimit(30), (req, res) => {
  const requestedCode = sanitizeText(req.body?.code || '', 20).toUpperCase();
  const requestedRoomName = sanitizeText(req.body?.roomName || '', 36);
  const themeId = ALLOWED_THEMES.has(req.body?.themeId) ? req.body.themeId : 'studio';
  const locationId = ALLOWED_LOCATIONS.has(req.body?.locationId) ? req.body.locationId : 'us';
  const code = requestedCode || generateRoomCode('PLAY');
  const existingWrapper = rooms.get(code);
  if (existingWrapper && String(req.headers['x-tv-token'] || '') !== existingWrapper.tvHttpToken) {
    return res.status(409).json({ error: 'Room code already in use', code: 'ROOM_EXISTS' });
  }
  const wrapper = getOrCreateRoom(code, themeId, locationId);
  if (requestedRoomName) {
    wrapper.state.roomName = requestedRoomName;
  }
  if (!wrapper.tvHttpToken) {
    wrapper.tvHttpToken = crypto.randomBytes(16).toString('hex');
  }
  if (Array.isArray(req.body?.excludeAnswers) && req.body.excludeAnswers.length > 0) {
    recordSeenAnswers(wrapper, req.body.excludeAnswers.slice(-150));
  }
  wrapper.lastActivityAt = Date.now();
  const joinUrl = `${CANONICAL_ORIGIN}/play?room=${encodeURIComponent(wrapper.state.code)}`;
  res.status(201).json({
    code: wrapper.state.code,
    roomName: wrapper.state.roomName,
    tvToken: wrapper.tvHttpToken,
    joinUrl,
    state: {
      ...wrapper.state,
      iconPuzzle: {
        ...wrapper.state.iconPuzzle,
        currentItem: redactPuzzleItem(wrapper.state.iconPuzzle.currentItem, wrapper.state.iconPuzzle.revealed, wrapper.state.iconPuzzle.showHint)
      },
      wordScramble: {
        ...wrapper.state.wordScramble,
        currentItem: redactPuzzleItem(wrapper.state.wordScramble.currentItem, wrapper.state.wordScramble.revealed, wrapper.state.wordScramble.showHint)
      },
      gkMath: {
        ...wrapper.state.gkMath,
        question: redactGkQuestion(wrapper.state.gkMath.question, wrapper.state.gkMath.revealed, wrapper.state.gkMath.showHint)
      },
      vault: {
        ...wrapper.state.vault,
        targetCode: wrapper.state.vault.unlocked ? wrapper.state.vault.targetCode : '****'
      }
    },
    serverTime: Date.now()
  });
});

app.get('/api/tv/rooms/:code/state', rateLimit(180), (req, res) => {
  const code = sanitizeText(req.params.code, 20).toUpperCase();
  const wrapper = rooms.get(code);
  if (!wrapper) {
    return res.status(404).json({ error: 'Room not found', code: 'ROOM_NOT_FOUND' });
  }
  const token = String(req.headers['x-tv-token'] || '');
  const isAuthedTv = Boolean(wrapper.tvHttpToken && token === wrapper.tvHttpToken);
  wrapper.lastActivityAt = Date.now();
  const rawIconItem = redactPuzzleItem(
    wrapper.state.iconPuzzle?.currentItem,
    isAuthedTv && wrapper.state.iconPuzzle?.revealed,
    wrapper.state.iconPuzzle?.showHint
  );
  const rokuIconItem = rawIconItem
    ? {
        ...rawIconItem,
        prompt: String(rawIconItem.prompt || '').replace(
          /\{\{\s*([a-z0-9_]+)\s*\}\}/gi,
          (_, key) => key.replace(/_/g, ' ').toUpperCase()
        )
      }
    : null;
  res.json({
    state: {
      ...wrapper.state,
      iconPuzzle: {
        ...wrapper.state.iconPuzzle,
        currentItem: rokuIconItem
      },
      wordScramble: {
        ...wrapper.state.wordScramble,
        currentItem: redactPuzzleItem(
          wrapper.state.wordScramble?.currentItem,
          isAuthedTv && wrapper.state.wordScramble?.revealed,
          wrapper.state.wordScramble?.showHint
        )
      },
      gkMath: {
        ...wrapper.state.gkMath,
        question: redactGkQuestion(
          wrapper.state.gkMath?.question,
          isAuthedTv && wrapper.state.gkMath?.revealed,
          wrapper.state.gkMath?.showHint
        )
      },
      vault: {
        ...wrapper.state.vault,
        targetCode: wrapper.state.vault.unlocked ? wrapper.state.vault.targetCode : '****'
      }
    },
    serverTime: Date.now()
  });
});

app.post('/api/tv/rooms/:code/action', rateLimit(120), async (req, res) => {
  try {
    const code = sanitizeText(req.params.code, 20).toUpperCase();
    const wrapper = rooms.get(code);
    if (!wrapper) {
      return res.status(404).json({ error: 'Room not found', code: 'ROOM_NOT_FOUND' });
    }
    const token = String(req.headers['x-tv-token'] || '');
    if (!wrapper.tvHttpToken || token !== wrapper.tvHttpToken) {
      return res.status(403).json({ error: 'Invalid TV token' });
    }
    wrapper.lastActivityAt = Date.now();
    const state = wrapper.state;
    const type = String(req.body?.type || '');

    if (type === 'toggle_room_lock') {
      state.roomLocked = !state.roomLocked;
    } else if (type === 'start_game' && ALLOWED_GAMES.has(req.body?.gameId)) {
      clearRoomTimers(wrapper);
      const gameId = req.body.gameId;
      state.activeGame = gameId;
      state.roomLocked = gameId !== 'lobby';
      if (gameId === 'icon_puzzle' || gameId === 'word_scramble' || gameId === 'gk_math') {
        const defaultPack = gameId === 'gk_math' ? 'Location & World Mix' : 'regional';
        const sourceMode = ['available', 'dynamic_ai', 'custom_prompt'].includes(req.body?.sourceMode)
          ? req.body.sourceMode
          : 'available';
        if (gameId === 'gk_math') {
          wrapper.mathSeedOffset = crypto.randomInt(10, 99999);
          wrapper.scoredGkQuestions = new Set();
        }
        await applyDeckSource(wrapper, {
          gameType: gameId,
          sourceMode,
          packOrCategory: sanitizeText(req.body?.packOrCategory || defaultPack, 40),
          promptText: sanitizeText(req.body?.promptText || '', 240),
          puzzleCount: Math.max(3, Math.min(30, Number(req.body?.puzzleCount) || 10)),
          shuffle: true,
          excludeAnswers: Array.isArray(req.body?.excludeAnswers) ? req.body.excludeAnswers : []
        });
      } else if (gameId === 'buzzer') {
        armBuzzerForRound(state);
      } else if (gameId === 'tambola') {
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
      }
    } else if (type === 'icon_next' || type === 'icon_prev') {
      const len = Math.max(1, wrapper.iconDeck.length);
      if (type === 'icon_next' && state.iconPuzzle.index >= len - 1) {
        await applyDeckSource(wrapper, {
          gameType: 'icon_puzzle',
          sourceMode: state.iconPuzzle.sourceMode || 'available',
          packOrCategory: state.iconPuzzle.deckId || 'regional',
          puzzleCount: len,
          shuffle: true
        });
      } else {
        const nextIdx = type === 'icon_next' ? Math.min(len - 1, state.iconPuzzle.index + 1) : Math.max(0, state.iconPuzzle.index - 1);
        state.iconPuzzle.index = nextIdx;
        state.iconPuzzle.currentItem = wrapper.iconDeck[nextIdx] || null;
        state.iconPuzzle.revealed = false;
        state.iconPuzzle.showHint = false;
        state.iconPuzzle.solvedBy = null;
        armBuzzerForRound(state);
      }
    } else if (type === 'icon_toggle_hint') {
      state.iconPuzzle.showHint = !state.iconPuzzle.showHint;
    } else if (type === 'icon_reveal') {
      state.iconPuzzle.revealed = !state.iconPuzzle.revealed;
      if (state.iconPuzzle.revealed) state.buzzer.status = 'locked';
    } else if (type === 'scramble_next' || type === 'scramble_prev') {
      const len = Math.max(1, wrapper.scrambleDeck.length);
      if (type === 'scramble_next' && state.wordScramble.index >= len - 1) {
        await applyDeckSource(wrapper, {
          gameType: 'word_scramble',
          sourceMode: state.wordScramble.sourceMode || 'available',
          packOrCategory: state.wordScramble.deckId || 'regional',
          puzzleCount: len,
          shuffle: true
        });
      } else {
        const nextIdx = type === 'scramble_next' ? Math.min(len - 1, state.wordScramble.index + 1) : Math.max(0, state.wordScramble.index - 1);
        state.wordScramble.index = nextIdx;
        state.wordScramble.currentItem = wrapper.scrambleDeck[nextIdx] || null;
        state.wordScramble.revealed = false;
        state.wordScramble.showHint = false;
        state.wordScramble.solvedBy = null;
        armBuzzerForRound(state);
      }
    } else if (type === 'scramble_toggle_hint') {
      state.wordScramble.showHint = !state.wordScramble.showHint;
    } else if (type === 'scramble_reveal') {
      state.wordScramble.revealed = !state.wordScramble.revealed;
      if (state.wordScramble.revealed) state.buzzer.status = 'locked';
    } else if (type === 'gk_next' || type === 'gk_prev') {
      const dir = type === 'gk_next' ? 1 : -1;
      state.gkMath.index = Math.max(0, state.gkMath.index + dir);
      state.gkMath.question = pickGkQuestionForRoom(wrapper);
      state.gkMath.showHint = false;
      state.gkMath.revealed = false;
      state.gkMath.answers = {};
      state.gkMath.questionStartedAt = Date.now();
      armBuzzerForRound(state);
    } else if (type === 'gk_toggle_hint') {
      state.gkMath.showHint = !state.gkMath.showHint;
    } else if (type === 'gk_reveal') {
      state.gkMath.revealed = true;
      state.buzzer.status = 'locked';
    } else if (type === 'tambola_draw') {
      const calledSet = new Set(state.tambola.calledNumbers);
      const remaining = [];
      for (let i = 1; i <= 90; i++) if (!calledSet.has(i)) remaining.push(i);
      if (remaining.length > 0) {
        const picked = remaining[crypto.randomInt(0, remaining.length)];
        state.tambola.calledNumbers.push(picked);
        state.tambola.currentNumber = picked;
        state.tambola.lastBanner = null;
      }
    } else if (type === 'buzzer_arm') {
      armBuzzerForRound(state);
    } else if (type === 'buzzer_lock') {
      state.buzzer.status = 'locked';
      state.buzzer.entries = [];
      state.buzzer.activeResponderIndex = 0;
    } else if (type === 'award_points') {
      const target = state.players.find((p) => p.id === req.body?.playerId);
      const delta = Math.max(-500, Math.min(500, Math.round(Number(req.body?.delta) || 0)));
      if (target) target.score = Math.max(0, target.score + delta);
    } else {
      return res.status(400).json({ error: 'Unsupported action type' });
    }

    broadcastRoom(wrapper, { kind: 'tv_http_action', action: type });
    res.json({ ok: true, state: wrapper.state, serverTime: Date.now() });
  } catch (err) {
    console.error('[tv-http] action error:', err?.message || err);
    res.status(500).json({ error: 'Failed to process TV action' });
  }
});

// ============================================================
// App Store Legal, Support & Deep-Link Routes
// ============================================================
function renderLegalPage(title, bodyHtml) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} — Wooplio</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #11161d; color: #f7f5f2; line-height: 1.65; }
    main { max-width: 780px; margin: 0 auto; padding: 48px 24px 80px; }
    a { color: #8adbb7; text-decoration: none; }
    a:hover { text-decoration: underline; }
    h1 { font-size: 2rem; margin: 0 0 8px; color: #f7f5f2; }
    h2 { font-size: 1.2rem; margin: 28px 0 8px; color: #e86c4f; }
    .meta { color: #a8b4c2; font-size: 0.92rem; margin-bottom: 28px; }
    .card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 16px; padding: 24px; margin-top: 20px; }
    nav { display: flex; gap: 18px; margin-bottom: 32px; font-size: 0.95rem; }
  </style>
</head>
<body>
  <main>
    <nav>
      <a href="https://wooplio.com">Wooplio TV Hub</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Use</a>
      <a href="/support">Support</a>
    </nav>
    <h1>${title}</h1>
    <div class="meta">Effective Date: December 29, 2026 &bull; Wooplio Smart TV Party Hub</div>
    ${bodyHtml}
  </main>
</body>
</html>`;
}

app.get('/privacy', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(
    renderLegalPage(
      'Privacy Policy',
      `<div class="card">
        <p>Wooplio is a family-friendly Smart TV and mobile party game platform. We respect your privacy and collect only the minimal transient data needed to run live multiplayer game rooms.</p>
        <h2>1. Data We Collect</h2>
        <ul>
          <li><strong>Temporary Room Data:</strong> Player display names, chosen avatars, team names, age-group selections (e.g., Kids / Adults for age-adaptive questions), and live scores are stored only in temporary server memory while a game room is active and are automatically deleted shortly after the room closes.</li>
          <li><strong>Local Device Storage:</strong> Your device stores a list of recently played puzzle identifiers locally so future game nights avoid repeating puzzles, plus optional theme/audio preferences.</li>
          <li><strong>Optional Host Sign-In / API Keys:</strong> If a host chooses to connect an optional AI provider key or sign in to save session history, credentials are transmitted over HTTPS/WSS and are never sold or shared with third-party advertisers.</li>
        </ul>
        <h2>2. Children’s Privacy</h2>
        <p>Wooplio is designed for all ages (4+). Players can join a TV room using only a room code and a nickname — no account registration, email address, phone number, or precise location is required to play.</p>
        <h2>3. Tracking &amp; Advertising</h2>
        <p>Wooplio does <strong>not</strong> use third-party advertising SDKs, cross-app tracking, or behavioral profiling.</p>
        <h2>4. Contact</h2>
        <p>Questions or data deletion requests? Visit <a href="/support">Wooplio Support</a> or email <a href="mailto:support@wooplio.com">support@wooplio.com</a>.</p>
      </div>`
    )
  );
});

app.get('/terms', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(
    renderLegalPage(
      'Terms of Use',
      `<div class="card">
        <p>By using the Wooplio web, mobile, or Smart TV applications ("Wooplio"), you agree to these Terms of Use.</p>
        <h2>1. Acceptable Use</h2>
        <p>Wooplio is provided for personal, family, classroom, and social entertainment. You agree not to abuse, disrupt, reverse-engineer, or overload Wooplio’s multiplayer servers or APIs.</p>
        <h2>2. Game Content</h2>
        <p>Trivia, puzzles, word games, and AI-generated prompts are provided for entertainment purposes "as is" without warranty of uninterrupted availability.</p>
        <h2>3. Contact</h2>
        <p>For questions regarding these terms, contact <a href="mailto:support@wooplio.com">support@wooplio.com</a>.</p>
      </div>`
    )
  );
});

app.get('/support', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(
    renderLegalPage(
      'Wooplio Support',
      `<div class="card">
        <h2>How to Play</h2>
        <ol>
          <li>Open <strong>Wooplio TV</strong> on your Apple TV, Android TV, Fire TV, Roku TV, or TV browser at <a href="https://wooplio.com">wooplio.com</a>.</li>
          <li>On any phone or tablet, open the <strong>Wooplio</strong> app or scan the QR code on your TV screen (or visit <a href="https://wooplio.app/play">wooplio.app/play</a>).</li>
          <li>Enter the 4-digit room code shown on your TV, pick a nickname and avatar, and tap <strong>Join Room</strong>.</li>
        </ol>
        <h2>Troubleshooting</h2>
        <ul>
          <li><strong>Can’t find the room?</strong> Confirm the TV screen is open and the room code matches (for example, <code>PLAY-1234</code>).</li>
          <li><strong>Room Locked?</strong> Rooms lock automatically when a round starts; players can join again as soon as the host returns to the Lobby.</li>
          <li><strong>Audio on TV:</strong> Press any button on your TV remote or click the sound toggle in the top bar to enable game sound effects.</li>
        </ul>
        <h2>Contact Us</h2>
        <p>Need help or want to report a bug? Email us at <a href="mailto:support@wooplio.com">support@wooplio.com</a>.</p>
      </div>`
    )
  );
});

app.get('/.well-known/apple-app-site-association', (req, res) => {
  const teamId = (process.env.APPLE_TEAM_ID || 'TEAMID').trim();
  res.setHeader('Content-Type', 'application/json');
  res.json({
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.com.wooplio.app`],
          components: [
            { '/': '/play', comment: 'Join Wooplio game room via QR code' },
            { '/': '/play/*', comment: 'Join Wooplio game room via deep link' },
            { '/': '/host', comment: 'Mobile Host Remote pairing' }
          ]
        }
      ]
    }
  });
});

app.get('/.well-known/assetlinks.json', (req, res) => {
  const sha256 = (process.env.ANDROID_APP_SHA256 || '').trim();
  res.setHeader('Content-Type', 'application/json');
  res.json([
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'com.wooplio.app',
        sha256_cert_fingerprints: sha256 ? [sha256] : []
      }
    }
  ]);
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
    maxAge: '7d'
  })
);
app.use(
  '/backgrounds',
  express.static(path.join(distDir, 'backgrounds'), {
    maxAge: '7d'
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

function isAllowedWsOrigin(origin) {
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'capacitor:' || parsed.protocol === 'ionic:') {
      return parsed.hostname.toLowerCase() === 'localhost';
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'wooplio.com' ||
      host === 'www.wooplio.com' ||
      host === 'wooplio.app' ||
      host === 'www.wooplio.app' ||
      host === 'wooplio-tv.cloud.run' ||
      host.endsWith('.run.app') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]' ||
      host === '::1'
    );
  } catch {
    return false;
  }
}

const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 64 * 1024,
  verifyClient: (info, cb) => {
    const origin = info.origin || info.req?.headers?.origin || '';
    if (isAllowedWsOrigin(origin)) {
      cb(true);
    } else {
      cb(false, 403, 'Forbidden origin');
    }
  }
});

/**
 * Resolves an active room by either exact room code (e.g. PLAY-7459)
 * or case-insensitive custom roomName (e.g. "Friday Movie Night").
 */
function resolveRoomByCodeOrName(input) {
  const clean = sanitizeText(input, 48).replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();
  if (rooms.has(upper)) return rooms.get(upper);
  const lower = clean.toLowerCase();
  const matches = [];
  for (const wrapper of rooms.values()) {
    const name = String(wrapper.state.roomName || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (name && name === lower) matches.push(wrapper);
  }
  // Ambiguous names must never silently pick a room (prevents cross-household joins / host hijack).
  if (matches.length !== 1) return null;
  return matches[0];
}

/**
 * Validates and caps player profile avatar URLs (either a compressed JPEG/WebP/PNG
 * data URI <= 24 KB or an allowed local `/images/` path). Never allows arbitrary
 * external hotlinks or scriptable SVG payloads from untrusted clients.
 */
function sanitizeAvatarUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 24_000) return '';
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (!trimmed.includes('..') && /^\/images\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp|gif)$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

// 30s WebSocket ping/pong heartbeat to detect half-open / dead connections
const wsHeartbeatInterval = setInterval(() => {
  for (const client of wss.clients) {
    if (client.isAlive === false) {
      client.terminate();
      continue;
    }
    client.isAlive = false;
    try {
      client.ping();
    } catch {
      client.terminate();
    }
  }
}, 30_000);
wsHeartbeatInterval.unref();

// 60s lifecycle sweeper for idle empty rooms (>30m), expired scheduledInvites, and stale rateBucket entries
const lifecycleSweeperInterval = setInterval(() => {
  const now = Date.now();
  for (const [code, wrapper] of rooms.entries()) {
    if (wrapper.sockets.size === 0 && now - wrapper.lastActivityAt > IDLE_ROOM_TTL_MS) {
      evictRoom(code, wrapper);
    }
  }
  for (const [code, invite] of scheduledInvites.entries()) {
    if (Date.parse(invite.expiresAt) <= now) {
      scheduledInvites.delete(code);
    }
  }
  for (const [ip, timestamps] of rateBucket.entries()) {
    const fresh = timestamps.filter((t) => now - t < 60_000);
    if (fresh.length === 0) {
      rateBucket.delete(ip);
    } else if (fresh.length !== timestamps.length) {
      rateBucket.set(ip, fresh);
    }
  }
}, 60_000);
lifecycleSweeperInterval.unref();

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws._role = 'guest';
  ws._isHostRemote = false;
  ws._playerId = null;

  let currentRoom = null;
  let clientRole = 'guest';
  let playerId = null;
  let msgCount = 0;
  let windowStart = Date.now();

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('error', (err) => {
    console.error('[ws] socket error:', err?.message || err);
  });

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
    try {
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
        const requestedRoomName = sanitizeText(msg.roomName, 36);
        if (requestedRoomName) {
          wrapper.state.roomName = requestedRoomName;
        }
        if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
        currentRoom = wrapper;
        clientRole = 'host';
        ws._role = 'host';
        wrapper.lastActivityAt = Date.now();
        wrapper.sockets.add(ws);
        if (Array.isArray(msg.excludeAnswers) && msg.excludeAnswers.length > 0) {
          recordSeenAnswers(wrapper, msg.excludeAnswers);
        }
        ws.send(JSON.stringify({ type: 'attached', role: 'host', code: wrapper.state.code }));
        broadcastRoom(wrapper);
        return;
      }

      // Mobile Host Remote claims an active TV room (Dual-Role or Referee-Only) + optional volatile RAM AI config
      if (msg.type === 'host_claim_room') {
        const lookup = sanitizeText(msg.code || msg.roomName, 48);
        if (!lookup) {
          ws.send(JSON.stringify({ type: 'error', message: 'Enter the TV room name or code to claim Host Remote.' }));
          return;
        }
        const wrapper = resolveRoomByCodeOrName(lookup);
        if (!wrapper) {
          ws.send(
            JSON.stringify({
              type: 'error',
              code: 'ROOM_NOT_FOUND',
              message: 'Room not found — check the room name or code on your TV.'
            })
          );
          return;
        }
        wrapper.lastActivityAt = Date.now();
        if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
        currentRoom = wrapper;

        // Never inherit another socket's volatile AI key
        if (wrapper.aiConfigOwnerWs && wrapper.aiConfigOwnerWs !== ws) {
          wrapper.aiConfig = null;
          wrapper.aiConfigOwnerWs = null;
        }
        if (wrapper.hostRemoteWs && wrapper.hostRemoteWs !== ws) {
          wrapper.hostRemoteWs._isHostRemote = false;
        }

        wrapper.hostRemoteWs = ws;
        ws._isHostRemote = true;
        wrapper.sockets.add(ws);
        if (Array.isArray(msg.excludeAnswers) && msg.excludeAnswers.length > 0) {
          recordSeenAnswers(wrapper, msg.excludeAnswers);
        }

        const hostName = sanitizeText(msg.hostName, 40) || 'Mobile Host';
        const refereeOnly = Boolean(msg.refereeOnly);
        if (msg.aiConfig !== undefined) {
          wrapper.aiConfig = sanitizeAiConfig(msg.aiConfig);
          wrapper.aiConfigOwnerWs = wrapper.aiConfig ? ws : null;
        }

        wrapper.state.hostRemote = {
          active: true,
          hostName,
          refereeOnly,
          aiProvider: wrapper.aiConfig ? wrapper.aiConfig.provider : null
        };

        ws.send(
          JSON.stringify({
            type: 'host_claimed',
            code: wrapper.state.code,
            aiProvider: wrapper.state.hostRemote.aiProvider
          })
        );
        broadcastRoom(wrapper, { kind: 'host_paired', hostName, aiProvider: wrapper.state.hostRemote.aiProvider });
        return;
      }

      if (msg.type === 'host_set_ai_config' && currentRoom && (clientRole === 'host' || ws === currentRoom.hostRemoteWs)) {
        currentRoom.lastActivityAt = Date.now();
        currentRoom.aiConfig = sanitizeAiConfig(msg.aiConfig);
        currentRoom.aiConfigOwnerWs = currentRoom.aiConfig ? ws : null;
        currentRoom.state.hostRemote = {
          ...currentRoom.state.hostRemote,
          aiProvider: currentRoom.aiConfig ? currentRoom.aiConfig.provider : null
        };
        broadcastRoom(currentRoom, {
          kind: 'ai_config_updated',
          aiProvider: currentRoom.state.hostRemote.aiProvider
        });
        return;
      }

      if (msg.type === 'host_release_remote' && currentRoom && (clientRole === 'host' || ws === currentRoom.hostRemoteWs)) {
        currentRoom.lastActivityAt = Date.now();
        if (currentRoom.hostRemoteWs) {
          currentRoom.hostRemoteWs._isHostRemote = false;
        }
        ws._isHostRemote = false;
        currentRoom.aiConfig = null;
        currentRoom.aiConfigOwnerWs = null;
        currentRoom.hostRemoteWs = null;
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
        const lookup = sanitizeText(msg.code || msg.roomName, 48);
        if (!lookup) {
          ws.send(JSON.stringify({ type: 'error', message: 'Please enter a valid room name or code.' }));
          return;
        }
        const wrapper = resolveRoomByCodeOrName(lookup);
        if (!wrapper) {
          ws.send(
            JSON.stringify({
              type: 'error',
              code: 'ROOM_NOT_FOUND',
              message: 'Room not found — check the room name or code on your TV.'
            })
          );
          return;
        }
        wrapper.lastActivityAt = Date.now();
        const name = sanitizeText(msg.name, 40) || `Player ${wrapper.state.players.length + 1}`;
        const requestedId = sanitizeText(msg.playerId, 40);
        const providedToken = typeof msg.playerToken === 'string' ? msg.playerToken.trim() : '';

        let existing = requestedId ? wrapper.state.players.find((p) => p.id === requestedId) : null;
        if (!existing) {
          existing = wrapper.state.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
        }

        // Prevent duplicate-name takeover of a currently connected player unless playerToken matches
        if (existing) {
          const expectedToken = wrapper.playerTokens.get(existing.id);
          const tokenMatches = Boolean(providedToken && expectedToken && providedToken === expectedToken);
          if (existing.connected && !tokenMatches) {
            ws.send(
              JSON.stringify({
                type: 'error',
                code: 'NAME_TAKEN',
                message: 'That player name is already active in this room. Choose another name.'
              })
            );
            return;
          }
          const nameCollision = wrapper.state.players.some(
            (p) => p.id !== existing.id && p.connected && p.name.toLowerCase() === name.toLowerCase()
          );
          if (nameCollision) {
            ws.send(
              JSON.stringify({
                type: 'error',
                code: 'NAME_TAKEN',
                message: 'That player name is already active in this room. Choose another name.'
              })
            );
            return;
          }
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
          ws.send(
            JSON.stringify({
              type: 'error',
              code: 'ROOM_FULL',
              message: 'Room is full (100 players max).'
            })
          );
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
        const avatar = sanitizeText(msg.avatar, 24) || 'space-explorer';
        const avatarUrl = sanitizeAvatarUrl(msg.avatarUrl);
        const buzzerSound = ALLOWED_SOUNDS.has(msg.buzzerSound) ? msg.buzzerSound : 'ding';
        const rttMs = Math.max(0, Math.min(2000, Math.round(Number(msg.rttMs) || 35)));

        if (currentRoom && currentRoom !== wrapper) currentRoom.sockets.delete(ws);
        currentRoom = wrapper;
        clientRole = 'player';
        ws._role = 'player';
        wrapper.sockets.add(ws);

        let playerToken;
        if (existing) {
          const expectedToken = wrapper.playerTokens.get(existing.id);
          const tokenMatches = Boolean(providedToken && expectedToken && providedToken === expectedToken);
          playerToken = tokenMatches ? expectedToken : crypto.randomBytes(16).toString('hex');
          existing.connected = true;
          existing.name = name;
          existing.isTeam = isTeam;
          existing.members = members;
          existing.ageGroups = safeAgeGroups;
          existing.avatar = avatar;
          if (avatarUrl) existing.avatarUrl = avatarUrl;
          else delete existing.avatarUrl;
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
          playerToken = crypto.randomBytes(16).toString('hex');
          const color = PLAYER_COLORS[wrapper.state.players.length % PLAYER_COLORS.length];
          const tickets = generateTambolaTickets(wrapper.state.tambola.ticketsPerPlayer || 1);
          wrapper.state.players.push({
            id: playerId,
            name,
            isTeam,
            members,
            ageGroups: safeAgeGroups,
            avatar,
            ...(avatarUrl ? { avatarUrl } : {}),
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

        ws._playerId = playerId;
        wrapper.playerTokens.set(playerId, playerToken);
        wrapper.playerSockets.set(playerId, ws);

        assignVaultClues(wrapper);
        ws.send(
          JSON.stringify({
            type: 'attached',
            role: 'player',
            code: wrapper.state.code,
            playerId,
            playerToken
          })
        );
        broadcastRoom(wrapper, { kind: 'player_joined', playerName: name });
        return;
      }

      if (!currentRoom) return;
      currentRoom.lastActivityAt = Date.now();
      const state = currentRoom.state;

      if (msg.type === 'update_rtt' && playerId) {
        const p = state.players.find((x) => x.id === playerId);
        if (p) p.rttMs = Math.max(0, Math.min(2000, Math.round(Number(msg.rttMs) || p.rttMs)));
        return;
      }

      // ============================================================
      // Host Actions (TV Host OR Paired Mobile Host Remote)
      // ============================================================
      if (clientRole === 'host' || ws === currentRoom.hostRemoteWs) {
        if (msg.type === 'set_room_name') {
          const nextName = sanitizeText(msg.roomName, 36).replace(/\s+/g, ' ').trim();
          if (nextName) {
            state.roomName = nextName;
            broadcastRoom(currentRoom, { kind: 'room_name_changed', roomName: nextName });
          }
          return;
        }

        if (msg.type === 'set_theme' && ALLOWED_THEMES.has(msg.themeId)) {
          state.themeId = msg.themeId;
          broadcastRoom(currentRoom, { kind: 'theme_changed', themeId: msg.themeId });
          return;
        }

        if (msg.type === 'set_location' && ALLOWED_LOCATIONS.has(msg.locationId)) {
          state.locationId = msg.locationId;
          // Only refresh the currently active game's deck if the host changes location mid-game
          // (never fire 3 AI calls / burn 30 unseen cards into seenAnswers while sitting in the lobby).
          if (state.activeGame === 'icon_puzzle' && state.iconPuzzle.sourceMode === 'available' && state.iconPuzzle.deckId === 'regional') {
            await applyDeckSource(currentRoom, {
              gameType: 'icon_puzzle',
              sourceMode: 'available',
              packOrCategory: 'regional',
              puzzleCount: state.iconPuzzle.totalItems || 10,
              aiConfig: currentRoom.aiConfig || null,
              shuffle: true
            });
          } else if (state.activeGame === 'word_scramble' && state.wordScramble.sourceMode === 'available' && state.wordScramble.deckId === 'regional') {
            await applyDeckSource(currentRoom, {
              gameType: 'word_scramble',
              sourceMode: 'available',
              packOrCategory: 'regional',
              puzzleCount: state.wordScramble.totalItems || 10,
              aiConfig: currentRoom.aiConfig || null,
              shuffle: true
            });
          } else if (state.activeGame === 'gk_math' && state.gkMath.sourceMode === 'available') {
            await applyDeckSource(currentRoom, {
              gameType: 'gk_math',
              sourceMode: 'available',
              packOrCategory: state.gkMath.category || 'Location & World Mix',
              puzzleCount: 10,
              aiConfig: currentRoom.aiConfig || null,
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

          if (!['buzzer', 'icon_puzzle', 'word_scramble', 'gk_math'].includes(gameId)) {
            resetBuzzerState(currentRoom);
          }

          if (gameId === 'gk_math') {
            currentRoom.mathSeedOffset = crypto.randomInt(10, 99999);
            currentRoom.scoredGkQuestions = new Set();
          }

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
              shuffle: msg.shuffle !== false,
              excludeAnswers: Array.isArray(msg.excludeAnswers) ? msg.excludeAnswers : []
            });
          } else if (gameId === 'buzzer') {
            resetBuzzerState(currentRoom);
          } else if (gameId === 'reflex') {
            state.reflex.phase = 'idle';
            state.reflex.results = [];
            state.reflex.fakeoutLabel = null;
          } else if (gameId === 'memory') {
            const gridSize = [3, 4, 5].includes(msg.gridSize) ? msg.gridSize : state.memory.gridSize || 3;
            const tiles = gridSize === 5 ? 8 : gridSize === 4 ? 6 : 4;
            state.memory.round += 1;
            state.memory.gridSize = gridSize;
            state.memory.pattern = generateMemoryPattern(gridSize, tiles);
            state.memory.phase = 'memorize';
            state.memory.submissions = {};
            state.memory.startedAt = null;
            currentRoom.memoryTimer = setTimeout(() => {
              state.memory.phase = 'recall';
              state.memory.startedAt = Date.now();
              broadcastRoom(currentRoom, { kind: 'memory_recall' });
            }, 3200);
          } else if (gameId === 'tambola') {
            const count = Math.max(1, Math.min(3, Number(msg.ticketsPerPlayer) || state.tambola.ticketsPerPlayer || 1));
            state.tambola.ticketsPerPlayer = count;
            state.tambola.calledNumbers = [];
            state.tambola.currentNumber = null;
            state.tambola.autoCall = false;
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
          } else if (gameId === 'treasure') {
            const desiredClues = Math.max(3, Math.min(8, Number(msg.puzzleCount) || 5));
            const hunt = generateRandomizedTreasureHunt(desiredClues, sanitizeText(msg.promptText, 120));
            state.treasure.clues = hunt.clues;
            state.treasure.title = hunt.title;
            state.treasure.venue = hunt.venue;
            state.treasure.active = true;
            state.treasure.winnerName = null;
            state.players.forEach((p) => {
              p.treasureStep = 0;
            });
          }

          broadcastRoom(currentRoom, { kind: 'game_started', gameId });
          return;
        }

        if (msg.type === 'select_game' && ALLOWED_GAMES.has(msg.gameId)) {
          clearRoomTimers(currentRoom);
          state.activeGame = msg.gameId;
          state.roomLocked = msg.gameId !== 'lobby';

          if (!['buzzer', 'icon_puzzle', 'word_scramble', 'gk_math'].includes(msg.gameId)) {
            resetBuzzerState(currentRoom);
          }

          if (msg.gameId === 'buzzer') {
            resetBuzzerState(currentRoom);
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
          if (gameType === 'gk_math') {
            currentRoom.mathSeedOffset = crypto.randomInt(10, 99999);
            currentRoom.scoredGkQuestions = new Set();
          }
          await applyDeckSource(currentRoom, {
            gameType,
            sourceMode,
            packOrCategory: sanitizeText(msg.packOrCategory, 40),
            promptText: sanitizeText(msg.promptText, 240),
            puzzleCount: Number(msg.puzzleCount) || 10,
            apiKey: typeof msg.apiKey === 'string' ? msg.apiKey.trim().slice(0, 120) : '',
            aiConfig: sanitizeAiConfig(msg.aiConfig) || currentRoom.aiConfig || null,
            shuffle: Boolean(msg.shuffle),
            excludeAnswers: Array.isArray(msg.excludeAnswers) ? msg.excludeAnswers : []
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
          if (currentRoom.arbitrationTimer) {
            clearTimeout(currentRoom.arbitrationTimer);
            currentRoom.arbitrationTimer = null;
          }
          armBuzzerForRound(state);
          if (typeof msg.questionLabel === 'string') {
            state.buzzer.questionLabel = sanitizeText(msg.questionLabel, 120) || 'Buzz in first!';
          }
          broadcastRoom(currentRoom, { kind: 'buzzer_armed' });
          return;
        }

        if (msg.type === 'buzzer_lock') {
          if (currentRoom.arbitrationTimer) {
            clearTimeout(currentRoom.arbitrationTimer);
            currentRoom.arbitrationTimer = null;
          }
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
          const len = Math.max(1, currentRoom.iconDeck.length);
          if (msg.type === 'icon_next') {
            if (state.iconPuzzle.index + 1 >= len) {
              await applyDeckSource(currentRoom, {
                gameType: 'icon_puzzle',
                sourceMode: state.iconPuzzle.sourceMode || 'available',
                packOrCategory: state.iconPuzzle.deckId || 'regional',
                promptText: state.iconPuzzle.customPrompt || '',
                puzzleCount: state.iconPuzzle.totalItems || 10,
                aiConfig: currentRoom.aiConfig || null,
                shuffle: true
              });
              broadcastRoom(currentRoom, { kind: 'deck_refreshed', gameType: 'icon_puzzle' });
              return;
            }
            state.iconPuzzle.index += 1;
          } else {
            state.iconPuzzle.index = Math.max(0, state.iconPuzzle.index - 1);
          }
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
          if (state.iconPuzzle.revealed) {
            if (currentRoom.arbitrationTimer) {
              clearTimeout(currentRoom.arbitrationTimer);
              currentRoom.arbitrationTimer = null;
            }
            state.buzzer.status = 'locked';
          }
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
          const len = Math.max(1, currentRoom.scrambleDeck.length);
          if (msg.type === 'scramble_next') {
            if (state.wordScramble.index + 1 >= len) {
              await applyDeckSource(currentRoom, {
                gameType: 'word_scramble',
                sourceMode: state.wordScramble.sourceMode || 'available',
                packOrCategory: state.wordScramble.deckId || 'regional',
                promptText: state.wordScramble.customPrompt || '',
                puzzleCount: state.wordScramble.totalItems || 10,
                aiConfig: currentRoom.aiConfig || null,
                shuffle: true
              });
              broadcastRoom(currentRoom, { kind: 'deck_refreshed', gameType: 'word_scramble' });
              return;
            }
            state.wordScramble.index += 1;
          } else {
            state.wordScramble.index = Math.max(0, state.wordScramble.index - 1);
          }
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
          if (state.wordScramble.revealed) {
            if (currentRoom.arbitrationTimer) {
              clearTimeout(currentRoom.arbitrationTimer);
              currentRoom.arbitrationTimer = null;
            }
            state.buzzer.status = 'locked';
          }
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
          drawNextTambolaBall(currentRoom);
          return;
        }

        if (msg.type === 'tambola_toggle_auto') {
          const nextAuto = typeof msg.enabled === 'boolean' ? msg.enabled : !state.tambola.autoCall;
          if (currentRoom.tambolaTimer) {
            clearInterval(currentRoom.tambolaTimer);
            currentRoom.tambolaTimer = null;
          }
          if (nextAuto && !state.tambola.claims.fullHouse && state.tambola.calledNumbers.length < 90) {
            state.tambola.autoCall = true;
            currentRoom.tambolaTimer = setInterval(() => {
              drawNextTambolaBall(currentRoom);
            }, 5500);
          } else {
            state.tambola.autoCall = false;
          }
          broadcastRoom(currentRoom, { kind: 'tambola_auto_changed', autoCall: state.tambola.autoCall });
          return;
        }

        if (msg.type === 'tambola_reset') {
          if (currentRoom.tambolaTimer) {
            clearInterval(currentRoom.tambolaTimer);
            currentRoom.tambolaTimer = null;
          }
          state.tambola.autoCall = false;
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
          currentRoom.mathSeedOffset = crypto.randomInt(10, 99999);
          if (mode !== 'math') {
            // Avoid repeating Q#1 when switching back to GK/Mixed: advance past already-shown index or fetch fresh unseen deck
            const nextIdx = state.gkMath.index + 1;
            if (nextIdx >= Math.max(1, currentRoom.gkDeck.length)) {
              await applyDeckSource(currentRoom, {
                gameType: 'gk_math',
                sourceMode: state.gkMath.sourceMode || 'available',
                packOrCategory: state.gkMath.category || 'Location & World Mix',
                promptText: state.gkMath.customPrompt || '',
                puzzleCount: Math.max(6, currentRoom.gkDeck.length || 10),
                aiConfig: currentRoom.aiConfig || null,
                shuffle: true
              });
              state.gkMath.mode = mode;
              state.gkMath.question = pickGkQuestionForRoom(currentRoom);
            } else {
              state.gkMath.index = nextIdx;
              state.gkMath.question = pickGkQuestionForRoom(currentRoom);
            }
          } else {
            state.gkMath.index = 0;
            state.gkMath.question = pickGkQuestionForRoom(currentRoom);
          }
          state.gkMath.showHint = false;
          state.gkMath.revealed = false;
          state.gkMath.answers = {};
          state.gkMath.questionStartedAt = Date.now();
          armBuzzerForRound(state);
          broadcastRoom(currentRoom);
          return;
        }

        if (msg.type === 'gk_next' || msg.type === 'gk_prev') {
          if (msg.type === 'gk_next') {
            const nextIdx = state.gkMath.index + 1;
            if (state.gkMath.mode !== 'math' && nextIdx >= Math.max(1, currentRoom.gkDeck.length)) {
              const savedMode = state.gkMath.mode;
              await applyDeckSource(currentRoom, {
                gameType: 'gk_math',
                sourceMode: state.gkMath.sourceMode || 'available',
                packOrCategory: state.gkMath.category || 'Location & World Mix',
                promptText: state.gkMath.customPrompt || '',
                puzzleCount: Math.max(6, currentRoom.gkDeck.length || 10),
                aiConfig: currentRoom.aiConfig || null,
                shuffle: true
              });
              state.gkMath.mode = savedMode;
              state.gkMath.question = pickGkQuestionForRoom(currentRoom);
              broadcastRoom(currentRoom, { kind: 'deck_refreshed', gameType: 'gk_math' });
              return;
            }
            state.gkMath.index = nextIdx;
          } else {
            state.gkMath.index = Math.max(0, state.gkMath.index - 1);
          }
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
          if (currentRoom.arbitrationTimer) {
            clearTimeout(currentRoom.arbitrationTimer);
            currentRoom.arbitrationTimer = null;
          }
          state.buzzer.status = 'locked';
          broadcastRoom(currentRoom, { kind: 'gk_revealed' });
          return;
        }

        // ---- MEMORY CLASH ----
        if (msg.type === 'memory_start') {
          if (currentRoom.memoryTimer) {
            clearTimeout(currentRoom.memoryTimer);
            currentRoom.memoryTimer = null;
          }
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
          if (currentRoom.memoryTimer) {
            clearTimeout(currentRoom.memoryTimer);
            currentRoom.memoryTimer = null;
          }
          state.memory.phase = 'reveal';
          broadcastRoom(currentRoom);
          return;
        }

        // ---- WORD RUSH ----
        if (msg.type === 'word_rush_start') {
          if (currentRoom.wordRushTimer) {
            clearTimeout(currentRoom.wordRushTimer);
            currentRoom.wordRushTimer = null;
          }
          if (!currentRoom.usedWordRushIndices) currentRoom.usedWordRushIndices = new Set();
          const availableIndices = WORD_RUSH_ROUNDS.map((_, i) => i).filter(
            (i) => !currentRoom.usedWordRushIndices.has(i)
          );
          let round;
          if (availableIndices.length > 0) {
            const pickedIdx = availableIndices[crypto.randomInt(0, availableIndices.length)];
            currentRoom.usedWordRushIndices.add(pickedIdx);
            round = WORD_RUSH_ROUNDS[pickedIdx];
          } else {
            round = generateDynamicWordRack();
          }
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
          const validClues = msg.clues.filter((c) => c && typeof c === 'object').slice(0, 10);
          if (validClues.length === 0) {
            ws.send(JSON.stringify({ type: 'error', message: 'At least one valid clue is required to launch.' }));
            return;
          }
          clearRoomTimers(currentRoom);
          resetBuzzerState(currentRoom);
          state.activeGame = 'treasure';
          state.roomLocked = true;
          state.treasure.title = sanitizeText(msg.title, 100) || 'Treasure Hunt';
          state.treasure.venue = sanitizeText(msg.venue, 40) || 'home';
          state.treasure.clues = validClues.map((c, idx) => ({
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
        const nowMs = Date.now();
        const lockoutUntil = currentRoom.playerLockouts.get(player.id) || 0;
        if (nowMs < lockoutUntil) {
          ws.send(JSON.stringify({ type: 'early_buzz_penalty', lockoutMs: lockoutUntil - nowMs }));
          return;
        }
        if (state.buzzer.status === 'locked') {
          if (state.buzzer.earlyLockoutEnabled) {
            currentRoom.playerLockouts.set(player.id, nowMs + 1500);
            ws.send(JSON.stringify({ type: 'early_buzz_penalty', lockoutMs: 1500 }));
          }
          return;
        }
        if (state.buzzer.status !== 'armed' && state.buzzer.status !== 'arbitrating') return;
        if (state.buzzer.entries.some((e) => e.playerId === player.id)) return;

        const serverRecvTs = Date.now();
        const rawClientCorrected = Number(msg.correctedTs) || serverRecvTs;
        const maxAllowance = Math.min(600, Math.max(80, player.rttMs * 1.5 + 40));
        const minAllowedTs = Math.max(serverRecvTs - maxAllowance, state.buzzer.armedAt || 0);
        const clampedTs = Math.max(minAllowedTs, Math.min(serverRecvTs, rawClientCorrected));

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
        (msg.type === 'scramble_guess' && state.activeGame === 'word_scramble') ||
        (msg.type === 'puzzle_guess' && (state.activeGame === 'icon_puzzle' || state.activeGame === 'word_scramble'))
      ) {
        const guess = sanitizeText(msg.guess, 80).toLowerCase();
        const deckState = state.activeGame === 'icon_puzzle' ? state.iconPuzzle : state.wordScramble;
        const item = deckState.currentItem;
        if (!item || deckState.solvedBy || deckState.revealed) return;
        const normalizedAccepted = (item.acceptedAnswers || []).map((a) => a.toLowerCase());
        if (normalizedAccepted.includes(guess) || guess === item.answer.toLowerCase()) {
          deckState.solvedBy = player.name;
          deckState.revealed = true;
          if (currentRoom.arbitrationTimer) {
            clearTimeout(currentRoom.arbitrationTimer);
            currentRoom.arbitrationTimer = null;
          }
          state.buzzer.status = 'locked';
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
          ws.send(JSON.stringify({ type: 'tambola_marked', marked: player.tambolaMarked }));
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
          if (claimType === 'fullHouse') {
            if (currentRoom.tambolaTimer) {
              clearInterval(currentRoom.tambolaTimer);
              currentRoom.tambolaTimer = null;
            }
            state.tambola.autoCall = false;
          }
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
        const isKidsPlayer = Array.isArray(player.ageGroups) && player.ageGroups.includes('kids');
        const usesKids = Boolean(msg.usesKidsVariant) && Boolean(q.kidsVariant) && isKidsPlayer;
        const correctIdx = usesKids ? q.kidsVariant.correctIndex : q.correctIndex;
        const correct = optionIndex === correctIdx;
        const timeMs = Math.max(100, Date.now() - (state.gkMath.questionStartedAt || Date.now()));
        state.gkMath.answers[player.id] = {
          optionIndex,
          correct,
          timeMs,
          usesKidsVariant: usesKids
        };
        if (!currentRoom.scoredGkQuestions) currentRoom.scoredGkQuestions = new Set();
        const scoreKey = `${q.id}:${player.id}`;
        if (correct && !currentRoom.scoredGkQuestions.has(scoreKey)) {
          currentRoom.scoredGkQuestions.add(scoreKey);
          const speedBonus = Math.max(10, Math.round((15000 - Math.min(15000, timeMs)) / 150));
          player.score += 100 + speedBonus;
        }
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'memory_submit' && state.activeGame === 'memory' && state.memory.phase === 'recall') {
        if (state.memory.submissions[player.id]) return;
        const target = state.memory.pattern;
        const maxCells = state.memory.gridSize * state.memory.gridSize;
        const rawPicked = Array.isArray(msg.cells)
          ? [...new Set(msg.cells.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < maxCells))]
          : [];
        const picked = rawPicked.slice(0, target.length).sort((a, b) => a - b);
        const matched = picked.filter((c) => target.includes(c)).length;
        const wrongCount = picked.filter((c) => !target.includes(c)).length;
        const correct = wrongCount === 0 && picked.length === target.length && matched === target.length;
        const timeMs = Math.max(150, Date.now() - (state.memory.startedAt || Date.now()));
        state.memory.submissions[player.id] = { correct, timeMs, matched };
        if (correct) {
          player.score += 120 + Math.max(10, Math.round((10000 - Math.min(10000, timeMs)) / 100));
        } else if (wrongCount === 0 && matched > 0) {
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
        if (!isValidEnglishWord(word)) {
          ws.send(JSON.stringify({ type: 'word_feedback', valid: false, word }));
          ws.send(JSON.stringify({ type: 'error', message: 'Not a recognized English word!' }));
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
        if (state.vault.endsAt && Date.now() > state.vault.endsAt) {
          ws.send(JSON.stringify({ type: 'error', message: 'Time is up! Vault is locked.' }));
          return;
        }
        const dialIndex = Number(msg.dialIndex);
        const digit = Number(msg.digit);
        if (
          Number.isInteger(dialIndex) &&
          Number.isInteger(digit) &&
          dialIndex >= 0 &&
          dialIndex < 4 &&
          digit >= 0 &&
          digit <= 9
        ) {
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
            falseStart: true,
            awardedPoints: 0
          });
          const connectedPlayers = state.players.filter((p) => p.connected);
          if (
            connectedPlayers.length > 0 &&
            connectedPlayers.every((cp) => state.reflex.results.some((r) => r.playerId === cp.id))
          ) {
            currentRoom.reflexTimers.forEach((t) => clearTimeout(t));
            currentRoom.reflexTimers = [];
            state.reflex.phase = 'resolved';
          }
          broadcastRoom(currentRoom);
          return;
        }
        if (state.reflex.phase === 'go' && state.reflex.goAt) {
          const serverNow = Date.now();
          const maxAllowance = Math.min(600, Math.round((player.rttMs || 35) / 2) + 80);
          const rawCorrected = Number(msg.correctedTs) || serverNow;
          const bounded = Math.max(serverNow - maxAllowance, Math.min(serverNow, rawCorrected));
          const clamped = Math.max(state.reflex.goAt + 60, bounded);
          const reactionMs = Math.max(60, Math.round(clamped - state.reflex.goAt));
          state.reflex.results.push({
            playerId: player.id,
            playerName: player.name,
            color: player.color,
            reactionMs,
            falseStart: false,
            awardedPoints: 0
          });
          state.reflex.results.sort((a, b) => a.reactionMs - b.reactionMs);
          if (player.fastestBuzzMs === null || reactionMs < player.fastestBuzzMs) {
            player.fastestBuzzMs = reactionMs;
          }

          // Recompute rank bonus cleanly without double-awarding +150
          const validResults = state.reflex.results.filter((r) => !r.falseStart);
          validResults.forEach((entry, rank) => {
            const desiredPts = rank === 0 ? 150 : rank === 1 ? 100 : 50;
            const prevPts = Number(entry.awardedPoints) || 0;
            if (desiredPts !== prevPts) {
              const targetPlayer = state.players.find((x) => x.id === entry.playerId);
              if (targetPlayer) {
                targetPlayer.score = Math.max(0, targetPlayer.score + (desiredPts - prevPts));
              }
              entry.awardedPoints = desiredPts;
            }
          });

          const connectedPlayers = state.players.filter((p) => p.connected);
          if (
            connectedPlayers.length > 0 &&
            connectedPlayers.every((cp) => state.reflex.results.some((r) => r.playerId === cp.id))
          ) {
            currentRoom.reflexTimers.forEach((t) => clearTimeout(t));
            currentRoom.reflexTimers = [];
            state.reflex.phase = 'resolved';
          }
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
    } catch (err) {
      console.error('[ws] message error:', err?.message || err);
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: 'error', message: 'Server error processing action.' }));
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      currentRoom.sockets.delete(ws);
      let shouldBroadcast = false;
      let releaseEvent = null;

      if (ws === currentRoom.hostRemoteWs || ws === currentRoom.aiConfigOwnerWs) {
        if (currentRoom.hostRemoteWs) {
          currentRoom.hostRemoteWs._isHostRemote = false;
        }
        currentRoom.aiConfig = null;
        currentRoom.aiConfigOwnerWs = null;
        currentRoom.hostRemoteWs = null;
        currentRoom.state.hostRemote = {
          active: false,
          hostName: '',
          refereeOnly: false,
          aiProvider: null
        };
        shouldBroadcast = true;
        releaseEvent = { kind: 'host_released' };
      }

      if (playerId && currentRoom.playerSockets.get(playerId) === ws) {
        currentRoom.playerSockets.delete(playerId);
        const p = currentRoom.state.players.find((x) => x.id === playerId);
        if (p) {
          p.connected = false;
          shouldBroadcast = true;
        }
      }

      if (shouldBroadcast) {
        broadcastRoom(currentRoom, releaseEvent);
      }
    }
  });
});

function clearRoomTimers(roomWrapper) {
  if (roomWrapper.arbitrationTimer) {
    clearTimeout(roomWrapper.arbitrationTimer);
    roomWrapper.arbitrationTimer = null;
  }
  if (roomWrapper.wordRushTimer) {
    clearTimeout(roomWrapper.wordRushTimer);
    roomWrapper.wordRushTimer = null;
  }
  if (roomWrapper.state?.wordRush) {
    roomWrapper.state.wordRush.active = false;
  }
  if (roomWrapper.memoryTimer) {
    clearTimeout(roomWrapper.memoryTimer);
    roomWrapper.memoryTimer = null;
  }
  if (roomWrapper.tambolaTimer) {
    clearInterval(roomWrapper.tambolaTimer);
    roomWrapper.tambolaTimer = null;
  }
  if (roomWrapper.state?.tambola) {
    roomWrapper.state.tambola.autoCall = false;
  }
  roomWrapper.reflexTimers.forEach((t) => clearTimeout(t));
  roomWrapper.reflexTimers = [];
}

server.listen(PORT, HOST, () => {
  console.log(`Wooplio Game Hub listening at http://localhost:${PORT}`);
});
