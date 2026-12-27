import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';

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

// Security headers for production hardening
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Simple sliding-window rate limiter for API writes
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

// ============================================================
// Curated Server Content Mirror (Authoritative Validation)
// ============================================================
const ALLOWED_THEMES = new Set([
  'new_year',
  'diwali',
  'christmas',
  'halloween',
  'valentine',
  'thanksgiving'
]);

const ALLOWED_AGE_GROUPS = new Set(['little', 'kids', 'teens', 'adults', 'seniors']);
const ALLOWED_SOUNDS = new Set(['airhorn', 'bell', 'laser', 'ding', 'fanfare']);
const ALLOWED_GAMES = new Set([
  'lobby',
  'buzzer',
  'emoji_word',
  'tambola',
  'gk_math',
  'memory',
  'word_rush',
  'vault',
  'reflex',
  'treasure'
]);

const PLAYER_COLORS = [
  '#f43f5e',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#a855f7',
  '#06b6d4',
  '#ec4899',
  '#84cc16'
];

const EMOJI_WORD_ITEMS = [
  {
    id: 'ew-1',
    kind: 'emoji_clue',
    themeTags: ['new_year', 'diwali', 'thanksgiving'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '☀️  +  🌻',
    hint: 'A bright tall yellow flower',
    kidsHint: 'Starts with SUN...',
    answer: 'SUNFLOWER',
    acceptedAnswers: ['sunflower', 'sun flower']
  },
  {
    id: 'ew-2',
    kind: 'emoji_clue',
    themeTags: ['new_year', 'valentine', 'christmas'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '🌧️  +  🎀',
    hint: 'Seven colors in the sky after rain',
    kidsHint: 'RAIN + BOW',
    answer: 'RAINBOW',
    acceptedAnswers: ['rainbow', 'rain bow']
  },
  {
    id: 'ew-3',
    kind: 'emoji_clue',
    themeTags: ['new_year', 'diwali', 'thanksgiving'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '🧈  +  🦋',
    hint: 'A colorful winged insect',
    kidsHint: 'BUTTER + FLY',
    answer: 'BUTTERFLY',
    acceptedAnswers: ['butterfly', 'butter fly']
  },
  {
    id: 'ew-4',
    kind: 'emoji_clue',
    themeTags: ['new_year', 'diwali'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '🔥  +  WORKS',
    hint: 'Lights up the midnight sky on New Year & Diwali!',
    kidsHint: 'FIRE + WORKS',
    answer: 'FIREWORKS',
    acceptedAnswers: ['fireworks', 'firework', 'fire works']
  },
  {
    id: 'ew-5',
    kind: 'emoji_clue',
    themeTags: ['christmas', 'new_year'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '❄️  +  👨',
    hint: 'Built outside in winter with a carrot nose',
    kidsHint: 'SNOW + MAN',
    answer: 'SNOWMAN',
    acceptedAnswers: ['snowman', 'snow man']
  },
  {
    id: 'ew-6',
    kind: 'emoji_clue',
    themeTags: ['diwali', 'new_year', 'halloween'],
    roundTitle: 'Round 1 · Emoji Picture Clues (Zero Reading!)',
    prompt: '🦁  +  👑',
    hint: 'Famous animated movie about Simba',
    kidsHint: 'THE LION ...',
    answer: 'THE LION KING',
    acceptedAnswers: ['lion king', 'the lion king']
  },
  {
    id: 'ew-7',
    kind: 'scramble',
    themeTags: ['new_year', 'diwali', 'christmas'],
    roundTitle: 'Round 2 · Party & Food Scrambles',
    prompt: 'T  R  A  P  Y',
    hint: '🎉 Fun celebration',
    kidsHint: 'Starts with P, 5 letters',
    answer: 'PARTY',
    acceptedAnswers: ['party']
  },
  {
    id: 'ew-8',
    kind: 'scramble',
    themeTags: ['new_year', 'valentine', 'diwali'],
    roundTitle: 'Round 2 · Party & Food Scrambles',
    prompt: 'C  I  M  S  U',
    hint: '🎵 Dancing sound',
    kidsHint: 'Starts with M, 5 letters',
    answer: 'MUSIC',
    acceptedAnswers: ['music']
  },
  {
    id: 'ew-9',
    kind: 'scramble',
    themeTags: ['new_year', 'halloween'],
    roundTitle: 'Round 2 · Party & Food Scrambles',
    prompt: 'G  I  H  N  D  M  T  I',
    hint: '🕛 12:00 AM',
    kidsHint: 'MID + NIGHT',
    answer: 'MIDNIGHT',
    acceptedAnswers: ['midnight', 'mid night']
  },
  {
    id: 'ew-10',
    kind: 'scramble',
    themeTags: ['new_year', 'diwali', 'thanksgiving'],
    roundTitle: 'Round 2 · Party & Food Scrambles',
    prompt: 'S  A  S  O  M  A',
    hint: '🥟 Crispy triangle snack',
    kidsHint: 'SAM + OSA',
    answer: 'SAMOSA',
    acceptedAnswers: ['samosa']
  },
  {
    id: 'ew-11',
    kind: 'scramble',
    themeTags: ['diwali', 'new_year'],
    roundTitle: 'Round 2 · Party & Food Scrambles',
    prompt: 'G  O  L  A  N  R  I',
    hint: '🌺 Colorful festive floor art',
    kidsHint: 'Starts with RAN...',
    answer: 'RANGOLI',
    acceptedAnswers: ['rangoli']
  },
  {
    id: 'ew-12',
    kind: 'rebus',
    themeTags: ['new_year', 'valentine', 'diwali'],
    roundTitle: 'Round 3 · Say What You See (Visual Word Puzzle)',
    prompt: 'Look closely at how the words are arranged!',
    hint: 'A secret phrase about two people',
    kidsHint: 'JUST is between YOU and ME!',
    answer: 'JUST BETWEEN YOU AND ME',
    acceptedAnswers: ['just between you and me', 'just between you & me', 'between you and me'],
    rebusLayout: { type: 'between', left: 'YOU', center: 'JUST', right: 'ME' }
  },
  {
    id: 'ew-13',
    kind: 'rebus',
    themeTags: ['new_year', 'diwali', 'christmas'],
    roundTitle: 'Round 3 · Say What You See (Visual Word Puzzle)',
    prompt: 'Look closely at what is above and below!',
    hint: 'What you say when something makes sense',
    kidsHint: 'I is UNDER STAND!',
    answer: 'I UNDERSTAND',
    acceptedAnswers: ['i understand', 'understand'],
    rebusLayout: { type: 'stacked', top: 'STAND', bottom: 'I' }
  },
  {
    id: 'ew-14',
    kind: 'rebus',
    themeTags: ['new_year', 'thanksgiving'],
    roundTitle: 'Round 3 · Say What You See (Visual Word Puzzle)',
    prompt: 'Look at the spacing of the letters!',
    hint: 'When something stretches out for hours or years',
    kidsHint: 'Spaced out / LONG ...',
    answer: 'LONG TIME',
    acceptedAnswers: ['long time', 'spread out time', 'long time no see', 'space time'],
    rebusLayout: { type: 'spaced', word: 'TIME' }
  },
  {
    id: 'ew-15',
    kind: 'rebus',
    themeTags: ['new_year', 'valentine', 'diwali'],
    roundTitle: 'Round 3 · Say What You See (Visual Word Puzzle)',
    prompt: 'Notice the direction of the letters!',
    hint: 'A cheerful wish going top to bottom',
    kidsHint: 'HAPPY going DOWN / STAY HAPPY',
    answer: 'STAY HAPPY',
    acceptedAnswers: ['stay happy', 'happy down', 'downright happy'],
    rebusLayout: { type: 'vertical', word: 'HAPPY' }
  },
  {
    id: 'ew-16',
    kind: 'rebus',
    themeTags: ['christmas', 'halloween', 'new_year'],
    roundTitle: 'Round 3 · Say What You See (Visual Word Puzzle)',
    prompt: 'Look at where the smaller word is hiding!',
    hint: 'Creative problem-solving phrase',
    kidsHint: 'THINK is outside the BOX!',
    answer: 'THINK OUTSIDE THE BOX',
    acceptedAnswers: ['think outside the box', 'thinking outside the box'],
    rebusLayout: { type: 'inside', center: 'BOX', right: 'THINK' }
  }
];

const GK_QUESTIONS = [
  {
    id: 'gk-1',
    category: 'Regional India',
    difficulty: 'adults',
    question: 'Which ancient Indian empire built the Brihadeeswarar Temple at Thanjavur?',
    options: ['Maurya Empire', 'Chola Dynasty', 'Gupta Empire', 'Vijayanagara Empire'],
    correctIndex: 1,
    didYouKnow: 'Completed in 1010 CE under Raja Raja Chola I, its 66-meter granite tower casts no shadow on the ground at noon.',
    kidsVariant: {
      question: 'Which famous Indian festival is known as the "Festival of Lights"?',
      options: ['Holi', 'Diwali', 'Pongal', 'Baisakhi'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-2',
    category: 'World Geography',
    difficulty: 'teens',
    question: 'Which river flows through the most countries in the world?',
    options: ['Nile', 'Amazon', 'Danube', 'Mekong'],
    correctIndex: 2,
    didYouKnow: 'The Danube flows through or borders 10 European countries—more than any other river on Earth.',
    kidsVariant: {
      question: 'Which is the largest ocean on planet Earth?',
      options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-3',
    category: 'Civics & Politics',
    difficulty: 'adults',
    question: 'Which country has the longest written national constitution in the world?',
    options: ['United States', 'India', 'Brazil', 'Switzerland'],
    correctIndex: 1,
    didYouKnow: 'Adopted on November 26, 1949, the Constitution of India originally had 395 articles and 8 schedules.',
    kidsVariant: {
      question: 'What is the capital city of the United States?',
      options: ['New York', 'Washington, D.C.', 'Los Angeles', 'Chicago'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-4',
    category: 'History',
    difficulty: 'teens',
    question: 'In which year did India’s Chandrayaan-3 achieve the first soft landing near the Moon’s south pole?',
    options: ['2019', '2021', '2023', '2025'],
    correctIndex: 2,
    didYouKnow: 'On August 23, 2023, Vikram lander touched down at Shiv Shakti Point, making India the fourth nation to soft-land on the Moon.',
    kidsVariant: {
      question: 'Who was the first person to walk on the Moon?',
      options: ['Buzz Aldrin', 'Neil Armstrong', 'Yuri Gagarin', 'Kalpana Chawla'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-5',
    category: 'Regional India',
    difficulty: 'teens',
    question: 'Which Indian state has the longest coastline?',
    options: ['Maharashtra', 'Tamil Nadu', 'Gujarat', 'Andhra Pradesh'],
    correctIndex: 2,
    didYouKnow: 'Gujarat’s coastline stretches roughly 1,600 km along the Arabian Sea.',
    kidsVariant: {
      question: 'Which majestic animal is the national animal of India?',
      options: ['Asian Elephant', 'Bengal Tiger', 'Peacock', 'Snow Leopard'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-6',
    category: 'World Geography',
    difficulty: 'adults',
    question: 'Which mountain range forms the natural border between Europe and Asia?',
    options: ['Alps', 'Ural Mountains', 'Andes', 'Carpathians'],
    correctIndex: 1,
    didYouKnow: 'The Ural Mountains run roughly 2,500 km north-to-south through western Russia to Kazakhstan.',
    kidsVariant: {
      question: 'Mount Everest is part of which giant mountain range?',
      options: ['Rockies', 'Himalayas', 'Alps', 'Andes'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-7',
    category: 'Civics & Politics',
    difficulty: 'teens',
    question: 'How many permanent member nations hold veto power on the United Nations Security Council?',
    options: ['3', '5', '7', '10'],
    correctIndex: 1,
    didYouKnow: 'The five permanent members (P5) are China, France, Russia, the United Kingdom, and the United States.',
    kidsVariant: {
      question: 'How many stars appear on the flag of the United States?',
      options: ['13', '48', '50', '52'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-8',
    category: 'Science & Space',
    difficulty: 'teens',
    question: 'Which planet in our Solar System spins backward (east to west) compared to most planets?',
    options: ['Mars', 'Venus', 'Jupiter', 'Saturn'],
    correctIndex: 1,
    didYouKnow: 'On Venus, the Sun rises in the west and sets in the east—and one day is longer than its year!',
    kidsVariant: {
      question: 'Which planet is famous for its giant bright rings?',
      options: ['Mars', 'Saturn', 'Mercury', 'Venus'],
      correctIndex: 1
    }
  }
];

function shuffleFixed(arr, seed) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 7) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateMathQuestion(seedIndex) {
  const variant = seedIndex % 3;
  if (variant === 0) {
    const a = 12 + ((seedIndex * 7) % 15);
    const b = 6 + ((seedIndex * 5) % 9);
    const ans = a * b;
    const opts = shuffleFixed([ans, ans + b, ans - a, ans + 10], seedIndex);
    const ka = 4 + (seedIndex % 6);
    const kb = 3 + ((seedIndex * 3) % 6);
    const kans = ka * kb;
    const kopts = shuffleFixed([kans, kans + 2, kans + 4, Math.max(2, kans - 3)], seedIndex + 1);
    return {
      id: `math-${seedIndex}`,
      category: 'Math Sprint',
      difficulty: 'adults',
      question: `Speed Math: What is ${a} × ${b}?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      didYouKnow: `Mental trick: (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${ans}!`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} × ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 1) {
    const x = 5 + ((seedIndex * 3) % 14);
    const m = 3 + (seedIndex % 4);
    const c = 7 + ((seedIndex * 2) % 11);
    const rhs = m * x + c;
    const opts = shuffleFixed([x, x + 2, x - 1, x + 4], seedIndex);
    const ka = 15 + (seedIndex % 15);
    const kb = 8 + (seedIndex % 9);
    const kans = ka + kb;
    const kopts = shuffleFixed([kans, kans + 3, kans - 2, kans + 5], seedIndex);
    return {
      id: `math-${seedIndex}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Algebra Blitz: If ${m}x + ${c} = ${rhs}, what is x?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(x),
      didYouKnow: `Subtract ${c} from ${rhs} to get ${rhs - c}, then divide by ${m} → x = ${x}.`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} + ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  const base = [120, 160, 200, 240, 320, 400][seedIndex % 6];
  const pct = [15, 25, 35, 45][seedIndex % 4];
  const ans = (base * pct) / 100;
  const opts = shuffleFixed([ans, ans + 10, ans - 8, ans + 20], seedIndex);
  const ka = 20 + (seedIndex % 10) * 2;
  const kans = ka / 2;
  const kopts = shuffleFixed([kans, kans + 2, kans - 2, kans + 4], seedIndex);
  return {
    id: `math-${seedIndex}`,
    category: 'Math Sprint',
    difficulty: 'adults',
    question: `Percentage Sprint: What is ${pct}% of ${base}?`,
    options: opts.map(String),
    correctIndex: opts.indexOf(ans),
    didYouKnow: `10% of ${base} is ${base / 10}, scaling cleanly to ${pct}% = ${ans}.`,
    kidsVariant: {
      question: `Kids Math Star: What is HALF of ${ka}?`,
      options: kopts.map(String),
      correctIndex: kopts.indexOf(kans)
    }
  };
}

const WORD_RUSH_ROUNDS = [
  {
    letters: ['P', 'A', 'R', 'T', 'Y', 'S', 'M', 'O', 'E'],
    themeHint: 'Celebration & Snacks (PARTY, SAMOSA, TEAM, STAR, ROAST...)'
  },
  {
    letters: ['L', 'I', 'G', 'H', 'T', 'S', 'D', 'A', 'N'],
    themeHint: 'Festival of Lights (LIGHTS, NIGHT, STAND, LAND, HAND...)'
  },
  {
    letters: ['W', 'I', 'N', 'T', 'E', 'R', 'S', 'O', 'A'],
    themeHint: 'Winter & Holiday Cheer (WINTER, SNOW, STAR, TONE, RAIN...)'
  }
];

const VAULT_MISSIONS = {
  new_year: {
    title: 'The Midnight Countdown Vault',
    story: 'Midnight is approaching! Each phone holds a private clue — talk across the room to crack the 4-digit code!',
    code: '2027',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is the number of hands on a clock divided by itself, plus 1 (2).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 looks like a sparkling New Year ring — ZERO (0).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is the exact same digit as Dial 1!' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is the number of colors in a rainbow (7).' }
    ]
  },
  diwali: {
    title: 'The Golden Diya Treasure Box',
    story: 'Unlock the glowing Diwali treasure chest before fireworks start! Share each phone’s private clue.',
    code: '5108',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is the number of days in the main Diwali festival (5).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the smallest positive whole number (1).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 looks like a round sweet laddu (0).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is Dial 1 plus 3 (8).' }
    ]
  },
  christmas: {
    title: 'Santa’s Locked Sleigh Vault',
    story: 'Combine everyone’s private phone hints to unlock Santa’s sleigh!',
    code: '1225',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 + Dial 2 form the month of December (12).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the second digit of December (2).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 matches Dial 2 (2).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 3 + Dial 4 make Christmas Day (25).' }
    ]
  },
  halloween: {
    title: 'The Haunted Mansion Crypt',
    story: 'Escape the spooky attic using everyone’s private phone clues!',
    code: '1031',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is the first digit of October’s month number (1).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is a ghostly round ZERO (0).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is the first digit of Halloween’s date (3).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 matches Dial 1 — completing October 31!' }
    ]
  },
  valentine: {
    title: 'Cupid’s Secret Heart Lock',
    story: 'Share your private clues to unlock Cupid’s golden heart!',
    code: '0214',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is ZERO (0).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the month number of February (2).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is ONE (1).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 3 & Dial 4 make Valentine’s Day (14).' }
    ]
  },
  thanksgiving: {
    title: 'The Harvest Feast Pantry',
    story: 'The pumpkin pie is locked inside! Combine your phone clues to open it.',
    code: '4728',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Thanksgiving is the 4th Thursday of November → Dial 1 is 4.' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the number of days in a week (7).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is half of Dial 1 (2).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is Dial 1 doubled (8).' }
    ]
  }
};

// ============================================================
// Authentic 90-Ball Tambola Ticket Generator (3 rows x 9 cols, 15 nums)
// ============================================================
function generateTambolaTicket() {
  const grid = Array.from({ length: 3 }, () => Array(9).fill(null));
  const colCounts = Array(9).fill(1);
  let remaining = 6; // 9 + 6 = 15 numbers
  while (remaining > 0) {
    const c = crypto.randomInt(0, 9);
    if (colCounts[c] < 3) {
      colCounts[c]++;
      remaining--;
    }
  }
  const rowCounts = [0, 0, 0];
  // Assign columns with 3 first, then 2, then 1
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

    // Pick rows with lowest current count
    const candidateRows = [0, 1, 2].sort((r1, r2) => rowCounts[r1] - rowCounts[r2]);
    const pickedRows = candidateRows.slice(0, count).sort((a, b) => a - b);
    pickedRows.forEach((r, idx) => {
      grid[r][c] = chosen[idx];
      rowCounts[r]++;
    });
  }
  return grid;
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

function generateRoomCode(prefix = 'PP') {
  const digits = crypto.randomInt(1000, 9999);
  return `${prefix}-${digits}`;
}

function createRoomState(code, themeId = 'new_year') {
  const safeTheme = ALLOWED_THEMES.has(themeId) ? themeId : 'new_year';
  const vaultMission = VAULT_MISSIONS[safeTheme] || VAULT_MISSIONS.new_year;
  return {
    code,
    themeId: safeTheme,
    activeGame: 'lobby',
    players: [],
    medleyQueue: ['emoji_word', 'gk_math', 'memory', 'reflex', 'tambola'],
    medleyIndex: 0,
    buzzer: {
      status: 'locked',
      armedAt: null,
      earlyLockoutEnabled: true,
      entries: [],
      activeResponderIndex: 0,
      questionLabel: 'Tap "Arm Buzzer" when ready!'
    },
    emojiWord: {
      deckId: 'all',
      index: 0,
      revealed: false,
      showKidsHint: false,
      solvedBy: null,
      currentItem: EMOJI_WORD_ITEMS[0],
      totalItems: EMOJI_WORD_ITEMS.length
    },
    tambola: {
      calledNumbers: [],
      currentNumber: null,
      autoCall: false,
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
      index: 0,
      question: GK_QUESTIONS[0],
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
      letters: WORD_RUSH_ROUNDS[0].letters,
      themeHint: WORD_RUSH_ROUNDS[0].themeHint,
      endsAt: null,
      active: false,
      submissions: {}
    },
    vault: {
      missionTitle: vaultMission.title,
      story: vaultMission.story,
      targetCode: vaultMission.code,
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
  };
}

function getOrCreateRoom(code, themeId = 'new_year') {
  const normalized = sanitizeText(code, 20).toUpperCase() || generateRoomCode('NYE');
  if (!rooms.has(normalized)) {
    if (rooms.size >= MAX_ROOMS) {
      const oldestKey = rooms.keys().next().value;
      if (oldestKey) rooms.delete(oldestKey);
    }
    rooms.set(normalized, {
      state: createRoomState(normalized, themeId),
      sockets: new Set(),
      arbitrationTimer: null,
      reflexTimers: [],
      wordRushTimer: null,
      memoryTimer: null,
      tambolaTimer: null
    });
  }
  return rooms.get(normalized);
}

function broadcastRoom(roomWrapper, extraEvent = null) {
  // Never leak vault targetCode to clients while locked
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

function assignVaultClues(roomWrapper) {
  const mission = VAULT_MISSIONS[roomWrapper.state.themeId] || VAULT_MISSIONS.new_year;
  roomWrapper.state.vault.missionTitle = mission.title;
  roomWrapper.state.vault.story = mission.story;
  roomWrapper.state.vault.targetCode = mission.code;
  const map = {};
  roomWrapper.state.players.forEach((p, idx) => {
    map[p.id] = mission.clues[idx % mission.clues.length];
  });
  roomWrapper.state.vault.cluesByPlayer = map;
}

function pickGkMathQuestion(mode, index) {
  if (mode === 'math') return generateMathQuestion(index + 1);
  if (mode === 'gk') return GK_QUESTIONS[index % GK_QUESTIONS.length];
  // mixed: alternate GK and deterministic Math
  if (index % 2 === 1) return generateMathQuestion(Math.floor(index / 2) + 1);
  return GK_QUESTIONS[Math.floor(index / 2) % GK_QUESTIONS.length];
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

// ============================================================
// REST API Endpoints (Health + 24-48 Hr Scheduled Invites)
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', serverTime: Date.now(), activeRooms: rooms.size });
});

app.post('/api/invites', rateLimit(30), (req, res) => {
  const body = req.body || {};
  const title = sanitizeText(body.title, 100) || 'Family & Friends Game Night';
  const hostName = sanitizeText(body.hostName, 60) || 'Host';
  const themeId = ALLOWED_THEMES.has(body.themeId) ? body.themeId : 'new_year';
  const validHours = body.validHours === 24 ? 24 : 48;
  const startTimeIso = sanitizeText(body.startTimeIso, 40) || new Date(Date.now() + 3600_000).toISOString();
  const games = Array.isArray(body.games)
    ? body.games.filter((g) => ALLOWED_GAMES.has(g)).slice(0, 12)
    : ['emoji_word', 'tambola', 'gk_math', 'buzzer'];
  const inviteCode =
    sanitizeText(body.inviteCode, 20).toUpperCase().replace(/[^A-Z0-9-]/g, '') ||
    generateRoomCode(themeId.slice(0, 3).toUpperCase());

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
  // Pre-seed the live room so host or guests can jump in seamlessly
  getOrCreateRoom(inviteCode, themeId);
  res.status(201).json(record);
});

app.get('/api/invites/:code', (req, res) => {
  const code = sanitizeText(req.params.code, 20).toUpperCase();
  const invite = scheduledInvites.get(code);
  if (!invite) {
    // Allow live ad-hoc room codes to also resolve cleanly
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
        games: ['emoji_word', 'tambola', 'gk_math', 'buzzer'],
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
    title: 'PartyPulse Family Game Night',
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
    'PRODID:-//PartyPulse//GameHub//EN',
    'BEGIN:VEVENT',
    `UID:${code}@partypulse`,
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
  res.setHeader('Content-Disposition', `attachment; filename="partypulse-${code}.ics"`);
  res.send(ics);
});

// Static Vite dist serving with production cache headers
const distDir = path.join(__dirname, 'dist');
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '1y',
    immutable: true
  })
);
app.use(express.static(distDir, { maxAge: 0 }));

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'index.html'));
});

// ============================================================
// HTTP + WebSocket Realtime Engine (/ws)
// ============================================================
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 32 * 1024 });

wss.on('connection', (ws) => {
  let currentRoom = null;
  let clientRole = 'guest';
  let playerId = null;
  let msgCount = 0;
  let windowStart = Date.now();

  ws.on('message', (raw) => {
    const now = Date.now();
    if (now - windowStart > 5000) {
      msgCount = 0;
      windowStart = now;
    }
    msgCount++;
    if (msgCount > 80) return; // basic per-socket flood guard

    let msg;
    try {
      msg = JSON.parse(raw.toString('utf8'));
    } catch {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;

    // 1. NTP-style Clock Sync Ping/Pong (ultra-fast echo)
    if (msg.type === 'clock_ping') {
      ws.send(
        JSON.stringify({
          type: 'clock_pong',
          t0: Number(msg.t0) || 0,
          serverTime: Date.now()
        })
      );
      return;
    }

    // 2. Host creates or attaches to a room
    if (msg.type === 'host_attach') {
      const code = sanitizeText(msg.code, 20).toUpperCase() || generateRoomCode('NYE');
      const themeId = ALLOWED_THEMES.has(msg.themeId) ? msg.themeId : 'new_year';
      const wrapper = getOrCreateRoom(code, themeId);
      if (currentRoom && currentRoom !== wrapper) {
        currentRoom.sockets.delete(ws);
      }
      currentRoom = wrapper;
      clientRole = 'host';
      wrapper.sockets.add(ws);
      ws.send(JSON.stringify({ type: 'attached', role: 'host', code: wrapper.state.code }));
      broadcastRoom(wrapper);
      return;
    }

    // 3. Player or Team joins a room (with Multi-Select Age Groups!)
    if (msg.type === 'player_join') {
      const code = sanitizeText(msg.code, 20).toUpperCase();
      if (!code) {
        ws.send(JSON.stringify({ type: 'error', message: 'Please enter a valid room code.' }));
        return;
      }
      const wrapper = getOrCreateRoom(code, 'new_year');
      if (wrapper.state.players.length >= MAX_PLAYERS_PER_ROOM) {
        ws.send(JSON.stringify({ type: 'error', message: 'Room is full (100 players max).' }));
        return;
      }
      const name = sanitizeText(msg.name, 40) || `Player ${wrapper.state.players.length + 1}`;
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

      if (currentRoom && currentRoom !== wrapper) {
        currentRoom.sockets.delete(ws);
      }
      currentRoom = wrapper;
      clientRole = 'player';
      wrapper.sockets.add(ws);

      const requestedId = sanitizeText(msg.playerId, 40);
      let existing = requestedId ? wrapper.state.players.find((p) => p.id === requestedId) : null;
      if (!existing) {
        existing = wrapper.state.players.find((p) => p.name.toLowerCase() === name.toLowerCase());
      }
      if (existing) {
        existing.connected = true;
        existing.name = name;
        existing.isTeam = isTeam;
        existing.members = members;
        existing.ageGroups = safeAgeGroups;
        existing.avatar = avatar;
        existing.buzzerSound = buzzerSound;
        existing.rttMs = rttMs;
        if (!existing.tambolaTicket) existing.tambolaTicket = generateTambolaTicket();
        playerId = existing.id;
      } else {
        playerId = `p_${crypto.randomBytes(5).toString('hex')}`;
        const color = PLAYER_COLORS[wrapper.state.players.length % PLAYER_COLORS.length];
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
          tambolaTicket: generateTambolaTicket(),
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

    // Update RTT metrics silently
    if (msg.type === 'update_rtt' && playerId) {
      const p = state.players.find((x) => x.id === playerId);
      if (p) {
        p.rttMs = Math.max(0, Math.min(2000, Math.round(Number(msg.rttMs) || p.rttMs)));
      }
      return;
    }

    // ============================================================
    // Host Actions
    // ============================================================
    if (clientRole === 'host') {
      if (msg.type === 'set_theme' && ALLOWED_THEMES.has(msg.themeId)) {
        state.themeId = msg.themeId;
        assignVaultClues(currentRoom);
        broadcastRoom(currentRoom, { kind: 'theme_changed', themeId: msg.themeId });
        return;
      }

      if (msg.type === 'select_game' && ALLOWED_GAMES.has(msg.gameId)) {
        clearRoomTimers(currentRoom);
        state.activeGame = msg.gameId;
        if (msg.gameId === 'buzzer') {
          state.buzzer.status = 'locked';
          state.buzzer.entries = [];
          state.buzzer.activeResponderIndex = 0;
        } else if (msg.gameId === 'emoji_word') {
          state.emojiWord.revealed = false;
          state.emojiWord.solvedBy = null;
          state.emojiWord.currentItem = EMOJI_WORD_ITEMS[state.emojiWord.index % EMOJI_WORD_ITEMS.length];
          state.buzzer.status = 'armed';
          state.buzzer.armedAt = Date.now();
          state.buzzer.entries = [];
          state.buzzer.activeResponderIndex = 0;
        } else if (msg.gameId === 'gk_math') {
          state.gkMath.question = pickGkMathQuestion(state.gkMath.mode, state.gkMath.index);
          state.gkMath.revealed = false;
          state.gkMath.answers = {};
          state.gkMath.questionStartedAt = Date.now();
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

      if (msg.type === 'award_points') {
        const target = state.players.find((p) => p.id === msg.playerId);
        const delta = Math.max(-500, Math.min(500, Math.round(Number(msg.delta) || 0)));
        if (target) {
          target.score = Math.max(0, target.score + delta);
          broadcastRoom(currentRoom, { kind: 'points_awarded', playerName: target.name, delta });
        }
        return;
      }

      // ---- Buzzer Controls ----
      if (msg.type === 'buzzer_arm') {
        if (currentRoom.arbitrationTimer) clearTimeout(currentRoom.arbitrationTimer);
        state.buzzer.status = 'armed';
        state.buzzer.armedAt = Date.now();
        state.buzzer.entries = [];
        state.buzzer.activeResponderIndex = 0;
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

      // ---- Guess the Word & Emoji Controls ----
      if (msg.type === 'emoji_next' || msg.type === 'emoji_prev') {
        const dir = msg.type === 'emoji_next' ? 1 : -1;
        state.emojiWord.index =
          (state.emojiWord.index + dir + EMOJI_WORD_ITEMS.length) % EMOJI_WORD_ITEMS.length;
        state.emojiWord.currentItem = EMOJI_WORD_ITEMS[state.emojiWord.index];
        state.emojiWord.revealed = false;
        state.emojiWord.showKidsHint = false;
        state.emojiWord.solvedBy = null;
        state.buzzer.status = 'armed';
        state.buzzer.armedAt = Date.now();
        state.buzzer.entries = [];
        state.buzzer.activeResponderIndex = 0;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'emoji_reveal') {
        state.emojiWord.revealed = !state.emojiWord.revealed;
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'emoji_kids_hint') {
        state.emojiWord.showKidsHint = !state.emojiWord.showKidsHint;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- Tambola Controls ----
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
        state.players.forEach((p) => {
          p.tambolaTicket = generateTambolaTicket();
          p.tambolaMarked = [];
        });
        broadcastRoom(currentRoom, { kind: 'tambola_reset' });
        return;
      }

      // ---- GK & Math Controls ----
      if (msg.type === 'gk_mode') {
        const mode = ['mixed', 'gk', 'math'].includes(msg.mode) ? msg.mode : 'mixed';
        state.gkMath.mode = mode;
        state.gkMath.index = 0;
        state.gkMath.question = pickGkMathQuestion(mode, 0);
        state.gkMath.revealed = false;
        state.gkMath.answers = {};
        state.gkMath.questionStartedAt = Date.now();
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'gk_next') {
        state.gkMath.index += 1;
        state.gkMath.question = pickGkMathQuestion(state.gkMath.mode, state.gkMath.index);
        state.gkMath.revealed = false;
        state.gkMath.answers = {};
        state.gkMath.questionStartedAt = Date.now();
        broadcastRoom(currentRoom);
        return;
      }

      if (msg.type === 'gk_reveal') {
        state.gkMath.revealed = true;
        broadcastRoom(currentRoom, { kind: 'gk_revealed' });
        return;
      }

      // ---- Memory & Pattern Clash Controls ----
      if (msg.type === 'memory_start') {
        if (currentRoom.memoryTimer) clearTimeout(currentRoom.memoryTimer);
        const gridSize = msg.gridSize === 4 ? 4 : 3;
        const tiles = gridSize === 4 ? 6 : 4;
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

      // ---- Word Rush Controls ----
      if (msg.type === 'word_rush_start') {
        if (currentRoom.wordRushTimer) clearTimeout(currentRoom.wordRushTimer);
        const roundIdx = Math.max(0, Number(msg.roundIndex) || 0) % WORD_RUSH_ROUNDS.length;
        const round = WORD_RUSH_ROUNDS[roundIdx];
        state.wordRush.letters = round.letters;
        state.wordRush.themeHint = round.themeHint;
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

      // ---- Vault Breakers Reset ----
      if (msg.type === 'vault_reset') {
        assignVaultClues(currentRoom);
        state.vault.dials = [0, 0, 0, 0];
        state.vault.unlocked = false;
        state.vault.attempts = 0;
        state.vault.endsAt = Date.now() + 180_000;
        broadcastRoom(currentRoom);
        return;
      }

      // ---- Millisecond Reflex Duel Controls ----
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

      // ---- AI Treasure Hunt Live Launch ----
      if (msg.type === 'treasure_launch' && Array.isArray(msg.clues)) {
        state.activeGame = 'treasure';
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
    // Player Actions (Phone Controller)
    // ============================================================
    if (!playerId) return;
    const player = state.players.find((p) => p.id === playerId);
    if (!player) return;

    // 1. Millisecond-Fair Buzzer Press with NTP Offset & 180ms Arbitration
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
      // Anti-spoof clamping: client timestamp cannot be earlier than serverRecv - maxJitter or after serverRecv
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

    // 2. Guess the Word & Emoji Typed Answer Submission
    if (msg.type === 'emoji_guess' && state.activeGame === 'emoji_word') {
      const guess = sanitizeText(msg.guess, 80).toLowerCase();
      const item = state.emojiWord.currentItem;
      if (!item || state.emojiWord.solvedBy) return;
      const normalizedAccepted = item.acceptedAnswers.map((a) => a.toLowerCase());
      if (normalizedAccepted.includes(guess) || guess === item.answer.toLowerCase()) {
        state.emojiWord.solvedBy = player.name;
        state.emojiWord.revealed = true;
        player.score += 100;
        broadcastRoom(currentRoom, { kind: 'emoji_solved', playerName: player.name, answer: item.answer });
      } else {
        ws.send(JSON.stringify({ type: 'guess_feedback', correct: false, guess }));
      }
      return;
    }

    // 3. Tambola Claim Verification (Server-Authoritative!)
    if (msg.type === 'tambola_claim' && state.activeGame === 'tambola') {
      const claimType = msg.claimType;
      if (!['early5', 'corners', 'topLine', 'middleLine', 'bottomLine', 'fullHouse'].includes(claimType)) return;
      if (state.tambola.claims[claimType]) {
        ws.send(JSON.stringify({ type: 'claim_result', valid: false, message: 'Already claimed!' }));
        return;
      }
      const calledSet = new Set(state.tambola.calledNumbers);
      const valid = verifyTambolaClaim(player.tambolaTicket, calledSet, claimType);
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

    // 4. Age-Adaptive GK & Math Quiz Answer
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

    // 5. Memory & Pattern Clash Submission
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

    // 6. Word Rush Submission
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

    // 7. Vault Breakers Co-op Dial Input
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

    // 8. Millisecond Reflex Duel Tap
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

    // 9. Treasure Hunt Unlock Code Submission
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
  console.log(`PartyPulse Game Hub listening at http://localhost:${PORT}`);
});
