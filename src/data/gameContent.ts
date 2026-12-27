import type { AgeGroup, GKQuestion, RebusItem, ThemeId, TreasureClue } from '../types';

export const EMOJI_WORD_DECK: RebusItem[] = [
  // Round 1: Emoji Picture Clues (from user's 31st Night Family Challenge + festive bonus)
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

  // Round 2: Party & Food Scrambles (from user's 31st Night deck + festive)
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

  // Round 3: "Say What You See" Visual Word Puzzles (Rebus Typography Renderer!)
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
    hint: 'A popular snack you eat at movies or parties',
    kidsHint: 'A word INSIDE a box!',
    answer: 'THINK OUTSIDE THE BOX',
    acceptedAnswers: ['think outside the box', 'thinking outside the box'],
    rebusLayout: { type: 'inside', center: 'BOX', right: 'THINK' }
  }
];

export const VERIFIED_GK_BANK: GKQuestion[] = [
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
    didYouKnow: 'Adopted on November 26, 1949 and effective January 26, 1950, the Constitution of India originally had 395 articles and 8 schedules.',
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
    didYouKnow: 'Gujarat’s coastline stretches roughly 1,600 km along the Arabian Sea, including the Gulf of Kutch and Gulf of Khambhat.',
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
    didYouKnow: 'The Ural Mountains run roughly 2,500 km north-to-south through western Russia from the Arctic tundra to Kazakhstan.',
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
    question: 'Which planet in our Solar System spins backward (east to west) compared to most other planets?',
    options: ['Mars', 'Venus', 'Jupiter', 'Saturn'],
    correctIndex: 1,
    didYouKnow: 'On Venus, the Sun rises in the west and sets in the east—and one Venusian day is longer than its year!',
    kidsVariant: {
      question: 'Which planet is famous for its giant bright rings?',
      options: ['Mars', 'Saturn', 'Mercury', 'Venus'],
      correctIndex: 1
    }
  }
];

export function generateDeterministicMathQuestion(seedIndex: number): GKQuestion {
  // 100% deterministic, exact arithmetic & algebra generator — never LLM-hallucinated!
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
      didYouKnow: `Mental trick: (${a} × ${b}) = (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${ans}!`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} × ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  } else if (variant === 1) {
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
      didYouKnow: `Subtract ${c} from ${rhs} to get ${rhs - c}, then divide by ${m} to get x = ${x}.`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} + ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  } else {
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
      didYouKnow: `10% of ${base} is ${base / 10}, so ${pct}% scales cleanly to ${ans}.`,
      kidsVariant: {
        question: `Kids Math Star: What is HALF of ${ka}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
}

function shuffleFixed<T>(arr: T[], seed: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = (seed * 13 + i * 7) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const WORD_RUSH_ROUNDS = [
  {
    letters: ['P', 'A', 'R', 'T', 'Y', 'S', 'M', 'O', 'E'],
    themeHint: 'Celebration & Snacks (PARTY, SAMOSA, ROAST, TEAM, STAR...)'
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

export const VAULT_MISSIONS: Record<
  ThemeId,
  {
    title: string;
    story: string;
    code: string;
    clues: { label: string; clue: string; dialIndex: number }[];
  }
> = {
  new_year: {
    title: 'The Midnight Countdown Vault',
    story: 'Midnight is 3 minutes away! Each player holds a secret clue on their phone — talk together to crack the 4-digit vault code!',
    code: '2027',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is the number of hands on a midnight clock divided by itself, plus 1 (Hint: 2).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is shaped like a sparkling New Year’s ring — it equals ZERO (0).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is the exact same digit as Dial 1!' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is the lucky number of colors in a rainbow (7).' }
    ]
  },
  diwali: {
    title: 'The Golden Diya Treasure Box',
    story: 'Unlock the glowing Diwali treasure chest before the fireworks begin! Combine clues from everyone’s phone.',
    code: '5108',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is the number of days in the main Diwali festival celebration (5).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the smallest positive whole number (1).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 looks like a perfectly round sweet laddu (0).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is Dial 1 plus 3 (8).' }
    ]
  },
  christmas: {
    title: 'Santa’s Locked Sleigh Vault',
    story: 'The elves forgot the sleigh lock! Share the secret hints on each phone to launch Santa on time.',
    code: '1225',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 + Dial 2 together form the month of December (12).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the second digit of December (2).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is the same digit as Dial 2 (2).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 3 + Dial 4 together make Christmas Day (25).' }
    ]
  },
  halloween: {
    title: 'The Haunted Mansion Crypt',
    story: 'Escape the spooky attic! Everyone has a different piece of the 4-digit ghost code.',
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
    story: 'Work together across the room to open Cupid’s golden lock!',
    code: '0214',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Dial 1 is ZERO (0).' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the month number of February (2).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is ONE (1).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 3 & Dial 4 make Valentine’s Day (14)!' }
    ]
  },
  thanksgiving: {
    title: 'The Harvest Feast Pantry',
    story: 'The pumpkin pie is locked inside! Combine everyone’s phone clues to open the pantry.',
    code: '4728',
    clues: [
      { dialIndex: 0, label: 'Dial 1 Secret', clue: 'Thanksgiving falls on the 4th Thursday of November → Dial 1 is 4.' },
      { dialIndex: 1, label: 'Dial 2 Secret', clue: 'Dial 2 is the number of days in a week (7).' },
      { dialIndex: 2, label: 'Dial 3 Secret', clue: 'Dial 3 is half of Dial 1 (2).' },
      { dialIndex: 3, label: 'Dial 4 Secret', clue: 'Dial 4 is Dial 1 doubled (8).' }
    ]
  }
};

export function generateTreasureHuntPlan(
  venue: 'home' | 'apartment' | 'backyard' | 'hall',
  themeId: ThemeId,
  ageGroups: AgeGroup[]
): { title: string; clues: TreasureClue[] } {
  const hasKids = ageGroups.includes('kids') || ageGroups.includes('little');
  const themeTitles: Record<ThemeId, string> = {
    new_year: "Midnight Countdown Treasure Hunt",
    diwali: "Golden Diya Scavenger Hunt",
    christmas: "Santa's Secret Workshop Hunt",
    halloween: "Spooky Trick-or-Treat Clue Trail",
    valentine: "Cupid's Hidden Hearts Hunt",
    thanksgiving: "Autumn Harvest Golden Pie Hunt"
  };

  const venueSpots: Record<typeof venue, { spot: string; rhyme: string; emoji: string; kids: string; code: string }[]> = {
    home: [
      {
        spot: 'Inside or on top of the Microwave',
        rhyme: 'I spin your popcorn round and round, with a loud BEEP when snacks are found!',
        emoji: '🍿 + 🔄 + 🔊',
        kids: 'Look in the kitchen box that heats up popcorn!',
        code: '314'
      },
      {
        spot: 'Behind a Living-Room Sofa Cushion',
        rhyme: 'Where remotes vanish and families cheer, lift the softest seat right here!',
        emoji: '🛋️ + 📺 + 🔍',
        kids: 'Check under the big couch pillows!',
        code: '729'
      },
      {
        spot: 'By the Front Door Shoe Rack',
        rhyme: 'Pairs line up before you roam—check where sneakers rest at home!',
        emoji: '👟 + 🚪 + 🏠',
        kids: 'Look where everyone puts their shoes!',
        code: '508'
      },
      {
        spot: 'Inside the Refrigerator Door',
        rhyme: 'Open me wide for a chilly breeze—I guard the milk, sweets, and cheese!',
        emoji: '❄️ + 🥛 + 🧀',
        kids: 'Open the cold kitchen door!',
        code: '942'
      },
      {
        spot: 'Next to the Main Bookshelf or Mirror',
        rhyme: 'I hold a hundred tales (or show your grin)—peek beside me to win!',
        emoji: '📚 + 🪞 + 🏆',
        kids: 'Check near the books or hallway mirror!',
        code: '881'
      }
    ],
    apartment: [
      {
        spot: 'Behind the Entryway Coat Hooks',
        rhyme: 'Jackets wait for chilly air—peek behind the hangers there!',
        emoji: '🧥 + 🚪 + ✨',
        kids: 'Look where coats and jackets hang!',
        code: '215'
      },
      {
        spot: 'Under the Dining Table',
        rhyme: 'Feasts are served upon my top, peek underneath before you stop!',
        emoji: '🍽️ + ⬇️ + 🎉',
        kids: 'Look underneath the dinner table!',
        code: '640'
      },
      {
        spot: 'Beside the Coffee Maker / Kettle',
        rhyme: 'Chai and coffee wake the day—look where warm mugs stay!',
        emoji: '☕ + 🫖 + 🔥',
        kids: 'Look near the tea kettle or coffee machine!',
        code: '387'
      },
      {
        spot: 'Next to the TV Stand / Remote Basket',
        rhyme: 'Right below the glowing screen, the final golden clue is seen!',
        emoji: '📺 + 🎮 + 🏆',
        kids: 'Look right near the TV!',
        code: '999'
      }
    ],
    backyard: [
      {
        spot: 'Under a Patio Chair',
        rhyme: 'Sit outside beneath the sky—check beneath where cushions lie!',
        emoji: '🪑 + 🌤️ + 🔍',
        kids: 'Look under an outdoor chair!',
        code: '412'
      },
      {
        spot: 'Near a Potted Plant or Garden Tree',
        rhyme: 'Leaves and roots grow toward the sun—check the greenest pot for Clue #2!',
        emoji: '🪴 + 🌿 + ☀️',
        kids: 'Check beside a flower pot or tree!',
        code: '635'
      },
      {
        spot: 'By the Backyard Gate or Fence Post',
        rhyme: 'I open wide to let friends in—check my latch to help you win!',
        emoji: '🚪 + 🪵 + 🔑',
        kids: 'Look near the garden gate!',
        code: '774'
      },
      {
        spot: 'Inside the Outdoor Cooler / Picnic Basket',
        rhyme: 'Cold drinks wait for party cheers—open the lid, the prize is near!',
        emoji: '🧊 + 🥤 + 🏆',
        kids: 'Look inside the picnic cooler!',
        code: '905'
      }
    ],
    hall: [
      {
        spot: 'Near the Welcome / Sign-In Table',
        rhyme: 'Every guest stops here first—check near the welcome sign!',
        emoji: '👋 + 📋 + ✨',
        kids: 'Look at the front welcome table!',
        code: '128'
      },
      {
        spot: 'By the Dessert / Snack Station',
        rhyme: 'Follow your nose to something sweet—your next clue hides near the treats!',
        emoji: '🍰 + 🥟 + 🔍',
        kids: 'Check near the snacks and sweets!',
        code: '456'
      },
      {
        spot: 'Beside the Speaker or Music Table',
        rhyme: 'Beats and songs fill up the room—look right beside the boom!',
        emoji: '🎵 + 🔊 + 💃',
        kids: 'Look next to the music speaker!',
        code: '719'
      },
      {
        spot: 'Under the Host Podium / Stage Edge',
        rhyme: 'Where champions take their final bow, claim your golden code right now!',
        emoji: '🎤 + 🏆 + 🎆',
        kids: 'Look near the front stage or host screen!',
        code: '950'
      }
    ]
  };

  const raw = venueSpots[venue];
  const clues: TreasureClue[] = raw.map((item, idx) => ({
    step: idx + 1,
    hidingSpot: item.spot,
    hint: hasKids && idx % 2 === 1 ? `${item.emoji}  (${item.rhyme})` : item.rhyme,
    kidsHint: item.kids,
    hintStyle: idx % 2 === 1 ? 'Emoji' : 'Rhyme',
    unlockCode: item.code
  }));

  return { title: themeTitles[themeId], clues };
}
