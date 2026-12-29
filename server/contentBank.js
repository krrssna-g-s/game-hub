import crypto from 'node:crypto';
import dns from 'node:dns';
import net from 'node:net';
import { enrichIconPuzzleDeck, sanitizeAiEmojiPrompt } from './puzzleMedia.js';

export { enrichIconPuzzleDeck };

// ============================================================
// 1A. ICON & PICTURE PUZZLES BANK (Separate Game #1!)
// Pure Emoji/Icon Clues + Visual "Say What You See" Wordplay
// ============================================================
export const ICON_PUZZLE_PACKS = [
  { id: 'regional', label: 'Location Favorites', emoji: '📍' },
  { id: 'hollywood', label: 'Hollywood Movies', emoji: '🎬' },
  { id: 'disney', label: 'Disney & Pixar', emoji: '🏰' },
  { id: 'bollywood', label: 'Indian / Bollywood', emoji: '🎞️' },
  { id: 'telugu', label: 'Telugu Movies', emoji: '🔥' },
  { id: 'tamil', label: 'Tamil Movies', emoji: '⚡' },
  { id: 'actors', label: 'Actors & Stars', emoji: '🌟' },
  { id: 'characters', label: 'Famous Characters', emoji: '🦸' },
  { id: 'kids', label: 'Kids & Animals', emoji: '🚀' },
  { id: 'holidays', label: 'Holidays & Seasons', emoji: '🎉' },
  { id: 'rebus', label: 'Visual Wordplay (Rebus)', emoji: '🧠' },
  { id: 'all', label: 'All Icon Puzzles', emoji: '🎲' }
];

export const ICON_PUZZLE_BANK = [
  // ---- UNIVERSAL & US / GLOBAL ICON CLUES ----
  {
    id: 'ic-1',
    pack: 'regional',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Icon Picture Clue',
    prompt: '☀️  +  🌻',
    hint: 'A bright tall yellow summer flower',
    answer: 'SUNFLOWER',
    acceptedAnswers: ['sunflower', 'sun flower']
  },
  {
    id: 'ic-2',
    pack: 'regional',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Icon Picture Clue',
    prompt: '🌧️  +  🎀',
    hint: 'Seven colorful arches in the sky after rain',
    answer: 'RAINBOW',
    acceptedAnswers: ['rainbow', 'rain bow']
  },
  {
    id: 'ic-3',
    pack: 'regional',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Icon Picture Clue',
    prompt: '🧈  +  🦋',
    hint: 'A colorful winged garden insect (BUTTER + FLY)',
    answer: 'BUTTERFLY',
    acceptedAnswers: ['butterfly', 'butter fly']
  },
  {
    id: 'ic-4',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Celebration Icon Clue',
    prompt: '🔥  +  ⚙️',
    hint: 'Colorful rockets lighting up the night sky on July 4th & New Year’s Eve',
    answer: 'FIREWORKS',
    acceptedAnswers: ['fireworks', 'firework', 'fire works']
  },
  {
    id: 'ic-5',
    pack: 'regional',
    regions: ['us', 'global', 'ca'],
    kind: 'emoji_clue',
    roundTitle: 'USA Landmark Icon Clue',
    prompt: '🗽  +  🍎',
    hint: 'Famous American city nicknamed "The Big Apple"',
    answer: 'NEW YORK CITY',
    acceptedAnswers: ['new york', 'new york city', 'nyc']
  },
  {
    id: 'ic-6',
    pack: 'regional',
    regions: ['us', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'USA Food & Sports Clue',
    prompt: '🌭  +  ⚾  +  🏟️',
    hint: 'Classic American summer ballpark sport',
    answer: 'BASEBALL',
    acceptedAnswers: ['baseball', 'ballgame']
  },
  {
    id: 'ic-7',
    pack: 'regional',
    regions: ['us', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'USA Championship Clue',
    prompt: '🦸  +  🥣  +  🏈',
    hint: 'Biggest American football championship Sunday in February',
    answer: 'SUPER BOWL',
    acceptedAnswers: ['super bowl', 'superbowl']
  },
  {
    id: 'ic-8',
    pack: 'regional',
    regions: ['us', 'global', 'ca'],
    kind: 'emoji_clue',
    roundTitle: 'Everyday Treat Icon Clue',
    prompt: '🍎  +  🥧',
    hint: 'Classic warm American baked dessert',
    answer: 'APPLE PIE',
    acceptedAnswers: ['apple pie']
  },
  {
    id: 'ic-9',
    pack: 'regional',
    regions: ['uk_eu', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'European Landmark Clue',
    prompt: '🗼  +  🥐  +  🇫🇷',
    hint: 'City of Lights famous for the Eiffel Tower',
    answer: 'PARIS',
    acceptedAnswers: ['paris', 'france']
  },
  {
    id: 'ic-10',
    pack: 'regional',
    regions: ['uk_eu', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'UK Icon Clue',
    prompt: '🕰️  +  🔔  +  🇬🇧',
    hint: 'Famous giant clock bell tower in London',
    answer: 'BIG BEN',
    acceptedAnswers: ['big ben', 'london']
  },
  {
    id: 'ic-11',
    pack: 'regional',
    regions: ['ca', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'Canadian Icon Clue',
    prompt: '🍁  +  🥞',
    hint: 'Sweet golden topping poured over pancakes',
    answer: 'MAPLE SYRUP',
    acceptedAnswers: ['maple syrup']
  },
  {
    id: 'ic-12',
    pack: 'regional',
    regions: ['au', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'Australian Icon Clue',
    prompt: '🦘  +  🪃  +  🏖️',
    hint: 'Continent and country famous for the Outback & Sydney Opera House',
    answer: 'AUSTRALIA',
    acceptedAnswers: ['australia']
  },
  {
    id: 'ic-13',
    pack: 'regional',
    regions: ['in'],
    kind: 'emoji_clue',
    roundTitle: 'Festive Icon Clue',
    prompt: '🪔  +  ✨  +  🏠',
    hint: 'The Festival of Lights',
    answer: 'DIWALI',
    acceptedAnswers: ['diwali', 'deepavali']
  },
  {
    id: 'ic-14',
    pack: 'regional',
    regions: ['in'],
    kind: 'emoji_clue',
    roundTitle: 'Desi Treat Clue',
    prompt: '🫖  +  🌿  +  🥛',
    hint: 'Aromatic spiced tea enjoyed across South Asia',
    answer: 'MASALA CHAI',
    acceptedAnswers: ['masala chai', 'chai']
  },

  // ---- KIDS & ANIMALS ICON CLUES ----
  {
    id: 'ic-k1',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Icon Clue',
    prompt: '⭐  +  🐟',
    hint: 'Five-armed sea creature on the ocean floor',
    answer: 'STARFISH',
    acceptedAnswers: ['starfish', 'star fish']
  },
  {
    id: 'ic-k2',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Icon Clue',
    prompt: '🍳  +  🎂',
    hint: 'Fluffy breakfast cake cooked in a pan (PAN + CAKE)',
    answer: 'PANCAKE',
    acceptedAnswers: ['pancake', 'pancakes', 'pan cake']
  },
  {
    id: 'ic-k3',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Icon Clue',
    prompt: '🔥  +  🪰',
    hint: 'Tiny bug that glows in the dark on summer nights',
    answer: 'FIREFLY',
    acceptedAnswers: ['firefly', 'fire fly', 'lightning bug']
  },
  {
    id: 'ic-k4',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Sports Clue',
    prompt: '🧺  +  🏀',
    hint: 'Bouncing orange ball shot through a hoop',
    answer: 'BASKETBALL',
    acceptedAnswers: ['basketball', 'basket ball']
  },
  {
    id: 'ic-k5',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Everyday Clue',
    prompt: '🦷  +  🖌️',
    hint: 'Used every morning and bedtime for clean teeth',
    answer: 'TOOTHBRUSH',
    acceptedAnswers: ['toothbrush', 'tooth brush']
  },
  {
    id: 'ic-k6',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Fruit Clue',
    prompt: '💧  +  🍈',
    hint: 'Big green summer fruit with sweet red slices',
    answer: 'WATERMELON',
    acceptedAnswers: ['watermelon', 'water melon']
  },
  {
    id: 'ic-k7',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Bakery Clue',
    prompt: '☕  +  🎂',
    hint: 'Mini frosted birthday cake baked in a cup',
    answer: 'CUPCAKE',
    acceptedAnswers: ['cupcake', 'cup cake']
  },
  {
    id: 'ic-k8',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Kids Ocean Clue',
    prompt: '🌊  +  🐴',
    hint: 'Tiny curled creature swimming upright in coral reefs',
    answer: 'SEAHORSE',
    acceptedAnswers: ['seahorse', 'sea horse']
  },

  // ---- MOVIES & POP CULTURE ICON CLUES ----
  {
    id: 'ic-m1',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '🦁  +  👑',
    hint: 'Classic animated tale of Simba',
    answer: 'THE LION KING',
    acceptedAnswers: ['lion king', 'the lion king']
  },
  {
    id: 'ic-m2',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '🕷️  +  🧑  +  🕸️',
    hint: 'Friendly neighborhood superhero from Queens',
    answer: 'SPIDER-MAN',
    acceptedAnswers: ['spiderman', 'spider-man', 'spider man']
  },
  {
    id: 'ic-m3',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '❄️  +  👸  +  ⛄',
    hint: 'Animated musical featuring Elsa, Anna & Olaf',
    answer: 'FROZEN',
    acceptedAnswers: ['frozen']
  },
  {
    id: 'ic-m4',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '🦖  +  🦕  +  🚙',
    hint: 'Blockbuster adventure on a dinosaur island',
    answer: 'JURASSIC PARK',
    acceptedAnswers: ['jurassic park', 'jurassic world']
  },
  {
    id: 'ic-m5',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '⚡  +  👓  +  🧙‍♂️  +  🦉',
    hint: 'Young wizard who attends Hogwarts',
    answer: 'HARRY POTTER',
    acceptedAnswers: ['harry potter']
  },
  {
    id: 'ic-m6',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '🔎  +  🐠  +  🌊',
    hint: 'Pixar adventure searching the ocean for a lost clownfish',
    answer: 'FINDING NEMO',
    acceptedAnswers: ['finding nemo']
  },
  {
    id: 'ic-m7',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Movie Icon Clue',
    prompt: '🤠  +  🚀  +  🧸',
    hint: 'Pixar classic starring Woody and Buzz Lightyear',
    answer: 'TOY STORY',
    acceptedAnswers: ['toy story']
  },
  {
    id: 'ic-m8',
    pack: 'movies',
    regions: ['in'],
    kind: 'emoji_clue',
    roundTitle: 'Indian Cinema Clue',
    prompt: '3️⃣  +  🤪  +  🎓',
    hint: 'Beloved engineering college comedy ("All is well!")',
    answer: '3 IDIOTS',
    acceptedAnswers: ['3 idiots', 'three idiots']
  },

  // ---- HOLIDAYS ICON CLUES ----
  {
    id: 'ic-h1',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Winter Icon Clue',
    prompt: '❄️  +  👨',
    hint: 'Frosty winter friend with a carrot nose',
    answer: 'SNOWMAN',
    acceptedAnswers: ['snowman', 'snow man']
  },
  {
    id: 'ic-h2',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Holiday Icon Clue',
    prompt: '🦌  +  🔴  +  👃',
    hint: 'Santa’s glowing red-nosed lead reindeer',
    answer: 'RUDOLPH',
    acceptedAnswers: ['rudolph', 'rudolf']
  },
  {
    id: 'ic-h3',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu'],
    kind: 'emoji_clue',
    roundTitle: 'Holiday Bakery Clue',
    prompt: '🍪  +  🏠  +  🍬',
    hint: 'Edible holiday cottage decorated with icing and gumdrops',
    answer: 'GINGERBREAD HOUSE',
    acceptedAnswers: ['gingerbread house', 'gingerbread']
  },
  {
    id: 'ic-h4',
    pack: 'holidays',
    regions: ['us', 'ca', 'uk_eu', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'Halloween Icon Clue',
    prompt: '🎃  +  🕯️  +  😁',
    hint: 'Carved glowing pumpkin placed on porches in October',
    answer: 'JACK-O-LANTERN',
    acceptedAnswers: ['jack o lantern', 'jack-o-lantern', 'pumpkin']
  },
  {
    id: 'ic-h5',
    pack: 'holidays',
    regions: ['us', 'ca', 'global'],
    kind: 'emoji_clue',
    roundTitle: 'Autumn Feast Clue',
    prompt: '🎃  +  🥧',
    hint: 'Classic spiced Thanksgiving dessert topped with whipped cream',
    answer: 'PUMPKIN PIE',
    acceptedAnswers: ['pumpkin pie']
  },
  {
    id: 'ic-h6',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: "Valentine's Icon Clue",
    prompt: '🍯  +  🌙',
    hint: 'Romantic vacation taken right after a wedding',
    answer: 'HONEYMOON',
    acceptedAnswers: ['honeymoon', 'honey moon']
  },

  // ---- VISUAL REBUS WORDPLAY ("SAY WHAT YOU SEE") ----
  {
    id: 'reb-1',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at how the words are positioned',
    hint: 'JUST is sitting right BETWEEN YOU and ME',
    answer: 'JUST BETWEEN YOU AND ME',
    acceptedAnswers: ['just between you and me', 'just between you & me', 'between you and me'],
    rebusLayout: { type: 'between', left: 'YOU', center: 'JUST', right: 'ME' }
  },
  {
    id: 'reb-2',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at what is above and below',
    hint: 'I is placed UNDER STAND',
    answer: 'I UNDERSTAND',
    acceptedAnswers: ['i understand', 'understand'],
    rebusLayout: { type: 'stacked', top: 'STAND', bottom: 'I' }
  },
  {
    id: 'reb-3',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the wide spacing of the letters',
    hint: 'The letters are stretched out wide — a common phrase about waiting',
    answer: 'LONG TIME',
    acceptedAnswers: ['long time', 'spread out time', 'long time no see'],
    rebusLayout: { type: 'spaced', word: 'TIME' }
  },
  {
    id: 'reb-4',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at where the word sits relative to the box',
    hint: 'Creative idiom about where your ideas sit relative to the frame',
    answer: 'THINK OUTSIDE THE BOX',
    acceptedAnswers: ['think outside the box', 'thinking outside the box'],
    rebusLayout: { type: 'inside', center: 'BOX', right: 'THINK' }
  },
  {
    id: 'reb-5',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Willpower conquering the physical world — read top above bottom',
    answer: 'MIND OVER MATTER',
    acceptedAnswers: ['mind over matter'],
    rebusLayout: { type: 'stacked', top: 'MIND', bottom: 'MATTER' }
  },
  {
    id: 'reb-6',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at what is sitting in the middle',
    hint: 'Finding a hidden meaning in the middle of the text',
    answer: 'READ BETWEEN THE LINES',
    acceptedAnswers: ['read between the lines', 'reading between the lines'],
    rebusLayout: { type: 'between', left: 'LINES', center: 'READ', right: 'LINES' }
  },
  {
    id: 'reb-7',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Madly in love — read the top word above the bottom word',
    answer: 'HEAD OVER HEELS',
    acceptedAnswers: ['head over heels'],
    rebusLayout: { type: 'stacked', top: 'HEAD', bottom: 'HEELS' }
  },
  {
    id: 'reb-8',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the direction of the word',
    hint: 'A natural cascade tumbling straight downward',
    answer: 'WATERFALL',
    acceptedAnswers: ['waterfall'],
    rebusLayout: { type: 'vertical', word: 'WATER' }
  },
  {
    id: 'reb-9',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Classic idiom for taking a break or stepping aside from a situation',
    answer: 'STEP ASIDE',
    acceptedAnswers: ['step aside'],
    rebusLayout: { type: 'between', left: 'SIDE', center: 'STEP', right: 'SIDE' }
  },
  {
    id: 'reb-10',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'A secret spy working beneath a disguise',
    answer: 'UNDERCOVER AGENT',
    acceptedAnswers: ['undercover agent', 'undercover', 'under cover'],
    rebusLayout: { type: 'stacked', top: 'COVER', bottom: 'AGENT' }
  },
  {
    id: 'reb-11',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'A cozy bedtime phrase — read bottom beneath top',
    answer: 'UNDER THE COVERS',
    acceptedAnswers: ['under the covers', 'under cover'],
    rebusLayout: { type: 'stacked', top: 'COVERS', bottom: 'THE' }
  },
  {
    id: 'reb-12',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the box',
    hint: 'Phrase for a baseball hit or someone who leaves the playing field',
    answer: 'OUT OF BOUNDS',
    acceptedAnswers: ['out of bounds', 'outside the bounds'],
    rebusLayout: { type: 'inside', center: 'BOUNDS', right: 'OUT' }
  },
  {
    id: 'reb-13',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the spacing',
    hint: 'A stretched-out pause or extended vacation',
    answer: 'LONG BREAK',
    acceptedAnswers: ['long break', 'extended break'],
    rebusLayout: { type: 'spaced', word: 'BREAK' }
  },
  {
    id: 'reb-14',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Emergency shout on a ship when someone falls into the sea',
    answer: 'MAN OVERBOARD',
    acceptedAnswers: ['man overboard'],
    rebusLayout: { type: 'stacked', top: 'MAN', bottom: 'BOARD' }
  },
  {
    id: 'reb-15',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'A subway or secret realm beneath the earth',
    answer: 'UNDERGROUND',
    acceptedAnswers: ['underground', 'under ground'],
    rebusLayout: { type: 'stacked', top: 'GROUND', bottom: 'WORLD' }
  },
  {
    id: 'reb-16',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Classic depth expression — read bottom beneath top',
    answer: 'SIX FEET UNDER',
    acceptedAnswers: ['six feet under', '6 feet under'],
    rebusLayout: { type: 'stacked', top: 'GROUND', bottom: '6 FEET' }
  },
  {
    id: 'reb-17',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Acting as if the rules do not apply to you — read top over bottom',
    answer: 'ABOVE THE LAW',
    acceptedAnswers: ['above the law', 'over the law'],
    rebusLayout: { type: 'stacked', top: 'YOU', bottom: 'THE LAW' }
  },
  {
    id: 'reb-18',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the middle word',
    hint: 'Stuck right between two opposing sides',
    answer: 'CAUGHT IN THE MIDDLE',
    acceptedAnswers: ['caught in the middle'],
    rebusLayout: { type: 'between', left: 'LEFT', center: 'CAUGHT', right: 'RIGHT' }
  },
  {
    id: 'reb-19',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the spacing',
    hint: 'Completely unobstructed, with lots of space between the letters',
    answer: 'WIDE OPEN',
    acceptedAnswers: ['wide open', 'open wide'],
    rebusLayout: { type: 'spaced', word: 'OPEN' }
  },
  {
    id: 'reb-20',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Common advice to move past a small disappointment',
    answer: 'GET OVER IT',
    acceptedAnswers: ['get over it'],
    rebusLayout: { type: 'stacked', top: 'GET', bottom: 'IT' }
  },
  {
    id: 'reb-21',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the direction of the word',
    hint: 'The bustling central district of a city, written vertically',
    answer: 'DOWNTOWN',
    acceptedAnswers: ['downtown', 'down town'],
    rebusLayout: { type: 'vertical', word: 'TOWN' }
  },
  {
    id: 'reb-22',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Feeling a bit sick or feverish today — read bottom beneath top',
    answer: 'UNDER THE WEATHER',
    acceptedAnswers: ['under the weather'],
    rebusLayout: { type: 'stacked', top: 'WEATHER', bottom: 'YOU' }
  },
  {
    id: 'reb-23',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at the direction of the word',
    hint: 'Make a wish when you spot one streaking down the night sky',
    answer: 'FALLING STAR',
    acceptedAnswers: ['falling star', 'shooting star'],
    rebusLayout: { type: 'vertical', word: 'STAR' }
  },
  {
    id: 'reb-24',
    pack: 'rebus',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'rebus',
    roundTitle: 'Visual Wordplay · Say What You See',
    prompt: 'Look at top vs. bottom',
    hint: 'Extra hours worked beyond your regular shift',
    answer: 'OVERTIME',
    acceptedAnswers: ['overtime', 'over time'],
    rebusLayout: { type: 'stacked', top: 'WORK', bottom: 'TIME' }
  },

  // ---- HOLLYWOOD MOVIES ----
  {
    id: 'ic-hw-1',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🚢  +  🧊  +  💔',
    hint: '1997 James Cameron ocean liner romance starring Leonardo DiCaprio',
    answer: 'TITANIC',
    acceptedAnswers: ['titanic']
  },
  {
    id: 'ic-hw-2',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🦖  +  🌴  +  🚙',
    hint: 'Steven Spielberg island theme park filled with cloned dinosaurs',
    answer: 'JURASSIC PARK',
    acceptedAnswers: ['jurassic park', 'jurassic world']
  },
  {
    id: 'ic-hw-3',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '😴  +  🌀  +  🏙️',
    hint: 'Christopher Nolan thriller about stealing secrets inside dreams',
    answer: 'INCEPTION',
    acceptedAnswers: ['inception']
  },
  {
    id: 'ic-hw-4',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🕶️  +  💊  +  💻',
    hint: 'Red pill or blue pill sci-fi classic starring Keanu Reeves',
    answer: 'THE MATRIX',
    acceptedAnswers: ['the matrix', 'matrix']
  },
  {
    id: 'ic-hw-5',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🌌  +  ⚔️  +  🤖',
    hint: 'Epic space saga with Jedi, lightsabers, and the Force',
    answer: 'STAR WARS',
    acceptedAnswers: ['star wars']
  },
  {
    id: 'ic-hw-6',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🔵  +  🌳  +  🛸',
    hint: 'James Cameron blockbuster set on the moon Pandora',
    answer: 'AVATAR',
    acceptedAnswers: ['avatar']
  },
  {
    id: 'ic-hw-7',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🦇  +  🃏  +  🌃',
    hint: 'Gotham City superhero showdown featuring Heath Ledger’s Joker',
    answer: 'THE DARK KNIGHT',
    acceptedAnswers: ['the dark knight', 'dark knight', 'batman']
  },
  {
    id: 'ic-hw-8',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '⚡  +  👓  +  🧙‍♂️',
    hint: 'Boy wizard who attends Hogwarts School of Witchcraft and Wizardry',
    answer: 'HARRY POTTER',
    acceptedAnswers: ['harry potter']
  },
  {
    id: 'ic-hw-9',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '✈️  +  🕶️  +  🔥',
    hint: 'Tom Cruise naval fighter pilot action classic',
    answer: 'TOP GUN',
    acceptedAnswers: ['top gun', 'top gun maverick']
  },
  {
    id: 'ic-hw-10',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '💍  +  🌋  +  🧙‍♂️',
    hint: 'Epic fantasy trilogy about destroying the One Ring in Mount Doom',
    answer: 'LORD OF THE RINGS',
    acceptedAnswers: ['lord of the rings', 'the lord of the rings', 'lotr']
  },
  {
    id: 'ic-hw-11',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🦈  +  🌊  +  🚤',
    hint: '1975 classic beach thriller with a famous two-note theme',
    answer: 'JAWS',
    acceptedAnswers: ['jaws']
  },
  {
    id: 'ic-hw-12',
    pack: 'hollywood',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Hollywood Movies',
    prompt: '🚗  +  ⚡  +  ⏰',
    hint: 'Time-traveling DeLorean adventure to 1955',
    answer: 'BACK TO THE FUTURE',
    acceptedAnswers: ['back to the future']
  },

  // ---- DISNEY & PIXAR MOVIES ----
  {
    id: 'ic-ds-1',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🦁  +  👑  +  🌅',
    hint: 'Simba’s journey to Pride Rock (“Hakuna Matata”)',
    answer: 'THE LION KING',
    acceptedAnswers: ['the lion king', 'lion king']
  },
  {
    id: 'ic-ds-2',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '❄️  +  👸  +  ⛄',
    hint: 'Elsa, Anna, and Olaf singing “Let It Go”',
    answer: 'FROZEN',
    acceptedAnswers: ['frozen']
  },
  {
    id: 'ic-ds-3',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🐠  +  🔍  +  🌊',
    hint: 'A clownfish father searches the ocean for his lost son',
    answer: 'FINDING NEMO',
    acceptedAnswers: ['finding nemo']
  },
  {
    id: 'ic-ds-4',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🤠  +  🚀  +  🧸',
    hint: 'Woody and Buzz Lightyear come alive when kids leave the room',
    answer: 'TOY STORY',
    acceptedAnswers: ['toy story']
  },
  {
    id: 'ic-ds-5',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🎈  +  🏠  +  👴',
    hint: 'Pixar adventure about flying a house to Paradise Falls with thousands of balloons',
    answer: 'UP',
    acceptedAnswers: ['up']
  },
  {
    id: 'ic-ds-6',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🪔  +  🧞‍♂️  +  🐒',
    hint: 'Three wishes, a magic carpet, and a blue Genie',
    answer: 'ALADDIN',
    acceptedAnswers: ['aladdin']
  },
  {
    id: 'ic-ds-7',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '⛵  +  🌊  +  🌺',
    hint: 'Polynesian wayfinder sailing across the Pacific with demigod Maui',
    answer: 'MOANA',
    acceptedAnswers: ['moana']
  },
  {
    id: 'ic-ds-8',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🐭  +  👨‍🍳  +  🥖',
    hint: 'A talented little rat who dreams of becoming a Paris chef',
    answer: 'RATATOUILLE',
    acceptedAnswers: ['ratatouille']
  },
  {
    id: 'ic-ds-9',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🎸  +  💀  +  🌼',
    hint: 'Pixar musical set during Día de los Muertos (“Remember Me”)',
    answer: 'COCO',
    acceptedAnswers: ['coco']
  },
  {
    id: 'ic-ds-10',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🌹  +  👹  +  🕯️',
    hint: 'Belle meets an enchanted castle and a cursed prince',
    answer: 'BEAUTY AND THE BEAST',
    acceptedAnswers: ['beauty and the beast']
  },
  {
    id: 'ic-ds-11',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🏎️  +  ⚡  +  🏁',
    hint: 'Lightning McQueen races on Route 66',
    answer: 'CARS',
    acceptedAnswers: ['cars']
  },
  {
    id: 'ic-ds-12',
    pack: 'disney',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Disney & Pixar',
    prompt: '🦋  +  🕯️  +  🏠',
    hint: 'The magical Madrigal family in Colombia (“We Don’t Talk About Bruno”)',
    answer: 'ENCANTO',
    acceptedAnswers: ['encanto']
  },

  // ---- INDIAN / BOLLYWOOD MOVIES ----
  {
    id: 'ic-bw-1',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '3️⃣  +  🎓  +  🤪',
    hint: 'Aamir Khan engineering college classic (“All Izz Well!”)',
    answer: '3 IDIOTS',
    acceptedAnswers: ['3 idiots', 'three idiots']
  },
  {
    id: 'ic-bw-2',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '{{mustard_train}}  +  🌻  +  💑',
    hint: 'Iconic SRK & Kajol romance (“Ja Simran, ja!”)',
    answer: 'DILWALE DULHANIA LE JAYENGE',
    acceptedAnswers: ['ddlj', 'dilwale dulhania le jayenge']
  },
  {
    id: 'ic-bw-3',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🏏  +  🇬🇧  +  🌧️',
    hint: 'Oscar-nominated cricket match against British officers over taxes',
    answer: 'LAGAAN',
    acceptedAnswers: ['lagaan']
  },
  {
    id: 'ic-bw-4',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🤼‍♀️  +  🏅  +  🇮🇳',
    hint: 'Phogat sisters wrestling biopic starring Aamir Khan',
    answer: 'DANGAL',
    acceptedAnswers: ['dangal']
  },
  {
    id: 'ic-bw-5',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🐎  +  🔫  +  🪙',
    hint: '1975 Jai & Veeru classic featuring Gabbar Singh',
    answer: 'SHOLAY',
    acceptedAnswers: ['sholay']
  },
  {
    id: 'ic-bw-6',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '👽  +  📻  +  ❓',
    hint: 'A friendly alien loses his remote control on Earth',
    answer: 'PK',
    acceptedAnswers: ['pk', 'peekay']
  },
  {
    id: 'ic-bw-7',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🏑  +  🇮🇳  +  🏆',
    hint: 'Shah Rukh Khan coaches the Indian women’s hockey team (“Sattar Minute”)',
    answer: 'CHAK DE INDIA',
    acceptedAnswers: ['chak de india', 'chak de']
  },
  {
    id: 'ic-bw-8',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🇪🇸  +  🍅  +  🤿',
    hint: 'Three best friends on a life-changing road trip across Spain',
    answer: 'ZINDAGI NA MILEGI DOBARA',
    acceptedAnswers: ['znmd', 'zindagi na milegi dobara']
  },
  {
    id: 'ic-bw-9',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '👑  +  🔥  +  💃',
    hint: 'Historical epic starring Deepika Padukone, Ranveer Singh & Shahid Kapoor',
    answer: 'PADMAAVAT',
    acceptedAnswers: ['padmaavat', 'padmavat']
  },
  {
    id: 'ic-bw-10',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '⭐  +  🎨  +  👦',
    hint: 'Heartwarming story of a young dyslexic artist and his inspiring teacher',
    answer: 'TAARE ZAMEEN PAR',
    acceptedAnswers: ['taare zameen par', 'like stars on earth']
  },
  {
    id: 'ic-bw-11',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🏀  +  🏕️  +  💌',
    hint: 'Classic SRK, Kajol & Rani Mukerji college-to-summer-camp romance (“Pyaar dosti hai”)',
    answer: 'KUCH KUCH HOTA HAI',
    acceptedAnswers: ['kuch kuch hota hai', 'kkhh']
  },
  {
    id: 'ic-bw-12',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🚁  +  🪔  +  👨‍👩‍👦‍👦',
    hint: 'Grand Raichand family drama (“It’s all about loving your parents”)',
    answer: 'KABHI KHUSHI KABHIE GHAM',
    acceptedAnswers: ['kabhi khushi kabhie gham', 'k3g', 'kabhi khushi kabhi gham']
  },
  {
    id: 'ic-bw-13',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '👻  +  💃  +  🏮',
    hint: 'Horror-comedy set in Chanderi (“O ____ kal aana!”)',
    answer: 'STREE',
    acceptedAnswers: ['stree', 'stree 2']
  },
  {
    id: 'ic-bw-14',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🧒  +  🚶‍♂️  +  🇵🇰',
    hint: 'Salman Khan crosses the border to reunite a mute little girl with her family',
    answer: 'BAJRANGI BHAIJAAN',
    acceptedAnswers: ['bajrangi bhaijaan', 'bajrangi bhaijan']
  },
  {
    id: 'ic-bw-15',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🩺  +  🤗  +  😎',
    hint: 'Sanjay Dutt goes to medical college preaching “Jadoo Ki Jhappi”',
    answer: 'MUNNA BHAI MBBS',
    acceptedAnswers: ['munna bhai mbbs', 'munnabhai mbbs', 'munna bhai']
  },
  {
    id: 'ic-bw-16',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🎤  +  🎧  +  🏙️',
    hint: 'Ranveer Singh plays an underground Mumbai street rapper (“Apna Time Aayega”)',
    answer: 'GULLY BOY',
    acceptedAnswers: ['gully boy']
  },
  {
    id: 'ic-bw-17',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '👑  +  🗼  +  🧳',
    hint: 'Kangana Ranaut goes on her solo honeymoon to Paris & Amsterdam',
    answer: 'QUEEN',
    acceptedAnswers: ['queen']
  },
  {
    id: 'ic-bw-18',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '📅  +  🥣  +  🕵️',
    hint: 'Suspense thriller where a father builds an airtight October 2nd alibi for his family',
    answer: 'DRISHYAM',
    acceptedAnswers: ['drishyam', 'drishyam 2']
  },
  {
    id: 'ic-bw-19',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🚲  +  🍬  +  🤫',
    hint: 'Sweet Darjeeling comedy-drama starring Ranbir Kapoor & Priyanka Chopra',
    answer: 'BARFI',
    acceptedAnswers: ['barfi', 'barfi!']
  },
  {
    id: 'ic-bw-20',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🩹  +  🚇  +  🔥',
    hint: 'Shah Rukh Khan’s dual-role action blockbuster directed by Atlee',
    answer: 'JAWAN',
    acceptedAnswers: ['jawan']
  },
  {
    id: 'ic-bw-21',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '{{gold_mine}}  +  🥇  +  👑',
    hint: 'Pan-Indian Kannada action epic starring Yash as Rocky Bhai in the gold mines',
    answer: 'KGF',
    acceptedAnswers: ['kgf', 'kgf chapter 1', 'kgf chapter 2', 'kolar gold fields']
  },
  {
    id: 'ic-bw-22',
    pack: 'bollywood',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Indian / Bollywood Movies',
    prompt: '🐗  +  🔥  +  🌳',
    hint: 'Rishab Shetty’s folklore action blockbuster set in coastal Karnataka’s sacred forest',
    answer: 'KANTARA',
    acceptedAnswers: ['kantara']
  },

  // ---- TELUGU MOVIES (TOLLYWOOD) ----
  {
    id: 'ic-te-1',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '{{waterfall}}  +  👶  +  ⚔️',
    hint: 'SS Rajamouli’s Mahishmati epic starring Prabhas (“Why did Kattappa…?”)',
    answer: 'BAAHUBALI',
    acceptedAnswers: ['baahubali', 'bahubali', 'baahubali the beginning']
  },
  {
    id: 'ic-te-2',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🔥  +  💧  +  🕺',
    hint: 'Oscar-winning “Naatu Naatu” blockbuster starring NTR & Ram Charan',
    answer: 'RRR',
    acceptedAnswers: ['rrr', 'rise roar revolt']
  },
  {
    id: 'ic-te-3',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '{{sandalwood_axe}}  +  🔥  +  🕺',
    hint: 'Allu Arjun’s red sandalwood action hit (“Thaggede Le!”)',
    answer: 'PUSHPA',
    acceptedAnswers: ['pushpa', 'pushpa the rise', 'pushpa the rule']
  },
  {
    id: 'ic-te-4',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🪰  +  ❤️  +  ⚔️',
    hint: 'A hero reincarnates as a tiny housefly to get revenge',
    answer: 'EEGA',
    acceptedAnswers: ['eega', 'makkhi']
  },
  {
    id: 'ic-te-5',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🚀  +  🏜️  +  🏹',
    hint: 'Futuristic sci-fi mythological epic set in 2898 AD starring Prabhas',
    answer: 'KALKI 2898 AD',
    acceptedAnswers: ['kalki', 'kalki 2898 ad', 'kalki 2898']
  },
  {
    id: 'ic-te-6',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🐎  +  ⚔️  +  💯',
    hint: 'Ram Charan plays a warrior reborn 400 years later fighting 100 soldiers',
    answer: 'MAGADHEERA',
    acceptedAnswers: ['magadheera']
  },
  {
    id: 'ic-te-7',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '💌  +  ❄️  +  🪖',
    hint: 'Timeless love story told through letters between a soldier and a princess',
    answer: 'SITA RAMAM',
    acceptedAnswers: ['sita ramam', 'sitaramam']
  },
  {
    id: 'ic-te-8',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🏰  +  👔  +  🎶',
    hint: 'Allu Arjun & Trivikram family entertainer featuring “Butta Bomma”',
    answer: 'ALA VAIKUNTHAPURRAMULOO',
    acceptedAnswers: ['ala vaikunthapurramuloo', 'avpl', 'ala vaikuntapuramlo']
  },
  {
    id: 'ic-te-9',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🌾  +  🎧  +  🏘️',
    hint: 'Ram Charan plays a partially deaf village motor-operator in the 1980s',
    answer: 'RANGASTHALAM',
    acceptedAnswers: ['rangasthalam']
  },
  {
    id: 'ic-te-10',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🎩  +  ✨  +  💍',
    hint: 'Classic 1957 Telugu mythological fantasy with Ghatotkacha’s magic',
    answer: 'MAYABAZAR',
    acceptedAnswers: ['mayabazar', 'maya bazar']
  },
  {
    id: 'ic-te-11',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🏏  +  🚂  +  👨‍👦',
    hint: 'Nani plays a 36-year-old cricketer making a comeback for his son’s dream',
    answer: 'JERSEY',
    acceptedAnswers: ['jersey']
  },
  {
    id: 'ic-te-12',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🔫  +  🕶️  +  👮',
    hint: 'Mahesh Babu’s iconic undercover cop blockbuster (“Okkasari commit ayithe…”)',
    answer: 'POKIRI',
    acceptedAnswers: ['pokiri']
  },
  {
    id: 'ic-te-13',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🎯  +  🚂  +  🏡',
    hint: 'Mahesh Babu plays a sharp hitman who takes shelter in a warm village family',
    answer: 'ATHADU',
    acceptedAnswers: ['athadu']
  },
  {
    id: 'ic-te-14',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🏠  +  🎎  +  ❤️',
    hint: 'Siddharth & Genelia’s beloved family rom-com about an overprotective father',
    answer: 'BOMMARILLU',
    acceptedAnswers: ['bommarillu']
  },
  {
    id: 'ic-te-15',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🩺  +  🏍️  +  😡',
    hint: 'Vijay Deverakonda plays a fiery young surgeon in Sandeep Reddy Vanga’s breakout hit',
    answer: 'ARJUN REDDY',
    acceptedAnswers: ['arjun reddy']
  },
  {
    id: 'ic-te-16',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🎞️  +  👑  +  💃',
    hint: 'National Award-winning biopic of legendary South Indian actress Savitri',
    answer: 'MAHANATI',
    acceptedAnswers: ['mahanati']
  },
  {
    id: 'ic-te-17',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🐒  +  💎  +  ⚡',
    hint: 'Prasanth Varma’s superhero hit set in the mythical village of Anjanadri',
    answer: 'HANU-MAN',
    acceptedAnswers: ['hanuman', 'hanu-man', 'hanu man']
  },
  {
    id: 'ic-te-18',
    pack: 'telugu',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Telugu Movies',
    prompt: '🏰  +  ⚔️  +  🤝',
    hint: 'Prabhas & Prithviraj’s dark action saga set in the dystopian city of Khansaar',
    answer: 'SALAAR',
    acceptedAnswers: ['salaar', 'salaar part 1', 'salaar ceasefire']
  },

  // ---- TAMIL MOVIES (KOLLYWOOD) ----
  {
    id: 'ic-ta-1',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🤖  +  ❤️  +  ⚡',
    hint: 'Rajinikanth plays scientist Vaseegaran and humanoid robot Chitti',
    answer: 'ENTHIRAN',
    acceptedAnswers: ['enthiran', 'robot', 'endhiran']
  },
  {
    id: 'ic-ta-2',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🦅  +  🔫  +  🕶️',
    hint: 'Kamal Haasan action thriller directed by Lokesh Kanagaraj (“Once upon a time…”)',
    answer: 'VIKRAM',
    acceptedAnswers: ['vikram']
  },
  {
    id: 'ic-ta-3',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🦁  +  ☕  +  🍫',
    hint: 'Vijay plays a quiet café owner in Himachal with a fiery past',
    answer: 'LEO',
    acceptedAnswers: ['leo']
  },
  {
    id: 'ic-ta-4',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '⛓️  +  🕶️  +  🐅',
    hint: 'Rajinikanth plays retired prison officer “Tiger” Muthuvel Pandian',
    answer: 'JAILER',
    acceptedAnswers: ['jailer']
  },
  {
    id: 'ic-ta-5',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '👑  +  ⛵  +  ⚔️',
    hint: 'Mani Ratnam’s Chola Empire historical epic based on Kalki’s novel',
    answer: 'PONNIYIN SELVAN',
    acceptedAnswers: ['ponniyin selvan', 'ps1', 'ps2']
  },
  {
    id: 'ic-ta-6',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🚚  +  🍛  +  🌙',
    hint: 'Karthi drives a lorry through one intense night to save poisoned police officers',
    answer: 'KAITHI',
    acceptedAnswers: ['kaithi']
  },
  {
    id: 'ic-ta-7',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '💰  +  🕶️  +  🪙',
    hint: 'Shankar & Rajinikanth blockbuster (“The Boss”)',
    answer: 'SIVAJI',
    acceptedAnswers: ['sivaji', 'sivaji the boss']
  },
  {
    id: 'ic-ta-8',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '✈️  +  🔥  +  💡',
    hint: 'Suriya’s inspiring drama about launching a low-cost airline',
    answer: 'SOORARAI POTTRU',
    acceptedAnswers: ['soorarai pottru', 'suraarai pottru']
  },
  {
    id: 'ic-ta-9',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🎓  +  🥊  +  🥁',
    hint: 'Vijay plays college professor JD clashing with Bhavani',
    answer: 'MASTER',
    acceptedAnswers: ['master']
  },
  {
    id: 'ic-ta-10',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '📷  +  🏫  +  💛',
    hint: 'Nostalgic school reunion romance starring Vijay Sethupathi & Trisha',
    answer: '96',
    acceptedAnswers: ['96', 'ninety six']
  },
  {
    id: 'ic-ta-11',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '⚖️  +  🎭  +  🐃',
    hint: 'Vikram plays a law-abiding lawyer with three split personalities punishing corruption',
    answer: 'ANNIYAN',
    acceptedAnswers: ['anniyan', 'aparichit', 'aparichitudu']
  },
  {
    id: 'ic-ta-12',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '📸  +  ✍️  +  🧠',
    hint: 'Suriya plays a businessman with 15-minute short-term memory loss using Polaroids & tattoos',
    answer: 'GHAJINI',
    acceptedAnswers: ['ghajini']
  },
  {
    id: 'ic-ta-13',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '{{auto_rickshaw}}  +  {{sunglasses_flip}}  +  👑',
    hint: 'Rajinikanth plays a humble auto driver with a legendary Mumbai underworld past',
    answer: 'BAASHA',
    acceptedAnswers: ['baasha', 'basha', 'baashha']
  },
  {
    id: 'ic-ta-14',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '💈  +  🗑️  +  🕵️',
    hint: 'Vijay Sethupathi plays a barber reporting his missing “Lakshmi” dustbin in a twisty thriller',
    answer: 'MAHARAJA',
    acceptedAnswers: ['maharaja']
  },
  {
    id: 'ic-ta-15',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🎩  +  🩺  +  🐂',
    hint: 'Vijay plays triple roles (village chief, doctor, magician) in Atlee’s blockbuster',
    answer: 'MERSAL',
    acceptedAnswers: ['mersal']
  },
  {
    id: 'ic-ta-16',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🔫  +  🪖  +  🏙️',
    hint: 'Vijay plays an Army intelligence captain dismantling sleeper cells in Mumbai (“I’m waiting”)',
    answer: 'THUPPAKKI',
    acceptedAnswers: ['thuppakki', 'thuppaki']
  },
  {
    id: 'ic-ta-17',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🌹  +  🏔️  +  🎵',
    hint: 'Mani Ratnam’s Kashmir drama that introduced A. R. Rahman’s legendary music',
    answer: 'ROJA',
    acceptedAnswers: ['roja']
  },
  {
    id: 'ic-ta-18',
    pack: 'tamil',
    regions: ['in', 'global', 'us', 'uk_eu', 'ca', 'au'],
    kind: 'emoji_clue',
    roundTitle: 'Tamil Movies',
    prompt: '🎸  +  🚂  +  💪',
    hint: 'Suriya’s father-son musical coming-of-age classic directed by Gautham Vasudev Menon',
    answer: 'VAARANAM AAYIRAM',
    acceptedAnswers: ['vaaranam aayiram', 'varanam aayiram', 'surya son of krishnan']
  },

  // ---- ACTORS & CELEBRITIES ----
  {
    id: 'ic-ac-1',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '✈️  +  🏃‍♂️  +  💥',
    hint: 'Hollywood action icon of Mission: Impossible and Top Gun',
    answer: 'TOM CRUISE',
    acceptedAnswers: ['tom cruise']
  },
  {
    id: 'ic-ac-2',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '👑  +  {{mustard_train}}  +  🤗',
    hint: 'Bollywood’s “King Khan” famous for his open-arms signature pose',
    answer: 'SHAH RUKH KHAN',
    acceptedAnswers: ['shah rukh khan', 'srk', 'shahrukh khan']
  },
  {
    id: 'ic-ac-3',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '{{sunglasses_flip}}  +  🤖  +  👑',
    hint: 'Superstar of Tamil cinema famous for flipping sunglasses in style',
    answer: 'RAJINIKANTH',
    acceptedAnswers: ['rajinikanth', 'rajini', 'superstar rajinikanth']
  },
  {
    id: 'ic-ac-4',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '🪨  +  💪  +  🎬',
    hint: 'Former wrestling champion turned Hollywood blockbuster star',
    answer: 'DWAYNE JOHNSON',
    acceptedAnswers: ['dwayne johnson', 'the rock', 'rock']
  },
  {
    id: 'ic-ac-5',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '🎸  +  🎤  +  ✨',
    hint: 'Pop megastar behind the Eras Tour and “Shake It Off”',
    answer: 'TAYLOR SWIFT',
    acceptedAnswers: ['taylor swift']
  },
  {
    id: 'ic-ac-6',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '{{waterfall}}  +  ⚔️  +  👑',
    hint: 'Pan-Indian Telugu superstar of Baahubali, Salaar & Kalki',
    answer: 'PRABHAS',
    acceptedAnswers: ['prabhas']
  },
  {
    id: 'ic-ac-7',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '🚢  +  🐺  +  🏆',
    hint: 'Oscar-winning star of Titanic, Inception & The Revenant',
    answer: 'LEONARDO DICAPRIO',
    acceptedAnswers: ['leonardo dicaprio', 'leo dicaprio']
  },
  {
    id: 'ic-ac-8',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '{{sandalwood_axe}}  +  🔥  +  🕺',
    hint: 'National Award-winning Telugu “Icon Star” of Pushpa',
    answer: 'ALLU ARJUN',
    acceptedAnswers: ['allu arjun', 'bunny']
  },
  {
    id: 'ic-ac-9',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '🤖  +  ❤️  +  🕶️',
    hint: 'Hollywood actor who brought Iron Man / Tony Stark to life',
    answer: 'ROBERT DOWNEY JR',
    acceptedAnswers: ['robert downey jr', 'rdj', 'robert downey junior']
  },
  {
    id: 'ic-ac-10',
    pack: 'actors',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Actors & Stars',
    prompt: '🥋  +  😂  +  🎬',
    hint: 'Legendary martial arts comedy stunt master from Rush Hour',
    answer: 'JACKIE CHAN',
    acceptedAnswers: ['jackie chan']
  },

  // ---- FAMOUS CHARACTERS ----
  {
    id: 'ic-ch-1',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🕷️  +  🕸️  +  🏙️',
    hint: 'Friendly neighborhood web-slinging superhero Peter Parker',
    answer: 'SPIDER-MAN',
    acceptedAnswers: ['spider-man', 'spiderman', 'spider man']
  },
  {
    id: 'ic-ch-2',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🦇  +  🚗  +  🌃',
    hint: 'Bruce Wayne’s caped crusader protector of Gotham City',
    answer: 'BATMAN',
    acceptedAnswers: ['batman', 'bat man']
  },
  {
    id: 'ic-ch-3',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '⚡  +  🐭  +  💛',
    hint: 'Ash Ketchum’s famous yellow electric Pokémon partner',
    answer: 'PIKACHU',
    acceptedAnswers: ['pikachu']
  },
  {
    id: 'ic-ch-4',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🏴‍☠️  +  🧭  +  ⛵',
    hint: 'Eccentric captain of the Black Pearl in Pirates of the Caribbean',
    answer: 'JACK SPARROW',
    acceptedAnswers: ['jack sparrow', 'captain jack sparrow']
  },
  {
    id: 'ic-ch-5',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🧤  +  💎  +  🫰',
    hint: 'Purple Marvel titan seeking all six Infinity Stones',
    answer: 'THANOS',
    acceptedAnswers: ['thanos']
  },
  {
    id: 'ic-ch-6',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🍄  +  🔧  +  👑',
    hint: 'Nintendo’s red-capped plumber who rescues Princess Peach',
    answer: 'MARIO',
    acceptedAnswers: ['mario', 'super mario']
  },
  {
    id: 'ic-ch-7',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🔍  +  🎻  +  🇬🇧',
    hint: 'Brilliant London detective living at 221B Baker Street',
    answer: 'SHERLOCK HOLMES',
    acceptedAnswers: ['sherlock holmes', 'sherlock']
  },
  {
    id: 'ic-ch-8',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🖤  +  ⚔️  +  🫁',
    hint: 'Iconic Star Wars villain in black armor (“I am your father”)',
    answer: 'DARTH VADER',
    acceptedAnswers: ['darth vader', 'vader']
  },
  {
    id: 'ic-ch-9',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🐭  +  🧤  +  🎀',
    hint: 'Walt Disney’s iconic cheerful mouse mascot',
    answer: 'MICKEY MOUSE',
    acceptedAnswers: ['mickey mouse', 'mickey']
  },
  {
    id: 'ic-ch-10',
    pack: 'characters',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'emoji_clue',
    roundTitle: 'Famous Characters',
    prompt: '🔨  +  ⚡  +  🌩️',
    hint: 'Asgardian God of Thunder wielding Mjolnir',
    answer: 'THOR',
    acceptedAnswers: ['thor']
  }
];

// ============================================================
// 1B. WORD SCRAMBLE CHALLENGE BANK (Separate Game #2!)
// Pure 3D Scrambled Letter Tiles — Hints hidden until asked!
// ============================================================
export const WORD_SCRAMBLE_PACKS = [
  { id: 'regional', label: 'Location Favorites', emoji: '📍' },
  { id: 'hollywood', label: 'Hollywood Movies', emoji: '🎬' },
  { id: 'disney', label: 'Disney & Pixar', emoji: '🏰' },
  { id: 'bollywood', label: 'Indian / Bollywood', emoji: '🎞️' },
  { id: 'telugu', label: 'Telugu Movies', emoji: '🔥' },
  { id: 'tamil', label: 'Tamil Movies', emoji: '⚡' },
  { id: 'actors', label: 'Actors & Stars', emoji: '🌟' },
  { id: 'characters', label: 'Famous Characters', emoji: '🦸' },
  { id: 'party', label: 'Party & Food', emoji: '🎉' },
  { id: 'kids', label: 'Kids & Animals', emoji: '🚀' },
  { id: 'holidays', label: 'Holidays & Seasons', emoji: '🎄' },
  { id: 'all', label: 'All Word Scrambles', emoji: '🔤' }
];

function deterministicScramble(word) {
  const letters = word.replace(/[^A-Z]/g, '').split('');
  if (letters.length <= 2) return letters.reverse().join('  ');
  // Deterministic non-identity rotation + pairwise swap so it NEVER equals the original word
  const out = [...letters];
  for (let i = 0; i < out.length; i++) {
    const j = (i * 3 + 2) % out.length;
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.join('') === letters.join('')) {
    [out[0], out[out.length - 1]] = [out[out.length - 1], out[0]];
  }
  return out.join('  ');
}

function makeScrambleCard(id, pack, roundTitle, answer, hint, extraAccepted = []) {
  const clean = answer.toUpperCase();
  const isIndianPack = pack === 'bollywood' || pack === 'telugu' || pack === 'tamil';
  return {
    id,
    pack,
    regions: isIndianPack ? ['in', 'global', 'us', 'uk_eu', 'ca', 'au'] : ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle,
    prompt: deterministicScramble(clean),
    hint,
    answer: clean,
    acceptedAnswers: [clean.toLowerCase(), ...extraAccepted.map((x) => x.toLowerCase())]
  };
}

export const WORD_SCRAMBLE_BANK = [
  {
    id: 'ws-1',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Party & Celebration Scramble',
    prompt: 'T  R  A  P  Y',
    hint: '🎉 A fun gathering with friends, music & cake',
    answer: 'PARTY',
    acceptedAnswers: ['party']
  },
  {
    id: 'ws-2',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Party & Celebration Scramble',
    prompt: 'C  I  M  S  U',
    hint: '🎵 Melodies and beats you dance to',
    answer: 'MUSIC',
    acceptedAnswers: ['music']
  },
  {
    id: 'ws-3',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Countdown Scramble',
    prompt: 'G  I  H  N  D  M  T  I',
    hint: '🕛 12:00 AM when the New Year begins',
    answer: 'MIDNIGHT',
    acceptedAnswers: ['midnight', 'mid night']
  },
  {
    id: 'ws-4',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Movie Night Snack Scramble',
    prompt: 'C  O  P  P  N  R  O',
    hint: '🍿 Buttery crunchy snack at the movie theater',
    answer: 'POPCORN',
    acceptedAnswers: ['popcorn', 'pop corn']
  },
  {
    id: 'ws-5',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Celebration Scramble',
    prompt: 'T  E  F  T  I  C  O  N',
    hint: '🎊 Tiny colorful paper streamers tossed in the air',
    answer: 'CONFETTI',
    acceptedAnswers: ['confetti']
  },
  {
    id: 'ws-6',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au'],
    kind: 'scramble',
    roundTitle: 'Breakfast Favorite Scramble',
    prompt: 'C  A  N  P  A  K  E  S',
    hint: '🥞 Fluffy stack served warm with butter and syrup',
    answer: 'PANCAKES',
    acceptedAnswers: ['pancakes', 'pancake']
  },
  {
    id: 'ws-7',
    pack: 'regional',
    regions: ['us', 'ca', 'global'],
    kind: 'scramble',
    roundTitle: 'USA Landmark & Travel Scramble',
    prompt: 'L  O  H  L  Y  W  O  D  O',
    hint: '🎬 Famous Los Angeles hillside sign and movie capital',
    answer: 'HOLLYWOOD',
    acceptedAnswers: ['hollywood']
  },
  {
    id: 'ws-8',
    pack: 'regional',
    regions: ['us', 'ca', 'global'],
    kind: 'scramble',
    roundTitle: 'Cookout Food Scramble',
    prompt: 'B  E  R  C  A  B  U  E',
    hint: '🍔 Backyard grilling feast on summer weekends',
    answer: 'BARBECUE',
    acceptedAnswers: ['barbecue', 'bbq']
  },
  {
    id: 'ws-9',
    pack: 'regional',
    regions: ['us', 'ca', 'au', 'uk_eu', 'global'],
    kind: 'scramble',
    roundTitle: 'Game Night Scramble',
    prompt: 'P  I  H  C  A  M  O  N',
    hint: '🏆 The #1 winner holding the gold trophy!',
    answer: 'CHAMPION',
    acceptedAnswers: ['champion']
  },
  {
    id: 'ws-10',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Sweet Treat Scramble',
    prompt: 'C  O  C  H  O  T  A  L  E',
    hint: '🍫 Rich cocoa sweet treat loved around the world',
    answer: 'CHOCOLATE',
    acceptedAnswers: ['chocolate']
  },
  {
    id: 'ws-11',
    pack: 'party',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Outdoor Fun Scramble',
    prompt: 'V  A  C  A  N  O  T  I',
    hint: '🏖️ Packing your bags for a relaxing family trip',
    answer: 'VACATION',
    acceptedAnswers: ['vacation']
  },
  {
    id: 'ws-12',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Kids Animal Scramble',
    prompt: 'P  E  L  E  H  A  N  T',
    hint: '🐘 Largest land animal with big ears and a trunk',
    answer: 'ELEPHANT',
    acceptedAnswers: ['elephant']
  },
  {
    id: 'ws-13',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Kids Space Scramble',
    prompt: 'T  O  R  C  K  E',
    hint: '🚀 Blasts astronauts high into orbit',
    answer: 'ROCKET',
    acceptedAnswers: ['rocket']
  },
  {
    id: 'ws-14',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Kids Dinosaur Scramble',
    prompt: 'S  A  U  R  D  I  N  O',
    hint: '🦖 Prehistoric giant like T-Rex or Triceratops',
    answer: 'DINOSAUR',
    acceptedAnswers: ['dinosaur']
  },
  {
    id: 'ws-15',
    pack: 'kids',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Kids Ocean Scramble',
    prompt: 'P  H  I  N  D  O  L',
    hint: '🐬 Smart, playful ocean mammal that leaps over waves',
    answer: 'DOLPHIN',
    acceptedAnswers: ['dolphin']
  },
  {
    id: 'ws-16',
    pack: 'holidays',
    regions: ['us', 'ca', 'global'],
    kind: 'scramble',
    roundTitle: 'Thanksgiving Scramble',
    prompt: 'T  U  R  Y  E  K',
    hint: '🦃 Traditional centerpiece roast of Thanksgiving dinner',
    answer: 'TURKEY',
    acceptedAnswers: ['turkey']
  },
  {
    id: 'ws-17',
    pack: 'holidays',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au'],
    kind: 'scramble',
    roundTitle: 'Winter Scramble',
    prompt: 'W  O  N  S  F  L  A  K  E',
    hint: '❄️ Six-sided icy crystal falling from winter clouds',
    answer: 'SNOWFLAKE',
    acceptedAnswers: ['snowflake', 'snow flake']
  },
  {
    id: 'ws-18',
    pack: 'holidays',
    regions: ['us', 'ca', 'uk_eu', 'global'],
    kind: 'scramble',
    roundTitle: 'Autumn Scramble',
    prompt: 'K  I  N  P  U  M  P',
    hint: '🎃 Bright orange gourd carved in October and baked into pie',
    answer: 'PUMPKIN',
    acceptedAnswers: ['pumpkin']
  },
  {
    id: 'ws-19',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Superhero Scramble',
    prompt: 'N  E  A  V  E  R  G  S',
    hint: '🦸 Marvel’s Earth’s Mightiest Heroes team',
    answer: 'AVENGERS',
    acceptedAnswers: ['avengers', 'the avengers']
  },
  {
    id: 'ws-20',
    pack: 'movies',
    regions: ['us', 'global', 'ca', 'uk_eu', 'au', 'in'],
    kind: 'scramble',
    roundTitle: 'Adventure Scramble',
    prompt: 'T  R  E  A  S  U  E  R',
    hint: '🗺️ Chest of gold coins hidden on a pirate island',
    answer: 'TREASURE',
    acceptedAnswers: ['treasure']
  },
  {
    id: 'ws-21',
    pack: 'regional',
    regions: ['uk_eu', 'global'],
    kind: 'scramble',
    roundTitle: 'UK & Europe Scramble',
    prompt: 'D  O  N  L  O  N',
    hint: '🎡 Capital city home to Tower Bridge and Big Ben',
    answer: 'LONDON',
    acceptedAnswers: ['london']
  },
  {
    id: 'ws-22',
    pack: 'regional',
    regions: ['au', 'global'],
    kind: 'scramble',
    roundTitle: 'Australia Scramble',
    prompt: 'G  A  R  O  O  K  A  N',
    hint: '🦘 Famous hopping Australian marsupial',
    answer: 'KANGAROO',
    acceptedAnswers: ['kangaroo']
  },
  {
    id: 'ws-23',
    pack: 'regional',
    regions: ['in'],
    kind: 'scramble',
    roundTitle: 'South Asian Snack Scramble',
    prompt: 'S  A  S  O  M  A',
    hint: '🥟 Crispy golden triangle pastry filled with spiced potatoes',
    answer: 'SAMOSA',
    acceptedAnswers: ['samosa']
  },
  {
    id: 'ws-24',
    pack: 'regional',
    regions: ['in'],
    kind: 'scramble',
    roundTitle: 'Festival Art Scramble',
    prompt: 'G  O  L  A  N  R  I',
    hint: '🌺 Colorful festive floor pattern at the entrance of homes',
    answer: 'RANGOLI',
    acceptedAnswers: ['rangoli']
  },

  // ---- HOLLYWOOD MOVIES SCRAMBLE ----
  makeScrambleCard('ws-hw-1', 'hollywood', 'Hollywood Movies', 'TITANIC', '🚢 Famous 1997 ocean liner romance'),
  makeScrambleCard('ws-hw-2', 'hollywood', 'Hollywood Movies', 'INCEPTION', '🌀 Christopher Nolan dream-heist thriller'),
  makeScrambleCard('ws-hw-3', 'hollywood', 'Hollywood Movies', 'AVATAR', '🔵 Sci-fi epic set on Pandora'),
  makeScrambleCard('ws-hw-4', 'hollywood', 'Hollywood Movies', 'GLADIATOR', '⚔️ Roman Colosseum Oscar winner starring Russell Crowe'),
  makeScrambleCard('ws-hw-5', 'hollywood', 'Hollywood Movies', 'INTERSTELLAR', '🌌 Wormhole space odyssey starring Matthew McConaughey'),
  makeScrambleCard('ws-hw-6', 'hollywood', 'Hollywood Movies', 'AVENGERS', '🛡️ Earth’s Mightiest Heroes team-up'),
  makeScrambleCard('ws-hw-7', 'hollywood', 'Hollywood Movies', 'MATRIX', '🕶️ Sci-fi classic with Neo and the red pill', ['the matrix']),
  makeScrambleCard('ws-hw-8', 'hollywood', 'Hollywood Movies', 'ROCKY', '🥊 Underdog Philadelphia boxing classic'),
  makeScrambleCard('ws-hw-9', 'hollywood', 'Hollywood Movies', 'JURASSIC', '🦖 Iconic dinosaur theme park franchise', ['jurassic park']),
  makeScrambleCard('ws-hw-10', 'hollywood', 'Hollywood Movies', 'GRAVITY', '👩‍🚀 Space survival thriller starring Sandra Bullock'),

  // ---- DISNEY & PIXAR SCRAMBLE ----
  makeScrambleCard('ws-ds-1', 'disney', 'Disney & Pixar', 'FROZEN', '❄️ Elsa, Anna, and Olaf’s icy kingdom'),
  makeScrambleCard('ws-ds-2', 'disney', 'Disney & Pixar', 'ALADDIN', '🪔 Magic lamp, Genie, and flying carpet'),
  makeScrambleCard('ws-ds-3', 'disney', 'Disney & Pixar', 'MOANA', '⛵ Pacific island navigator sailing with Maui'),
  makeScrambleCard('ws-ds-4', 'disney', 'Disney & Pixar', 'ENCANTO', '🦋 Magical Madrigal family in Colombia'),
  makeScrambleCard('ws-ds-5', 'disney', 'Disney & Pixar', 'TANGLED', '💇‍♀️ Rapunzel’s golden glowing hair adventure'),
  makeScrambleCard('ws-ds-6', 'disney', 'Disney & Pixar', 'MULAN', '⚔️ Brave warrior who saves China'),
  makeScrambleCard('ws-ds-7', 'disney', 'Disney & Pixar', 'ZOOTOPIA', '🦊 Bunny cop Judy Hopps & fox Nick Wilde'),
  makeScrambleCard('ws-ds-8', 'disney', 'Disney & Pixar', 'CINDERELLA', '👠 Glass slipper and midnight pumpkin carriage'),
  makeScrambleCard('ws-ds-9', 'disney', 'Disney & Pixar', 'RATATOUILLE', '🐭 Little chef Remy in Paris'),
  makeScrambleCard('ws-ds-10', 'disney', 'Disney & Pixar', 'PINOCCHIO', '🤥 Wooden puppet who dreams of becoming a real boy'),

  // ---- INDIAN / BOLLYWOOD SCRAMBLE ----
  makeScrambleCard('ws-bw-1', 'bollywood', 'Indian / Bollywood', 'DANGAL', '🤼‍♀️ Phogat sisters wrestling biopic'),
  makeScrambleCard('ws-bw-2', 'bollywood', 'Indian / Bollywood', 'LAGAAN', '🏏 Oscar-nominated village cricket epic'),
  makeScrambleCard('ws-bw-3', 'bollywood', 'Indian / Bollywood', 'SHOLAY', '🐎 1975 classic featuring Jai, Veeru & Gabbar'),
  makeScrambleCard('ws-bw-4', 'bollywood', 'Indian / Bollywood', 'SWADES', '💡 NASA engineer returns to an Indian village'),
  makeScrambleCard('ws-bw-5', 'bollywood', 'Indian / Bollywood', 'BARFI', '🚲 Charming silent-comedy romance starring Ranbir Kapoor'),
  makeScrambleCard('ws-bw-6', 'bollywood', 'Indian / Bollywood', 'JAWAN', '🔥 High-octane Shah Rukh Khan action blockbuster'),
  makeScrambleCard('ws-bw-7', 'bollywood', 'Indian / Bollywood', 'PATHAAN', '✈️ YRF spy thriller starring SRK & Deepika'),
  makeScrambleCard('ws-bw-8', 'bollywood', 'Indian / Bollywood', 'PADMAAVAT', '👑 Sanjay Leela Bhansali royal historical drama'),
  makeScrambleCard('ws-bw-9', 'bollywood', 'Indian / Bollywood', 'QUEEN', '🗼 Kangana Ranaut’s solo honeymoon adventure in Paris'),
  makeScrambleCard('ws-bw-10', 'bollywood', 'Indian / Bollywood', 'DRISHYAM', '🕵️ Gripping family suspense thriller'),

  // ---- TELUGU MOVIES SCRAMBLE ----
  makeScrambleCard('ws-te-1', 'telugu', 'Telugu Movies', 'BAAHUBALI', '⚔️ SS Rajamouli’s Mahishmati epic', ['bahubali']),
  makeScrambleCard('ws-te-2', 'telugu', 'Telugu Movies', 'PUSHPA', '🔥 Allu Arjun action blockbuster (“Thaggede Le!”)'),
  makeScrambleCard('ws-te-3', 'telugu', 'Telugu Movies', 'MAGADHEERA', '🐎 Ram Charan’s warrior reincarnation epic'),
  makeScrambleCard('ws-te-4', 'telugu', 'Telugu Movies', 'KALKI', '🚀 2898 AD sci-fi mythological blockbuster starring Prabhas', ['kalki 2898 ad']),
  makeScrambleCard('ws-te-5', 'telugu', 'Telugu Movies', 'SALAAR', '⚡ Prashanth Neel action drama starring Prabhas'),
  makeScrambleCard('ws-te-6', 'telugu', 'Telugu Movies', 'MAYABAZAR', '🎩 Legendary 1957 Telugu fantasy classic'),
  makeScrambleCard('ws-te-7', 'telugu', 'Telugu Movies', 'RANGASTHALAM', '🌾 1980s rural drama starring Ram Charan'),
  makeScrambleCard('ws-te-8', 'telugu', 'Telugu Movies', 'POKIRI', '🕶️ Mahesh Babu’s blockbuster undercover cop hit'),
  makeScrambleCard('ws-te-9', 'telugu', 'Telugu Movies', 'ATHADU', '🎯 Mahesh Babu’s cult classic action thriller'),
  makeScrambleCard('ws-te-10', 'telugu', 'Telugu Movies', 'DEVARA', '🌊 Jr. NTR coastal action saga'),

  // ---- TAMIL MOVIES SCRAMBLE ----
  makeScrambleCard('ws-ta-1', 'tamil', 'Tamil Movies', 'VIKRAM', '🦅 Kamal Haasan & Lokesh Kanagaraj action hit'),
  makeScrambleCard('ws-ta-2', 'tamil', 'Tamil Movies', 'JAILER', '🕶️ Rajinikanth plays retired officer Muthuvel Pandian'),
  makeScrambleCard('ws-ta-3', 'tamil', 'Tamil Movies', 'ENTHIRAN', '🤖 Rajinikanth sci-fi classic featuring Chitti the Robot', ['robot']),
  makeScrambleCard('ws-ta-4', 'tamil', 'Tamil Movies', 'MASTER', '🎓 Vijay vs. Vijay Sethupathi campus showdown'),
  makeScrambleCard('ws-ta-5', 'tamil', 'Tamil Movies', 'KAITHI', '🚚 Karthi’s single-night action thriller'),
  makeScrambleCard('ws-ta-6', 'tamil', 'Tamil Movies', 'SIVAJI', '💰 Shankar & Rajinikanth blockbuster (“The Boss”)'),
  makeScrambleCard('ws-ta-7', 'tamil', 'Tamil Movies', 'BAASHA', '🛺 Iconic 1995 Rajinikanth gangster classic', ['basha']),
  makeScrambleCard('ws-ta-8', 'tamil', 'Tamil Movies', 'MERSAL', '🎩 Vijay’s triple-role blockbuster'),
  makeScrambleCard('ws-ta-9', 'tamil', 'Tamil Movies', 'GHILLI', '🏃 Classic Vijay kabaddi action entertainer'),
  makeScrambleCard('ws-ta-10', 'tamil', 'Tamil Movies', 'ANNIYAN', '⚖️ Vikram’s psychological vigilante thriller'),

  // ---- ACTORS & STARS SCRAMBLE ----
  makeScrambleCard('ws-ac-1', 'actors', 'Actors & Stars', 'PRABHAS', '⚔️ Pan-Indian Telugu star of Baahubali & Kalki'),
  makeScrambleCard('ws-ac-2', 'actors', 'Actors & Stars', 'RAJINIKANTH', '🕶️ Iconic Superstar of Indian cinema'),
  makeScrambleCard('ws-ac-3', 'actors', 'Actors & Stars', 'ZENDAYA', '🌟 Star of Dune, Spider-Man & Challengers'),
  makeScrambleCard('ws-ac-4', 'actors', 'Actors & Stars', 'DICAPRIO', '🏆 Oscar-winning star of Titanic & Inception', ['leonardo dicaprio']),
  makeScrambleCard('ws-ac-5', 'actors', 'Actors & Stars', 'BEYONCE', '🎤 Global music superstar (“Single Ladies”, “Halo”)'),
  makeScrambleCard('ws-ac-6', 'actors', 'Actors & Stars', 'CHIRANJEEVI', '👑 Telugu cinema’s legendary “Megastar”'),
  makeScrambleCard('ws-ac-7', 'actors', 'Actors & Stars', 'BACHCHAN', '🎬 Legendary Bollywood “Shahenshah”', ['amitabh bachchan']),
  makeScrambleCard('ws-ac-8', 'actors', 'Actors & Stars', 'CRUISE', '✈️ Star of Top Gun & Mission: Impossible', ['tom cruise']),
  makeScrambleCard('ws-ac-9', 'actors', 'Actors & Stars', 'DEEPIKA', '✨ Star of Om Shanti Om, Padmaavat & Kalki', ['deepika padukone']),
  makeScrambleCard('ws-ac-10', 'actors', 'Actors & Stars', 'SHAKIRA', '💃 Colombian global pop star (“Waka Waka”)'),

  // ---- FAMOUS CHARACTERS SCRAMBLE ----
  makeScrambleCard('ws-ch-1', 'characters', 'Famous Characters', 'BATMAN', '🦇 Gotham City’s Caped Crusader'),
  makeScrambleCard('ws-ch-2', 'characters', 'Famous Characters', 'PIKACHU', '⚡ Famous yellow electric Pokémon'),
  makeScrambleCard('ws-ch-3', 'characters', 'Famous Characters', 'SPIDERMAN', '🕷️ Web-slinging hero of New York', ['spider-man', 'spider man']),
  makeScrambleCard('ws-ch-4', 'characters', 'Famous Characters', 'HERMIONE', '📚 Brilliant witch & best friend of Harry Potter', ['hermione granger']),
  makeScrambleCard('ws-ch-5', 'characters', 'Famous Characters', 'THANOS', '🧤 Marvel villain who collected the Infinity Stones'),
  makeScrambleCard('ws-ch-6', 'characters', 'Famous Characters', 'SHERLOCK', '🔍 Legendary Baker Street detective', ['sherlock holmes']),
  makeScrambleCard('ws-ch-7', 'characters', 'Famous Characters', 'SIMBA', '🦁 Lion cub destined to be King of Pride Rock'),
  makeScrambleCard('ws-ch-8', 'characters', 'Famous Characters', 'SUPERMAN', '🦸 Man of Steel from planet Krypton'),
  makeScrambleCard('ws-ch-9', 'characters', 'Famous Characters', 'GANDALF', '🧙‍♂️ Wise wizard of Middle-earth'),
  makeScrambleCard('ws-ch-10', 'characters', 'Famous Characters', 'SHREK', '🟢 Lovable green swamp ogre')
];

// ============================================================
// 2. LOCATION-AWARE VERIFIED GK BANK
// Prioritizes questions matching the host's chosen Location!
// ============================================================
export const GK_CATEGORIES = [
  'Location & World Mix',
  'Geography & Landmarks',
  'History & Pioneers',
  'Civics & Government',
  'Science & Space',
  'Sports & Pop Culture'
];

export const VERIFIED_GK_BANK = [
  // ---- UNITED STATES & NORTH AMERICA ----
  {
    id: 'gk-us-1',
    category: 'Geography & Landmarks',
    regions: ['us', 'ca', 'global'],
    difficulty: 'teens',
    question: 'Which U.S. state has the longest coastline and the most active volcanoes?',
    options: ['California', 'Hawaii', 'Alaska', 'Florida'],
    correctIndex: 2,
    hint: 'It is the largest U.S. state by land area, located in the far northwest.',
    didYouKnow: 'Alaska’s jagged coastline stretches over 33,900 miles—longer than all other 49 states combined!',
    kidsVariant: {
      question: 'Which famous canyon in Arizona was carved by the Colorado River?',
      options: ['Grand Canyon', 'Yellowstone', 'Yosemite', 'Niagara Falls'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-us-2',
    category: 'History & Pioneers',
    regions: ['us', 'global'],
    difficulty: 'teens',
    question: 'In which city was the U.S. Declaration of Independence signed in 1776?',
    options: ['Boston', 'New York City', 'Philadelphia', 'Washington, D.C.'],
    correctIndex: 2,
    hint: 'Home to Independence Hall and the Liberty Bell in Pennsylvania.',
    didYouKnow: 'Independence Hall in Philadelphia hosted both the 1776 Declaration and the 1787 Constitutional Convention.',
    kidsVariant: {
      question: 'Who was the very first President of the United States?',
      options: ['Abraham Lincoln', 'George Washington', 'Thomas Jefferson', 'Theodore Roosevelt'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-us-3',
    category: 'Civics & Government',
    regions: ['us', 'global'],
    difficulty: 'teens',
    question: 'How many total U.S. Senators serve in the United States Senate?',
    options: ['50', '100', '270', '435'],
    correctIndex: 1,
    hint: 'Every one of the 50 states elects exactly two Senators.',
    didYouKnow: 'Each of the 50 states elects 2 Senators for 6-year terms, totaling 100 Senators.',
    kidsVariant: {
      question: 'How many stars appear on the flag of the United States?',
      options: ['13', '48', '50', '52'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-us-4',
    category: 'Geography & Landmarks',
    regions: ['us', 'ca', 'global'],
    difficulty: 'adults',
    question: 'What was the world’s first National Park, established in 1872?',
    options: ['Yosemite', 'Yellowstone', 'Grand Teton', 'Acadia'],
    correctIndex: 1,
    hint: 'Famous for Old Faithful geyser across Wyoming, Montana, and Idaho.',
    didYouKnow: 'Signed into law in 1872, Yellowstone sits atop one of Earth’s largest geothermal hotspots.',
    kidsVariant: {
      question: 'Which country gifted the Statue of Liberty to the United States?',
      options: ['United Kingdom', 'France', 'Spain', 'Italy'],
      correctIndex: 1
    }
  },

  // ---- GLOBAL / WORLDWIDE ----
  {
    id: 'gk-gl-1',
    category: 'Geography & Landmarks',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Which river flows through or borders the most countries in the world?',
    options: ['Nile', 'Amazon', 'Danube', 'Mississippi'],
    correctIndex: 2,
    hint: 'This famous European river passes through Vienna, Budapest, and Belgrade.',
    didYouKnow: 'The Danube flows through or borders 10 European countries—more than any other river on Earth.',
    kidsVariant: {
      question: 'Which is the largest ocean on planet Earth?',
      options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-gl-2',
    category: 'Geography & Landmarks',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Which desert is the largest hot desert on Earth?',
    options: ['Gobi', 'Mojave', 'Sahara', 'Kalahari'],
    correctIndex: 2,
    hint: 'Located across 11 countries in North Africa.',
    didYouKnow: 'The Sahara spans ~9.2 million sq km—nearly the entire land area of the United States!',
    kidsVariant: {
      question: 'How many continents are there on Earth?',
      options: ['5', '6', '7', '8'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-gl-3',
    category: 'History & Pioneers',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Who invented the World Wide Web in 1989 while working at CERN?',
    options: ['Alan Turing', 'Tim Berners-Lee', 'Vint Cerf', 'Bill Gates'],
    correctIndex: 1,
    hint: 'A British computer scientist knighted by Queen Elizabeth II.',
    didYouKnow: 'Sir Tim Berners-Lee made Web technology royalty-free in 1993 so anyone could build websites.',
    kidsVariant: {
      question: 'Who made the first powered airplane flight in 1903?',
      options: ['The Wright Brothers', 'Thomas Edison', 'Isaac Newton', 'Neil Armstrong'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-gl-4',
    category: 'Civics & Government',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Which city hosts the headquarters of the International Court of Justice (ICJ)?',
    options: ['Geneva', 'New York City', 'The Hague', 'Vienna'],
    correctIndex: 2,
    hint: 'A historic coastal city in the Netherlands.',
    didYouKnow: 'Located at the Peace Palace in The Hague, the ICJ is the only principal UN organ outside New York.',
    kidsVariant: {
      question: 'Where are the main headquarters of the United Nations located?',
      options: ['London', 'New York City', 'Tokyo', 'Sydney'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-gl-5',
    category: 'Science & Space',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Which planet in our Solar System spins backward (east to west) compared to Earth?',
    options: ['Mars', 'Venus', 'Jupiter', 'Mercury'],
    correctIndex: 1,
    hint: 'Earth’s brightest neighboring planet, second from the Sun.',
    didYouKnow: 'On Venus, the Sun rises in the west and sets in the east—and one day lasts longer than its year!',
    kidsVariant: {
      question: 'Which planet is famous for its bright icy rings?',
      options: ['Mars', 'Saturn', 'Mercury', 'Venus'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-gl-6',
    category: 'Science & Space',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'How many hearts does an octopus have?',
    options: ['1', '2', '3', '5'],
    correctIndex: 2,
    hint: 'Two pump blood to the gills, and one pumps blood to the rest of the body.',
    didYouKnow: 'An octopus has 3 hearts, 9 brains, and copper-rich blue blood!',
    kidsVariant: {
      question: 'How many legs does a spider have?',
      options: ['6', '8', '10', '12'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-gl-7',
    category: 'Science & Space',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'adults',
    question: 'Which chemical element has the symbol "Au" on the periodic table?',
    options: ['Silver', 'Gold', 'Aluminum', 'Argon'],
    correctIndex: 1,
    hint: 'Comes from the Latin word "aurum" for shining metal.',
    didYouKnow: 'Nearly all the gold on Earth arrived from ancient meteorite bombardments billions of years ago!',
    kidsVariant: {
      question: 'At what Celsius temperature does pure water freeze into ice?',
      options: ['0°C', '32°C', '50°C', '100°C'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-gl-8',
    category: 'Sports & Pop Culture',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'Which best-selling video game of all time lets players mine blocks and build worlds?',
    options: ['Fortnite', 'Minecraft', 'Tetris', 'Roblox'],
    correctIndex: 1,
    hint: 'Features Creepers, Endermen, and Redstone circuits.',
    didYouKnow: 'Minecraft has sold over 300 million copies globally across consoles, PCs, and phones!',
    kidsVariant: {
      question: 'In Super Mario games, what color cap does Mario’s brother Luigi wear?',
      options: ['Red', 'Green', 'Blue', 'Yellow'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-gl-9',
    category: 'Sports & Pop Culture',
    regions: ['global', 'us', 'uk_eu', 'ca', 'au', 'in'],
    difficulty: 'teens',
    question: 'How many interlocking rings appear on the official Olympic flag?',
    options: ['4', '5', '6', '7'],
    correctIndex: 1,
    hint: 'Blue, yellow, black, green, and red rings on a white background.',
    didYouKnow: 'Designed in 1913, the 5 rings symbolize the union of the five inhabited continents.',
    kidsVariant: {
      question: 'In soccer (football), who is the only player allowed to use hands in the penalty box?',
      options: ['Striker', 'Goalkeeper', 'Midfielder', 'Coach'],
      correctIndex: 1
    }
  },

  // ---- UK, EUROPE, CANADA, AUSTRALIA ----
  {
    id: 'gk-eu-1',
    category: 'Geography & Landmarks',
    regions: ['uk_eu', 'global'],
    difficulty: 'adults',
    question: 'Which country spans the most time zones when including its overseas territories?',
    options: ['Russia', 'United States', 'France', 'United Kingdom'],
    correctIndex: 2,
    hint: 'Its territories stretch across the Caribbean, Pacific, and Indian Oceans.',
    didYouKnow: 'France spans 12 distinct time zones across the globe—more than Russia or the US!',
    kidsVariant: {
      question: 'Which famous leaning tower stands in Italy?',
      options: ['Eiffel Tower', 'Leaning Tower of Pisa', 'Big Ben', 'Space Needle'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-ca-1',
    category: 'Geography & Landmarks',
    regions: ['ca', 'us', 'global'],
    difficulty: 'teens',
    question: 'What is the capital city of Canada?',
    options: ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'],
    correctIndex: 2,
    hint: 'Located in Ontario along the Ottawa River, famous for Parliament Hill.',
    didYouKnow: 'Queen Victoria chose Ottawa as Canada’s capital in 1857 because it sat right between Toronto and Montreal.',
    kidsVariant: {
      question: 'Which tree leaf appears in the center of Canada’s red-and-white flag?',
      options: ['Oak Leaf', 'Maple Leaf', 'Pine Needle', 'Palm Leaf'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-au-1',
    category: 'Geography & Landmarks',
    regions: ['au', 'global'],
    difficulty: 'teens',
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Brisbane'],
    correctIndex: 2,
    hint: 'A planned inland capital city located between Sydney and Melbourne.',
    didYouKnow: 'Canberra was purpose-built in 1913 after Sydney and Melbourne both vied to be the national capital.',
    kidsVariant: {
      question: 'Which giant coral reef system lies off the coast of Australia?',
      options: ['Great Barrier Reef', 'Red Sea Reef', 'Amazon Reef', 'Arctic Reef'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-nz-1',
    category: 'Civics & Government',
    regions: ['au', 'uk_eu', 'global', 'us'],
    difficulty: 'adults',
    question: 'In 1893, which country became the first self-governing nation to grant women the right to vote?',
    options: ['United Kingdom', 'New Zealand', 'United States', 'Sweden'],
    correctIndex: 1,
    hint: 'A Pacific island nation famous for Kiwis and Wellington.',
    didYouKnow: 'Led by Kate Sheppard, New Zealand’s Electoral Act of 1893 led the global suffrage movement.',
    kidsVariant: {
      question: 'How many years is one U.S. Presidential term?',
      options: ['2 years', '4 years', '6 years', '8 years'],
      correctIndex: 1
    }
  },

  // ---- INDIA & SOUTH ASIA (Prioritized when Location === 'in') ----
  {
    id: 'gk-in-1',
    category: 'History & Pioneers',
    regions: ['in'],
    difficulty: 'adults',
    question: 'Which ancient dynasty built the UNESCO-listed Brihadeeswarar Temple at Thanjavur?',
    options: ['Maurya Empire', 'Chola Dynasty', 'Gupta Empire', 'Vijayanagara Empire'],
    correctIndex: 1,
    hint: 'Completed in 1010 CE under Emperor Raja Raja I in Tamil Nadu.',
    didYouKnow: 'Completed in 1010 CE, its 66-meter granite vimana tower is one of South Asia’s greatest architectural wonders.',
    kidsVariant: {
      question: 'In which city is the famous white marble Taj Mahal located?',
      options: ['Mumbai', 'Agra', 'Jaipur', 'Bengaluru'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-2',
    category: 'Science & Space',
    regions: ['in', 'global'],
    difficulty: 'teens',
    question: 'In what year did Chandrayaan-3 achieve the first soft landing near the Moon’s south pole?',
    options: ['2019', '2021', '2023', '2025'],
    correctIndex: 2,
    hint: 'The Vikram lander touched down in August of that year.',
    didYouKnow: 'On August 23, 2023, Chandrayaan-3 made India the first country to land near the lunar south pole.',
    kidsVariant: {
      question: 'Who was the first person to walk on the Moon?',
      options: ['Buzz Aldrin', 'Neil Armstrong', 'Yuri Gagarin', 'Michael Collins'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-3',
    category: 'Geography & Landmarks',
    regions: ['in'],
    difficulty: 'teens',
    question: 'Which Indian state has the longest mainland coastline?',
    options: ['Maharashtra', 'Tamil Nadu', 'Gujarat', 'Kerala'],
    correctIndex: 2,
    hint: 'Located on the western coast along the Arabian Sea.',
    didYouKnow: 'Gujarat’s coastline stretches roughly 1,600 km along the Arabian Sea.',
    kidsVariant: {
      question: 'What is the capital city of India?',
      options: ['Mumbai', 'New Delhi', 'Chennai', 'Kolkata'],
      correctIndex: 1
    }
  }
];

// ============================================================
// 3. INFINITE DETERMINISTIC MATH ENGINE (6 Variants, 100% Exact)
// ============================================================
function shuffleFixed(arr, seed) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.abs(seed * 13 + i * 7) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildUniqueMathOptions(ans, candidates, seed) {
  const seen = new Set([ans]);
  const list = [ans];
  for (const c of candidates) {
    const val = Math.max(1, Math.round(c));
    if (!seen.has(val)) {
      seen.add(val);
      list.push(val);
    }
    if (list.length === 4) break;
  }
  let bump = 1;
  while (list.length < 4) {
    const fallback = ans + bump;
    if (!seen.has(fallback)) {
      seen.add(fallback);
      list.push(fallback);
    }
    bump += 1;
  }
  return shuffleFixed(list, seed);
}

export function generateDeterministicMathQuestion(seedIndex) {
  const s = Math.max(1, Math.floor(Number(seedIndex) || 1));
  const variant = s % 6;
  const q = Math.floor(s / 6) + 1;

  if (variant === 0) {
    const a = 11 + ((q * 7 + 3) % 18);
    const b = 4 + ((q * 5 + 1) % 9);
    const ans = a * b;
    const opts = buildUniqueMathOptions(ans, [ans + b, Math.max(1, ans - a), ans + 10, ans + 14], s);
    const ka = 3 + ((q * 3 + 1) % 7);
    const kb = 2 + ((q * 5 + 2) % 7);
    const kans = ka * kb;
    const kopts = buildUniqueMathOptions(kans, [kans + 2, kans + 4, Math.max(2, kans - 3), kans + 6], s + 1);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'adults',
      question: `Speed Multiplication: What is ${a} × ${b}?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      hint: `Split it: (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b})`,
      didYouKnow: `Mental breakdown: (${Math.floor(a / 10) * 10} × ${b}) + (${a % 10} × ${b}) = ${ans}!`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} × ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 1) {
    const x = 4 + ((q * 5 + 2) % 15);
    const m = 2 + ((q * 3 + 1) % 6);
    const c = 5 + ((q * 7 + 3) % 13);
    const rhs = m * x + c;
    const opts = buildUniqueMathOptions(x, [x + 2, Math.max(1, x - 1), x + 4, x + 6], s);
    const ka = 12 + ((q * 7 + 2) % 19);
    const kb = 6 + ((q * 5 + 1) % 13);
    const kans = ka + kb;
    const kopts = buildUniqueMathOptions(kans, [kans + 3, kans - 2, kans + 5, kans + 7], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Algebra Blitz: If ${m}x + ${c} = ${rhs}, what is x?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(x),
      hint: `First subtract ${c} from ${rhs}, then divide by ${m}.`,
      didYouKnow: `Subtract ${c} from ${rhs} to get ${rhs - c}, then divide by ${m} → x = ${x}.`,
      kidsVariant: {
        question: `Kids Math Star: What is ${ka} + ${kb}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 2) {
    const bases = [120, 160, 200, 240, 280, 320, 360, 400, 500];
    const pcts = [10, 15, 20, 25, 30, 35, 40, 45];
    const base = bases[(q * 5 + 1) % bases.length];
    const pct = pcts[(q * 3 + 2) % pcts.length];
    const ans = (base * pct) / 100;
    const opts = buildUniqueMathOptions(ans, [ans + 10, Math.max(2, ans - 8), ans + 20, ans + 15], s);
    const ka = 14 + ((q * 3 + 1) % 15) * 2;
    const kans = ka / 2;
    const kopts = buildUniqueMathOptions(kans, [kans + 2, Math.max(1, kans - 2), kans + 4, kans + 6], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'adults',
      question: `Percentage Sprint: What is ${pct}% of ${base}?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      hint: `10% of ${base} is ${base / 10} — scale from there!`,
      didYouKnow: `10% of ${base} is ${base / 10}, so ${pct}% scales cleanly to ${ans}.`,
      kidsVariant: {
        question: `Kids Math Star: What is HALF of ${ka}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 3) {
    const start = 2 + ((q * 5 + 1) % 11);
    const step = 3 + ((q * 7 + 2) % 8);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = start + step * 4;
    const opts = buildUniqueMathOptions(ans, [ans + step, Math.max(1, ans - 2), ans + 3, ans + 5], s);
    const ks = 2 + ((q * 3 + 1) % 8);
    const kstep = 2 + ((q * 5 + 2) % 5);
    const kseq = [ks, ks + kstep, ks + kstep * 2];
    const kans = ks + kstep * 3;
    const kopts = buildUniqueMathOptions(kans, [kans + 1, kans + 2, Math.max(1, kans - 1), kans + 4], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Sequence Cracker: ${seq.join(', ')}, ?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      hint: `Check the constant difference between consecutive numbers.`,
      didYouKnow: `Each term increases by +${step}, so ${seq[3]} + ${step} = ${ans}!`,
      kidsVariant: {
        question: `What comes next? ${kseq.join(', ')}, ?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 4) {
    const n = 8 + ((q * 5 + 3) % 14);
    const ans = n * n;
    const opts = buildUniqueMathOptions(ans, [ans + n, Math.max(1, ans - n), ans + 2 * n, ans + 12], s);
    const kn = 3 + ((q * 3 + 1) % 8);
    const kans = kn * kn;
    const kopts = buildUniqueMathOptions(kans, [kans + 3, Math.max(1, kans - 2), kans + 5, kans + 7], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Power Square: What is ${n}² (${n} × ${n})?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      hint: `Ends in the last digit of ${n % 10} × ${n % 10}.`,
      didYouKnow: `Memorizing squares up to 21² = 441 makes mental estimation effortless!`,
      kidsVariant: {
        question: `Kids Math Star: What is ${kn} × ${kn}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  const minChoices = [15, 20, 25, 30, 35, 40, 45, 50];
  const mins = minChoices[(q * 3 + 1) % minChoices.length];
  const hrs = 2 + ((q * 5 + 2) % 5);
  const ans = hrs * 60 + mins;
  const opts = buildUniqueMathOptions(ans, [ans + 30, ans - 15, ans + 60, ans + 45], s);
  const kmins = [10, 15, 20, 25, 30, 35, 40, 45][(q * 5 + 1) % 8];
  const kans = 60 + kmins;
  const kopts = buildUniqueMathOptions(kans, [kans + 10, kans - 10, kans + 20, kans + 15], s);
  return {
    id: `math-${s}`,
    category: 'Math Sprint',
    difficulty: 'adults',
    question: `Time Blitz: How many minutes are in ${hrs} hours and ${mins} minutes?`,
    options: opts.map(String),
    correctIndex: opts.indexOf(ans),
    hint: `Multiply ${hrs} by 60 minutes, then add ${mins}.`,
    didYouKnow: `${hrs} × 60 = ${hrs * 60}, plus ${mins} = ${ans} minutes!`,
    kidsVariant: {
      question: `How many minutes are in 1 hour and ${kmins} minutes?`,
      options: kopts.map(String),
      correctIndex: kopts.indexOf(kans)
    }
  };
}

// ============================================================
// 4. WORD RUSH, VAULT BREAKERS & TREASURE HUNT GENERATORS
// ============================================================
export const WORD_RUSH_ROUNDS = [
  { letters: ['P', 'A', 'R', 'T', 'Y', 'S', 'M', 'O', 'E'], themeHint: 'Sample words: PARTY, ROAST, TEAM, STAR, MORE' },
  { letters: ['W', 'I', 'N', 'T', 'E', 'R', 'S', 'O', 'A'], themeHint: 'Sample words: WINTER, SNOW, STAR, TONE, RAIN' },
  { letters: ['F', 'A', 'M', 'I', 'L', 'Y', 'S', 'O', 'N'], themeHint: 'Sample words: FAMILY, LION, NAIL, FILM, SOIL' },
  { letters: ['S', 'P', 'A', 'C', 'E', 'R', 'O', 'T', 'N'], themeHint: 'Sample words: SPACE, CRATE, STORE, STAR, NOTE' },
  { letters: ['M', 'U', 'S', 'I', 'C', 'D', 'A', 'N', 'E'], themeHint: 'Sample words: MUSIC, DANCE, MINE, SAND, IDEA' },
  { letters: ['T', 'R', 'A', 'S', 'U', 'D', 'E', 'N', 'O'], themeHint: 'Sample words: TRADE, STONE, SOUND, STAR, READ' },
  { letters: ['G', 'A', 'R', 'D', 'E', 'N', 'I', 'S', 'L'], themeHint: 'Sample words: GARDEN, ISLAND, RAIN, RING, LINE' },
  { letters: ['C', 'A', 'S', 'T', 'L', 'E', 'O', 'R', 'D'], themeHint: 'Sample words: CASTLE, COAST, SCORE, ROAD, STAR' },
  { letters: ['P', 'L', 'A', 'N', 'E', 'T', 'S', 'O', 'R'], themeHint: 'Sample words: PLANET, PLANT, PLATE, STONE, STAR' },
  { letters: ['B', 'R', 'I', 'G', 'H', 'T', 'A', 'N', 'E'], themeHint: 'Sample words: BRIGHT, BRAIN, TRAIN, NIGHT, RING' },
  { letters: ['O', 'C', 'E', 'A', 'N', 'W', 'V', 'S', 'T'], themeHint: 'Sample words: OCEAN, WAVE, COAST, STONE, NOTE' },
  { letters: ['S', 'U', 'M', 'E', 'R', 'A', 'T', 'N', 'L'], themeHint: 'Sample words: STREAM, SMART, LEARN, TEAM, STAR' }
];

export function generateDynamicWordRack(customTopic = '') {
  const vowels = shuffleArray(['A', 'E', 'I', 'O', 'U']);
  const commonCons = shuffleArray(['R', 'S', 'T', 'N', 'L', 'C', 'D', 'P', 'M', 'H', 'G', 'B']);
  const chosen = [...vowels.slice(0, 3), ...commonCons.slice(0, 6)];
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return {
    letters: chosen,
    themeHint: customTopic
      ? `Custom Rack inspired by "${customTopic}"`
      : 'Vowel-balanced unique letter rack — craft any 3+ letter words!'
  };
}

export function generateDynamicVaultMission(themeId = 'studio', customPrompt = '') {
  const d0 = crypto.randomInt(1, 10);
  const d1 = crypto.randomInt(0, 10);
  const d2 = crypto.randomInt(0, 10);
  const d3 = crypto.randomInt(0, 10);
  const code = `${d0}${d1}${d2}${d3}`;

  const themeNames = {
    studio: 'Studio Championship Vault',
    new_year: 'Midnight Countdown Vault',
    christmas: "Santa's Sleigh Lock",
    thanksgiving: 'Harvest Pantry Safe',
    valentine: 'Golden Heart Lockbox',
    halloween: 'Pumpkin Carnival Chest',
    diwali: 'Golden Lantern Treasure Box'
  };

  const stories = [
    'Each phone holds a different private clue — talk together to spin the 4 dials and unlock the vault!',
    'The master safe is sealed! Share your secret dial equations out loud to crack all 4 tumblers before time runs out!',
    'Four security locks guard the grand trophy. Combine every player’s private clue to dial the exact 4-digit code!'
  ];

  const offset0 = crypto.randomInt(2, 7);
  const mult2 = crypto.randomInt(2, 4);
  const dial0Templates = [
    `Dial 1 equals ${d0 + offset0} minus ${offset0}.`,
    `Add ${offset0} to Dial 1 and you get ${d0 + offset0}.`,
    `Dial 1 is half of ${d0 * 2}.`
  ];
  const dial1Templates = [
    d1 === 0 ? 'Dial 2 is a round ZERO (0).' : `Dial 1 + Dial 2 together add up to ${d0 + d1} — ask whoever has Dial 1!`,
    `Dial 2 is ${d1 >= d0 ? `${d1 - d0} MORE than` : `${d0 - d1} LESS than`} Dial 1.`
  ];
  const dial2Templates = [
    `Dial 3 multiplied by ${mult2} equals ${d2 * mult2}.`,
    `Dial 3 plus ${offset0} equals ${d2 + offset0}.`
  ];
  const dial3Templates = [
    `All 4 dials added together equal ${d0 + d1 + d2 + d3}! Combine Dials 1–3 to solve Dial 4.`,
    `Dial 3 plus Dial 4 equals ${d2 + d3}.`
  ];

  const title = customPrompt
    ? `Custom Escape: ${customPrompt.slice(0, 48)}`
    : `${themeNames[themeId] || 'Mystery Family Vault'} #${crypto.randomInt(10, 99)}`;

  const clues = [
    { dialIndex: 0, label: 'Dial 1 Secret', clue: dial0Templates[crypto.randomInt(0, dial0Templates.length)] },
    { dialIndex: 1, label: 'Dial 2 Secret', clue: dial1Templates[crypto.randomInt(0, dial1Templates.length)] },
    { dialIndex: 2, label: 'Dial 3 Secret', clue: dial2Templates[crypto.randomInt(0, dial2Templates.length)] },
    { dialIndex: 3, label: 'Dial 4 Secret', clue: dial3Templates[crypto.randomInt(0, dial3Templates.length)] }
  ];

  return {
    title,
    story: stories[crypto.randomInt(0, stories.length)],
    code,
    clues
  };
}

const TREASURE_SPOTS_POOL = [
  { hidingSpot: 'Under the living room sofa cushion', hint: 'Where everyone sits for movie night, lift the softest square to bring the clue to light.', kidsHint: 'Check under the couch pillows!', hintStyle: 'Rhyme' },
  { hidingSpot: 'Near the TV remote or media console', hint: 'I change every channel with buttons in rows; peek right beside where the movie glow shows.', kidsHint: 'Look next to the TV remote!', hintStyle: 'Rhyme' },
  { hidingSpot: 'Inside the kitchen snack pantry or fridge door', hint: '🍫 + 🥛 + 🚪 — Cold or crunchy treats wait right behind this door!', kidsHint: 'Check the kitchen fridge or snack shelf!', hintStyle: 'Emoji' },
  { hidingSpot: 'By the front entryway shoe rack', hint: 'Pairs of soles rest quietly by the front door — inspect the neatest pair to score!', kidsHint: 'Look by the shoes near the front door!', hintStyle: 'Rhyme' },
  { hidingSpot: 'Behind a favorite family book on the shelf', hint: '📚 + 🔍 + ✨ — Adventures sleep quietly between two covers here.', kidsHint: 'Check the bookshelf!', hintStyle: 'Emoji' },
  { hidingSpot: 'Under a dining room chair', hint: 'Gather around when dinner is served, check beneath the seat that is neatly curved.', kidsHint: 'Peek under a dining table chair!', hintStyle: 'Rhyme' },
  { hidingSpot: 'Next to the microwave or coffee maker', hint: '☕ + 🍿 + ⚡ — Where morning brews and movie popcorn come alive!', kidsHint: 'Look next to the microwave or toaster!', hintStyle: 'Emoji' },
  { hidingSpot: 'Inside a hallway coat closet or near the umbrella stand', hint: 'Jackets hang in a tidy line waiting for rain — check where the coats remain!', kidsHint: 'Check the coat rack or closet!', hintStyle: 'Rhyme' },
  { hidingSpot: 'Near a potted indoor plant or windowsill', hint: '🪴 + ☀️ + 🪟 — Green leaves soak up the sunlight right here.', kidsHint: 'Look near a houseplant or window!', hintStyle: 'Emoji' },
  { hidingSpot: 'Under a throw blanket or living room rug corner', hint: 'Soft and cozy when the room gets chill, peek beneath the folds to find the next thrill!', kidsHint: 'Check under a cozy blanket!', hintStyle: 'Rhyme' }
];

export function generateRandomizedTreasureHunt(clueCount = 5, customTopic = '') {
  const safeCount = Math.max(3, Math.min(8, Math.round(Number(clueCount) || 5)));
  const picked = shuffleArray(TREASURE_SPOTS_POOL).slice(0, safeCount);
  const usedCodes = new Set();
  const clues = picked.map((spot, idx) => {
    let code = String(crypto.randomInt(100, 999));
    while (usedCodes.has(code)) code = String(crypto.randomInt(100, 999));
    usedCodes.add(code);
    return {
      step: idx + 1,
      hidingSpot: spot.hidingSpot,
      hint: spot.hint,
      kidsHint: spot.kidsHint,
      hintStyle: spot.hintStyle,
      unlockCode: code
    };
  });
  return {
    title: customTopic ? `${customTopic.slice(0, 60)} Treasure Hunt` : `Living Room Quest #${crypto.randomInt(10, 99)}`,
    clues
  };
}

// ============================================================
// 5. LOCATION-AWARE DECK SELECTORS & AI DYNAMIC GENERATOR
// ============================================================
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function filterByLocation(bank, locationId = 'us') {
  return bank.filter((item) => {
    if (!Array.isArray(item.regions) || item.regions.length === 0) return true;
    return item.regions.includes(locationId);
  });
}

function clampRoundCount(count, fallback = 10) {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.max(3, Math.min(30, Math.round(n)));
}

export function hasEffectiveAiConfig(aiConfig = null, legacyApiKey = '') {
  return Boolean(resolveEffectiveAiConfig(aiConfig, legacyApiKey));
}

function normalizeExcludeSet(excludeAnswers) {
  const out = new Set();
  if (!excludeAnswers) return out;
  for (const val of excludeAnswers) {
    const clean = String(val || '').trim().toUpperCase();
    if (clean) out.add(clean);
  }
  return out;
}

const globalRecentAnswers = new Map(); // key: `${gameType}:${pack}` -> string[] (max 36)

function getGlobalRecent(gameType, pack) {
  return globalRecentAnswers.get(`${gameType}:${pack || 'default'}`) || [];
}

function recordGlobalRecent(gameType, pack, values = []) {
  const key = `${gameType}:${pack || 'default'}`;
  const prev = globalRecentAnswers.get(key) || [];
  const next = [...prev];
  for (const v of values) {
    const clean = String(v || '').trim().toUpperCase();
    if (clean && !next.includes(clean)) next.push(clean);
  }
  globalRecentAnswers.set(key, next.slice(-36));
}

function dedupeByAnswer(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const key = String(item?.answer || item?.question || item?.id || '').trim().toUpperCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function prioritizeUnseen(items, excludeSet, shuffle) {
  const unique = dedupeByAnswer(shuffle ? shuffleArray(items) : [...items]);
  if (!excludeSet || excludeSet.size === 0) return unique;
  const unseen = [];
  const seen = [];
  for (const item of unique) {
    const key = String(item?.answer || item?.question || '').trim().toUpperCase();
    if (key && excludeSet.has(key)) seen.push(item);
    else unseen.push(item);
  }
  return [...unseen, ...seen];
}

function selectDeckWithCount(primary, fallbackPool, count, shuffle, excludeAnswers = null) {
  const excludeSet = normalizeExcludeSet(excludeAnswers);
  const orderedPrimary = prioritizeUnseen(primary, excludeSet, shuffle);
  if (!count) return orderedPrimary;
  const target = clampRoundCount(count, 10);
  if (orderedPrimary.length >= target) {
    return orderedPrimary.slice(0, target);
  }
  const usedAnswers = new Set(
    orderedPrimary.map((x) => String(x?.answer || x?.question || x?.id || '').trim().toUpperCase())
  );
  const extra = prioritizeUnseen(fallbackPool, excludeSet, shuffle).filter((x) => {
    const k = String(x?.answer || x?.question || x?.id || '').trim().toUpperCase();
    if (!k || usedAnswers.has(k)) return false;
    usedAnswers.add(k);
    return true;
  });
  return [...orderedPrimary, ...extra].slice(0, target);
}

const INDIAN_MOVIE_PACKS = new Set(['bollywood', 'telugu', 'tamil']);
const GLOBAL_MOVIE_PACKS = new Set(['hollywood', 'disney', 'movies']);
const ALL_MOVIE_PACKS = new Set(['bollywood', 'telugu', 'tamil', 'hollywood', 'disney', 'movies']);

export function getAvailableIconPuzzleDeck(packId = 'regional', locationId = 'us', shuffle = true, count = 10, excludeAnswers = null) {
  const regionalPool = filterByLocation(ICON_PUZZLE_BANK, locationId);
  let base;
  let fallbackPool = regionalPool.length > 0 ? regionalPool : ICON_PUZZLE_BANK;

  if (!packId || packId === 'all') {
    base = ICON_PUZZLE_BANK;
  } else if (packId === 'regional') {
    const exact = regionalPool.filter((it) => it.pack === 'regional' || it.regions?.[0] === locationId);
    base = exact.length >= 6 ? exact : regionalPool;
  } else {
    base = ICON_PUZZLE_BANK.filter((it) => it.pack === packId);
    if (INDIAN_MOVIE_PACKS.has(packId)) {
      fallbackPool = ICON_PUZZLE_BANK.filter((it) => INDIAN_MOVIE_PACKS.has(it.pack));
    } else if (GLOBAL_MOVIE_PACKS.has(packId)) {
      fallbackPool = ICON_PUZZLE_BANK.filter((it) => GLOBAL_MOVIE_PACKS.has(it.pack));
    } else if (packId === 'actors' || packId === 'characters') {
      fallbackPool = ICON_PUZZLE_BANK.filter((it) => it.pack === 'actors' || it.pack === 'characters');
    } else if (packId === 'rebus') {
      fallbackPool = ICON_PUZZLE_BANK.filter((it) => it.pack === 'rebus');
    }
  }
  const primary = base.length > 0 ? base : fallbackPool;
  return selectDeckWithCount(primary, fallbackPool, count, shuffle, excludeAnswers);
}

export function getAvailableWordScrambleDeck(packId = 'regional', locationId = 'us', shuffle = true, count = 10, excludeAnswers = null) {
  const regionalPool = filterByLocation(WORD_SCRAMBLE_BANK, locationId);
  let base;
  let fallbackPool = regionalPool.length > 0 ? regionalPool : WORD_SCRAMBLE_BANK;
  if (!packId || packId === 'all') {
    base = WORD_SCRAMBLE_BANK;
  } else if (packId === 'regional') {
    const exact = regionalPool.filter((it) => it.pack === 'regional' || it.regions?.[0] === locationId);
    base = exact.length >= 6 ? exact : regionalPool;
  } else {
    base = WORD_SCRAMBLE_BANK.filter((it) => it.pack === packId);
    if (INDIAN_MOVIE_PACKS.has(packId)) {
      fallbackPool = WORD_SCRAMBLE_BANK.filter((it) => INDIAN_MOVIE_PACKS.has(it.pack));
    }
  }
  const primary = base.length > 0 ? base : fallbackPool;
  return selectDeckWithCount(primary, fallbackPool, count, shuffle, excludeAnswers);
}

export function getAvailableGkDeck(category = 'Location & World Mix', locationId = 'us', shuffle = false, count = 0, excludeAnswers = null) {
  const regionalPool = filterByLocation(VERIFIED_GK_BANK, locationId);
  let base;
  if (!category || category === 'Location & World Mix' || category === 'All Topics') {
    const exact = regionalPool.filter((q) => q.regions?.[0] === locationId);
    const rest = regionalPool.filter((q) => q.regions?.[0] !== locationId);
    base = [...exact, ...rest];
  } else {
    base = regionalPool.filter((q) => q.category === category);
  }
  const primary = base.length > 0 ? base : regionalPool;
  const fallbackPool = regionalPool.length > 0 ? regionalPool : VERIFIED_GK_BANK;
  return count
    ? selectDeckWithCount(primary, fallbackPool, count, shuffle, excludeAnswers)
    : prioritizeUnseen(primary, normalizeExcludeSet(excludeAnswers), shuffle);
}

const PACK_LABEL_MAP = {
  regional: 'Location Favorites',
  hollywood: 'Hollywood Movies',
  disney: 'Disney & Pixar',
  bollywood: 'Indian / Bollywood Movies',
  telugu: 'Telugu Movies',
  tamil: 'Tamil Movies',
  actors: 'Actors & Celebrities',
  characters: 'Famous Characters',
  kids: 'Kids & Animals',
  party: 'Party & Food',
  holidays: 'Holidays & Seasons',
  rebus: 'Visual Wordplay (Rebus)',
  all: 'All Categories Mix'
};

export async function generateDynamicDeck({
  gameType, // 'icon_puzzle' | 'word_scramble' | 'gk_math' | 'treasure' | 'vault' | 'word_rush'
  mode,
  packOrCategory = '',
  promptText = '',
  count = 10,
  themeId = 'studio',
  locationId = 'us',
  ageGroups = ['kids', 'teens', 'adults'],
  apiKey = '',
  aiConfig = null,
  excludeAnswers = []
}) {
  const resolvedAi = resolveEffectiveAiConfig(aiConfig, apiKey);
  const cleanPrompt = String(promptText || '').trim().slice(0, 240);
  const desiredCount = clampRoundCount(count, 10);
  const categoryLabel = PACK_LABEL_MAP[packOrCategory] || packOrCategory || '';
  const globalRecent = getGlobalRecent(gameType, packOrCategory);
  const mergedExcludeSet = normalizeExcludeSet([...(excludeAnswers || []), ...globalRecent.slice(-18)]);
  const excludeList = [...mergedExcludeSet].slice(-60);

  if (resolvedAi) {
    try {
      const live = await callAiStructured({
        aiConfig: resolvedAi,
        gameType,
        packOrCategory,
        promptText: cleanPrompt || (categoryLabel ? `Category: ${categoryLabel}` : ''),
        count: desiredCount,
        themeId,
        locationId,
        ageGroups,
        excludeAnswers: excludeList
      });
      if (live) {
        // Backfill short AI decks from unseen curated items so exact puzzleCount is guaranteed
        if (gameType === 'icon_puzzle' && Array.isArray(live.items)) {
          if (live.items.length < desiredCount) {
            const used = new Set(live.items.map((x) => String(x.answer || '').trim().toUpperCase()));
            const backfillRaw = getAvailableIconPuzzleDeck(
              packOrCategory || 'regional',
              locationId,
              true,
              desiredCount * 2,
              [...mergedExcludeSet, ...used]
            ).filter((x) => !used.has(String(x.answer || '').trim().toUpperCase()));
            const needed = backfillRaw.slice(0, desiredCount - live.items.length);
            const enrichedFill = needed.length > 0 ? await enrichIconPuzzleDeck(needed) : [];
            live.items = [...live.items, ...enrichedFill].slice(0, desiredCount);
          }
          recordGlobalRecent(gameType, packOrCategory, live.items.map((x) => x.answer));
        } else if (gameType === 'word_scramble' && Array.isArray(live.items)) {
          if (live.items.length < desiredCount) {
            const used = new Set(live.items.map((x) => String(x.answer || '').trim().toUpperCase()));
            const fill = getAvailableWordScrambleDeck(
              packOrCategory || 'regional',
              locationId,
              true,
              desiredCount * 2,
              [...mergedExcludeSet, ...used]
            ).filter((x) => !used.has(String(x.answer || '').trim().toUpperCase()));
            live.items = [...live.items, ...fill].slice(0, desiredCount);
          }
          recordGlobalRecent(gameType, packOrCategory, live.items.map((x) => x.answer));
        } else if (gameType === 'gk_math' && Array.isArray(live.questions)) {
          if (live.questions.length < desiredCount) {
            const used = new Set(live.questions.map((x) => String(x.question || '').trim().toUpperCase()));
            const fill = getAvailableGkDeck(
              packOrCategory || 'Location & World Mix',
              locationId,
              true,
              desiredCount * 2,
              [...mergedExcludeSet, ...used]
            ).filter((x) => !used.has(String(x.question || '').trim().toUpperCase()));
            live.questions = [...live.questions, ...fill].slice(0, desiredCount);
          }
          recordGlobalRecent(gameType, packOrCategory, live.questions.map((x) => x.question));
        }
        return { source: `${resolvedAi.provider}_live`, ...live };
      }
    } catch (err) {
      const reason = err?.status ? `HTTP ${err.status}` : err?.code || err?.name || 'REQUEST_FAILED';
      console.warn(`${resolvedAi.provider} live fallback to smart composer (${reason})`);
    }
  }

  const excludeSet = mergedExcludeSet;
  const query = `${cleanPrompt} ${packOrCategory} ${categoryLabel} ${themeId} ${locationId} ${ageGroups.join(' ')}`.toLowerCase();
  const wantsIndianMovies = /\b(indian|india|desi|bollywood|hindi|tollywood|telugu|kollywood|tamil|south indian|kannada|malayalam|sandalwood|mollywood)\b/i.test(query);
  const wantsMovies = wantsIndianMovies || /\b(movie|movies|film|films|cinema|hollywood|disney|pixar|blockbuster)\b/i.test(query);

  const scoreItem = (item) => {
    let weight = Math.random() * 2.5;
    let matched = false;
    const hay = `${item.pack} ${item.roundTitle} ${item.hint} ${item.answer}`.toLowerCase();
    if (packOrCategory && item.pack === packOrCategory) { weight += 24; matched = true; }
    if (cleanPrompt) {
      for (const w of cleanPrompt.toLowerCase().split(/\W+/).filter((x) => x.length >= 2)) {
        if (hay.includes(w)) { weight += 10; matched = true; }
      }
    }
    if (query.includes('hollywood') && item.pack === 'hollywood') { weight += 16; matched = true; }
    if ((query.includes('disney') || query.includes('pixar')) && item.pack === 'disney') { weight += 16; matched = true; }
    if ((query.includes('bollywood') || query.includes('hindi')) && item.pack === 'bollywood') { weight += 18; matched = true; }
    if ((query.includes('telugu') || query.includes('tollywood')) && item.pack === 'telugu') { weight += 20; matched = true; }
    if ((query.includes('tamil') || query.includes('kollywood')) && item.pack === 'tamil') { weight += 20; matched = true; }
    if (/\b(south indian|kannada|malayalam|sandalwood|mollywood)\b/i.test(query) && (item.pack === 'telugu' || item.pack === 'tamil')) {
      weight += 16; matched = true;
    }
    if (wantsIndianMovies && INDIAN_MOVIE_PACKS.has(item.pack)) { weight += 15; matched = true; }
    if (wantsMovies && ALL_MOVIE_PACKS.has(item.pack)) { weight += 10; matched = true; }
    if ((query.includes('actor') || query.includes('star') || query.includes('celeb')) && item.pack === 'actors') { weight += 14; matched = true; }
    if ((query.includes('character') || query.includes('hero') || query.includes('cartoon')) && item.pack === 'characters') { weight += 14; matched = true; }
    if (query.includes('kid') && item.pack === 'kids') { weight += 6; matched = true; }
    if (query.includes('holiday') && item.pack === 'holidays') { weight += 6; matched = true; }
    if (query.includes('rebus') && item.pack === 'rebus') { weight += 8; matched = true; }
    const ansKey = String(item.answer || '').trim().toUpperCase();
    if (ansKey && excludeSet.has(ansKey)) weight -= 1000;
    return { item, weight, matched };
  };

  if (gameType === 'icon_puzzle') {
    const scoredAll = ICON_PUZZLE_BANK.map(scoreItem).sort((a, b) => b.weight - a.weight);
    const matchedOnly = scoredAll.filter((x) => x.matched);
    const chosen = dedupeByAnswer((matchedOnly.length >= desiredCount ? matchedOnly : scoredAll).map((x) => x.item));
    const rawItems = chosen.slice(0, desiredCount).map((item, idx) => ({
      ...item,
      id: `dyn-ic-${Date.now()}-${idx}`
    }));
    const items = await enrichIconPuzzleDeck(rawItems);
    recordGlobalRecent(gameType, packOrCategory, items.map((x) => x.answer));
    const label = cleanPrompt
      ? `Custom: ${cleanPrompt}`
      : categoryLabel && packOrCategory !== 'all'
        ? `AI Dynamic · ${categoryLabel}`
        : `AI Dynamic Icons (${locationId.toUpperCase()})`;
    return { source: 'smart_composer', label, items };
  }

  if (gameType === 'word_scramble') {
    const scored = WORD_SCRAMBLE_BANK.map(scoreItem).sort((a, b) => b.weight - a.weight);
    const unique = dedupeByAnswer(scored.map((x) => x.item));
    const items = unique.slice(0, desiredCount).map((item, idx) => ({
      ...item,
      id: `dyn-ws-${Date.now()}-${idx}`
    }));
    recordGlobalRecent(gameType, packOrCategory, items.map((x) => x.answer));
    const label = cleanPrompt
      ? `Custom: ${cleanPrompt}`
      : categoryLabel && packOrCategory !== 'all'
        ? `AI Dynamic · ${categoryLabel}`
        : `AI Dynamic Scrambles (${locationId.toUpperCase()})`;
    return { source: 'smart_composer', label, items };
  }

  if (gameType === 'gk_math') {
    const pool = getAvailableGkDeck(packOrCategory || 'Location & World Mix', locationId, true, 0, excludeSet);
    const baseSeed = crypto.randomInt(10, 9000);
    const promptWords = cleanPrompt
      ? cleanPrompt.toLowerCase().split(/\W+/).filter((x) => x.length >= 2)
      : [];
    const isMathPrompt =
      promptWords.length > 0 &&
      /\b(math|algebra|arithmetic|percent|percentage|multiply|multiplication|square|number|equation)\b/i.test(cleanPrompt);

    let orderedPool = pool;
    let matchedCount = 0;
    if (promptWords.length > 0) {
      const scoreGk = (q) => {
        const hay = `${q.category || ''} ${q.question || ''} ${q.hint || ''} ${q.didYouKnow || ''} ${(q.options || []).join(' ')}`.toLowerCase();
        let score = 0;
        for (const w of promptWords) {
          if (hay.includes(w)) score += 10;
        }
        if (excludeSet.has(String(q.question || '').trim().toUpperCase())) score -= 1000;
        return { q, score, tie: Math.random() };
      };
      let scored = pool.map(scoreGk);
      matchedCount = scored.filter((x) => x.score > 0).length;
      if (matchedCount === 0) {
        const globalScored = VERIFIED_GK_BANK.map(scoreGk).filter((x) => x.score > 0);
        if (globalScored.length > 0) {
          const seenIds = new Set(globalScored.map((x) => x.q.id));
          scored = [...globalScored, ...scored.filter((x) => !seenIds.has(x.q.id))];
          matchedCount = globalScored.length;
        }
      }
      scored.sort((a, b) => b.score - a.score || b.tie - a.tie);
      orderedPool = scored.map((x) => x.q);
    }

    const selected = [];
    let gkIdx = 0;
    for (let i = 0; i < desiredCount; i++) {
      if (isMathPrompt) {
        selected.push(generateDeterministicMathQuestion(baseSeed + i));
      } else if (gkIdx < matchedCount) {
        selected.push(orderedPool[gkIdx++]);
      } else if (i % 3 === 2) {
        selected.push(generateDeterministicMathQuestion(baseSeed + i));
      } else if (orderedPool.length > 0) {
        selected.push(orderedPool[gkIdx++ % orderedPool.length]);
      }
    }
    recordGlobalRecent(gameType, packOrCategory, selected.map((x) => x.question));
    return {
      source: 'smart_composer',
      label: cleanPrompt ? `Custom GK: ${cleanPrompt}` : `Dynamic ${locationId.toUpperCase()} GK + Math`,
      questions: selected
    };
  }

  if (gameType === 'treasure') {
    return {
      source: 'smart_composer',
      ...generateRandomizedTreasureHunt(desiredCount, cleanPrompt)
    };
  }

  if (gameType === 'vault') {
    return {
      source: 'smart_composer',
      mission: generateDynamicVaultMission(themeId, cleanPrompt)
    };
  }

  if (gameType === 'word_rush') {
    return {
      source: 'smart_composer',
      round: generateDynamicWordRack(cleanPrompt)
    };
  }

  return { source: 'smart_composer' };
}

function scrambleWordLetters(word) {
  const original = String(word || '').toUpperCase().replace(/[^A-Z]/g, '');
  const clean = original.split('');
  if (clean.length <= 1) return original || word;
  for (let i = clean.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [clean[i], clean[j]] = [clean[j], clean[i]];
  }
  if (clean.join('') === original) {
    clean.push(clean.shift());
    if (clean.join('') === original) {
      const diffIdx = clean.findIndex((ch) => ch !== clean[0]);
      if (diffIdx > 0) {
        [clean[0], clean[diffIdx]] = [clean[diffIdx], clean[0]];
      }
    }
  }
  return clean.join('  ');
}

const MAX_AI_RESPONSE_BYTES = 256 * 1024;

const AI_PROVIDER_DEFAULTS = {
  gemini: { model: 'gemini-3-flash-preview', label: 'Gemini' },
  openai: { model: 'gpt-4o-mini', baseUrl: 'https://api.openai.com/v1', label: 'OpenAI' },
  anthropic: { model: 'claude-3-5-haiku-latest', label: 'Claude' },
  groq: { model: 'llama-3.3-70b-versatile', baseUrl: 'https://api.groq.com/openai/v1', label: 'Groq' },
  openrouter: { model: 'openai/gpt-4o-mini', baseUrl: 'https://openrouter.ai/api/v1', label: 'OpenRouter' },
  openai_compatible: { model: 'gpt-4o-mini', baseUrl: '', label: 'Custom AI' }
};

function isBlockedIpv4(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = nums;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 10) return true; // 10.0.0.0/8 RFC1918
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 RFC1918
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 RFC1918
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function parseIpv6Groups(ip) {
  let addr = ip.toLowerCase();
  const lastColon = addr.lastIndexOf(':');
  if (lastColon !== -1 && addr.slice(lastColon + 1).includes('.')) {
    const v4Parts = addr.slice(lastColon + 1).split('.').map(Number);
    if (v4Parts.length !== 4 || v4Parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
      return null;
    }
    const hi = ((v4Parts[0] << 8) | v4Parts[1]).toString(16);
    const lo = ((v4Parts[2] << 8) | v4Parts[3]).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const halves = addr.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && missing !== 0) return null;
  if (halves.length === 2 && missing < 0) return null;
  const full = [...left, ...Array(Math.max(0, missing)).fill('0'), ...right];
  if (full.length !== 8) return null;
  const groups = full.map((g) => parseInt(g, 16));
  if (groups.some((n) => !Number.isInteger(n) || n < 0 || n > 0xffff)) return null;
  return groups;
}

function isBlockedIpAddress(ip) {
  const clean = String(ip || '').trim().toLowerCase().replace(/^\[|\]$/g, '').split('%')[0];
  const family = net.isIP(clean);
  if (family === 4) return isBlockedIpv4(clean);
  if (family === 6) {
    const g = parseIpv6Groups(clean);
    if (!g) return true;
    const isAllZero = g.every((w) => w === 0);
    if (isAllZero) return true; // :: unspecified
    const isLoopback = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0 && g[6] === 0 && g[7] === 1;
    if (isLoopback) return true; // ::1 loopback
    if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 ULA
    if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    // ::ffff:0:0/96 IPv4-mapped IPv6
    if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff) {
      const v4 = `${(g[6] >> 8) & 255}.${g[6] & 255}.${(g[7] >> 8) & 255}.${g[7] & 255}`;
      return isBlockedIpv4(v4);
    }
    return false;
  }
  return true;
}

export function isSafePublicHttpsUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    if (net.isIP(host)) {
      return !isBlockedIpAddress(host);
    }
    return true;
  } catch {
    return false;
  }
}

export async function assertSafePublicHttpsUrl(rawUrl) {
  if (!isSafePublicHttpsUrl(rawUrl)) {
    throw Object.assign(new Error('Unsafe AI base URL'), { code: 'SSRF_BLOCKED' });
  }
  const u = new URL(rawUrl);
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (net.isIP(host)) {
    if (isBlockedIpAddress(host)) {
      throw Object.assign(new Error('Unsafe AI base URL'), { code: 'SSRF_BLOCKED' });
    }
    return true;
  }
  const records = await dns.promises.lookup(host, { all: true });
  if (!Array.isArray(records) || records.length === 0) {
    throw Object.assign(new Error('AI base URL DNS resolution failed'), { code: 'DNS_FAILED' });
  }
  for (const rec of records) {
    if (isBlockedIpAddress(rec.address)) {
      throw Object.assign(new Error('AI base URL resolves to blocked IP'), { code: 'SSRF_BLOCKED' });
    }
  }
  return true;
}

async function readBoundedJson(resp, maxBytes = MAX_AI_RESPONSE_BYTES) {
  const contentLength = Number(resp.headers?.get?.('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    try { await resp.body?.cancel?.(); } catch {}
    throw Object.assign(new Error('AI response too large'), { code: 'RESPONSE_TOO_LARGE' });
  }
  if (resp.body && typeof resp.body.getReader === 'function') {
    const reader = resp.body.getReader();
    const chunks = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw Object.assign(new Error('AI response too large'), { code: 'RESPONSE_TOO_LARGE' });
      }
      chunks.push(Buffer.from(value.buffer, value.byteOffset, value.byteLength));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  }
  const text = await resp.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw Object.assign(new Error('AI response too large'), { code: 'RESPONSE_TOO_LARGE' });
  }
  return JSON.parse(text);
}

function resolveEffectiveAiConfig(aiConfig, legacyApiKey) {
  if (aiConfig && typeof aiConfig === 'object' && typeof aiConfig.apiKey === 'string' && aiConfig.apiKey.trim()) {
    const provider = AI_PROVIDER_DEFAULTS[aiConfig.provider] ? aiConfig.provider : 'gemini';
    const def = AI_PROVIDER_DEFAULTS[provider];
    const model = String(aiConfig.model || def.model || '').trim().slice(0, 80) || def.model;
    const baseUrl =
      provider === 'openai_compatible'
        ? String(aiConfig.baseUrl || '').trim().replace(/\/+$/, '')
        : def.baseUrl || '';
    if (provider === 'openai_compatible' && !isSafePublicHttpsUrl(baseUrl)) {
      return null;
    }
    return { provider, apiKey: aiConfig.apiKey.trim().slice(0, 200), model, baseUrl };
  }
  const cleanLegacy = String(legacyApiKey || '').trim();
  if (cleanLegacy) {
    return { provider: 'gemini', apiKey: cleanLegacy.slice(0, 200), model: AI_PROVIDER_DEFAULTS.gemini.model, baseUrl: '' };
  }
  if (process.env.GEMINI_API_KEY) {
    return { provider: 'gemini', apiKey: process.env.GEMINI_API_KEY.trim(), model: AI_PROVIDER_DEFAULTS.gemini.model, baseUrl: '' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', apiKey: process.env.OPENAI_API_KEY.trim(), model: AI_PROVIDER_DEFAULTS.openai.model, baseUrl: AI_PROVIDER_DEFAULTS.openai.baseUrl };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: 'anthropic', apiKey: process.env.ANTHROPIC_API_KEY.trim(), model: AI_PROVIDER_DEFAULTS.anthropic.model, baseUrl: '' };
  }
  if (process.env.GROQ_API_KEY) {
    return { provider: 'groq', apiKey: process.env.GROQ_API_KEY.trim(), model: AI_PROVIDER_DEFAULTS.groq.model, baseUrl: AI_PROVIDER_DEFAULTS.groq.baseUrl };
  }
  return null;
}

function extractJsonObject(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i) || trimmed.match(/(\{[\s\S]*\})/);
    if (!match) return null;
    return JSON.parse(match[1].trim());
  }
}

async function callAiStructured({
  aiConfig,
  gameType,
  packOrCategory = '',
  promptText,
  count = 10,
  themeId,
  locationId,
  ageGroups,
  excludeAnswers = []
}) {
  const regionNames = {
    us: 'United States',
    global: 'Global / International',
    uk_eu: 'United Kingdom & Europe',
    ca: 'Canada',
    au: 'Australia',
    in: 'India'
  };
  const desiredCount = clampRoundCount(count, 10);
  const requestCount = Math.min(34, desiredCount + 4);
  const excludeSet = normalizeExcludeSet(excludeAnswers);
  const excludeNote =
    excludeAnswers.length > 0
      ? `\nANTI-REPEAT RULE (CRITICAL): Do NOT repeat or reuse any of these previously played answers/questions: ${excludeAnswers.slice(-50).join(', ')}. Invent completely fresh, different items!`
      : '';
  const themeNote = themeId && themeId !== 'studio' ? ` Holiday/Event Theme: ${themeId}.` : '';
  const contextLine = `Audience Location: ${regionNames[locationId] || 'United States'}.${themeNote} Ages: ${ageGroups.join(', ')}. ${
    promptText ? `Category / Prompt: "${promptText}".` : 'Generate a fresh, family-friendly round!'
  } Random freshness seed: ${crypto.randomInt(1000, 99999)}.${excludeNote}`;

  const wantsRebus =
    gameType === 'icon_puzzle' &&
    (packOrCategory === 'rebus' || /\b(rebus|say what you see|wordplay)\b/i.test(String(promptText || '')));

  let spec = '';
  if (gameType === 'icon_puzzle' && wantsRebus) {
    spec = [
      `Return valid JSON only: {"items":[{"roundTitle":"Visual Wordplay · Say What You See","prompt":"short visual cue instruction","hint":"helpful clue WITHOUT repeating the answer words","answer":"UPPERCASE PHRASE","acceptedAnswers":["lowercase"],"rebusLayout":{"type":"stacked"|"between"|"spaced"|"vertical"|"inside","top":"","bottom":"","left":"","center":"","right":"","word":""}}]}.`,
      `Generate exactly ${requestCount} clever, unmistakable "Say What You See" visual wordplay (Rebus) puzzles.`,
      `LAYOUT RULES (CRITICAL — NEVER spell the spatial word like OVER/UNDER/BETWEEN/OUTSIDE/ABOVE/INSIDE literally in the layout!):`,
      `- "stacked": top word above bottom word implies OVER or UNDER (e.g. top:"STAND", bottom:"I" -> "I UNDERSTAND"; top:"MIND", bottom:"MATTER" -> "MIND OVER MATTER"; top:"YOU", bottom:"THE LAW" -> "ABOVE THE LAW"). NEVER put "OVER"/"UNDER"/"ABOVE" in top or bottom!`,
      `- "between": center word sitting between left & right implies BETWEEN or IN THE MIDDLE (e.g. left:"YOU", center:"JUST", right:"ME" -> "JUST BETWEEN YOU AND ME"; left:"LINES", center:"READ", right:"LINES" -> "READ BETWEEN THE LINES").`,
      `- "spaced": single word with wide spacing implies LONG or WIDE (e.g. word:"TIME" -> "LONG TIME"; word:"OPEN" -> "WIDE OPEN").`,
      `- "vertical": single word written vertically top-to-bottom implies DOWN or FALLING (e.g. word:"TOWN" -> "DOWNTOWN"; word:"WATER" -> "WATERFALL").`,
      `- "inside": "center" is drawn INSIDE a box and "right" sits OUTSIDE the box (e.g. center:"BOX", right:"THINK" -> "THINK OUTSIDE THE BOX").`,
      `Vary the layout types across the puzzles. Never put the full answer text literally inside the layout!`
    ].join('\n');
  } else if (gameType === 'icon_puzzle') {
    spec = [
      `Return valid JSON only: {"items":[{"roundTitle":"string","prompt":"3 emojis joined with  +  ","hint":"short helpful clue without giving away the title","answer":"UPPERCASE ANSWER","acceptedAnswers":["lowercase","short alias"],"wikiActors":["Exact_English_Wikipedia_Page_Title"],"wikiPoster":"Exact_English_Wikipedia_Article_Title","wikiPortrait":"","year":"2022","industry":"Hindi · Bollywood"}]}.`,
      `Generate exactly ${requestCount} clever, universally recognizable emoji/icon picture puzzles strictly matching the requested Category / Prompt.`,
      `STRICT RULES FOR ICON PUZZLES:`,
      `1) "prompt" MUST contain ONLY 2 to 4 specific emojis joined with "  +  " (ZERO English letters, ZERO answer words, and avoid generic filler like 🎬, 🎥, 📽️, 🇮🇳).`,
      `2) Stay 100% strictly inside the requested category (e.g. if Telugu Movies, ONLY Telugu films; if Bollywood, ONLY Hindi films; if Actors, ONLY real actors/celebrities).`,
      `3) For live-action movies, populate "wikiActors" with 1-2 exact English Wikipedia page titles of the lead cast and "wikiPoster" with the exact English Wikipedia article title of the film. Leave "wikiActors" empty for animated movies or non-movie puzzles.`,
      `4) For actors or fictional characters, populate "wikiPortrait" with their exact English Wikipedia page title.`,
      `5) No duplicate answers. Include common short aliases in "acceptedAnswers".`
    ].join('\n');
  } else if (gameType === 'word_scramble') {
    spec = `Return valid JSON only: {"items":[{"roundTitle":"string","answer":"SINGLE UPPERCASE WORD 5-11 LETTERS","hint":"short helpful clue"}]}. Generate exactly ${requestCount} fun single-word scramble puzzles strictly matching the requested Category / Prompt with unique answers.`;
  } else if (gameType === 'gk_math') {
    spec = `Return valid JSON only: {"questions":[{"category":"string","difficulty":"kids"|"teens"|"adults","question":"string","options":["A","B","C","D"],"correctIndex":0,"hint":"short clue","didYouKnow":"1-sentence verified fact","kidsVariant":{"question":"easier kids question","options":["A","B","C","D"],"correctIndex":0}}]}. Generate exactly ${requestCount} verified, fresh trivia questions strictly matching the requested category.`;
  } else if (gameType === 'treasure') {
    const clueCount = Math.max(3, Math.min(8, desiredCount));
    spec =
      `Return valid JSON only: {"title":"string","clues":[{"step":1,"hidingSpot":"safe spot","hint":"fun clue","kidsHint":"easier kids clue","hintStyle":"Rhyme"|"Emoji","unlockCode":"3-digit string"}]}. Generate ${clueCount} unique treasure hunt stops.`;
  } else {
    return null;
  }

  const fullPrompt = `${spec}\n\n${contextLine}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 22_000);
  let rawText = '';

  try {
    if (aiConfig.provider === 'gemini') {
      const modelsToTry = aiConfig.model === 'gemini-3.1-flash-lite'
        ? [aiConfig.model]
        : [aiConfig.model, 'gemini-3.1-flash-lite'];
      let resp = null;
      for (const modelName of modelsToTry) {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`;
        resp = await fetch(endpoint, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': aiConfig.apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.9,
              thinkingConfig: { thinkingBudget: 0 }
            }
          })
        });
        if (resp.ok || ![404, 429, 503].includes(resp.status)) break;
        try { await resp.body?.cancel?.(); } catch {}
      }
      if (!resp || !resp.ok) {
        console.warn(`${aiConfig.provider} live request failed (HTTP ${resp?.status || 'ERR'})`);
        return null;
      }
      const json = await readBoundedJson(resp);
      rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (aiConfig.provider === 'anthropic') {
      const resp = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        redirect: 'error',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': aiConfig.apiKey,
          'anthropic-version': '2023-06-01'
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: aiConfig.model,
          max_tokens: 4096,
          temperature: 0.9,
          system: 'You are a family party game content generator. Always respond with valid JSON matching the requested schema and nothing else.',
          messages: [{ role: 'user', content: fullPrompt }]
        })
      });
      if (!resp.ok) {
        console.warn(`${aiConfig.provider} live request failed (HTTP ${resp.status})`);
        return null;
      }
      const json = await readBoundedJson(resp);
      rawText = json?.content?.[0]?.text || '';
    } else {
      // OpenAI, Groq, OpenRouter, or Custom OpenAI-compatible HTTPS endpoint
      const base = aiConfig.baseUrl || AI_PROVIDER_DEFAULTS.openai.baseUrl;
      if (aiConfig.provider === 'openai_compatible') {
        await assertSafePublicHttpsUrl(base);
      }
      const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiConfig.apiKey}`
      };
      if (aiConfig.provider === 'openrouter') {
        headers['HTTP-Referer'] = 'https://wooplio-tv.cloud.run';
        headers['X-Title'] = 'Wooplio';
      }
      const basePayload = {
        model: aiConfig.model,
        temperature: 0.9,
        messages: [
          { role: 'system', content: 'You are a family party game content generator. Output strictly valid JSON.' },
          { role: 'user', content: fullPrompt }
        ]
      };
      let resp = await fetch(endpoint, {
        method: 'POST',
        redirect: 'error',
        headers,
        signal: controller.signal,
        body: JSON.stringify({ ...basePayload, response_format: { type: 'json_object' } })
      });
      if (resp.status === 400 && (aiConfig.provider === 'openrouter' || aiConfig.provider === 'openai_compatible')) {
        try { await resp.body?.cancel?.(); } catch {}
        resp = await fetch(endpoint, {
          method: 'POST',
          redirect: 'error',
          headers,
          signal: controller.signal,
          body: JSON.stringify(basePayload)
        });
      }
      if (!resp.ok) {
        console.warn(`${aiConfig.provider} live request failed (HTTP ${resp.status})`);
        return null;
      }
      const json = await readBoundedJson(resp);
      rawText = json?.choices?.[0]?.message?.content || '';
    }
  } finally {
    clearTimeout(timeout);
  }

  const parsed = extractJsonObject(rawText);
  if (!parsed) return null;
  const providerLabel = AI_PROVIDER_DEFAULTS[aiConfig.provider]?.label || 'AI';

  if (gameType === 'icon_puzzle' && Array.isArray(parsed.items) && parsed.items.length > 0) {
    const seenAnswers = new Set();
    const cleaned = [];
    const allowedRebusTypes = new Set(['stacked', 'between', 'spaced', 'vertical', 'inside']);

    for (let idx = 0; idx < parsed.items.length; idx++) {
      const it = parsed.items[idx];
      const answer = String(it?.answer || '').trim().toUpperCase().slice(0, 60);
      if (!answer || seenAnswers.has(answer) || excludeSet.has(answer)) continue;

      const accepted = Array.isArray(it?.acceptedAnswers)
        ? it.acceptedAnswers.map((a) => String(a).trim().toLowerCase()).filter(Boolean)
        : [];
      if (!accepted.includes(answer.toLowerCase())) accepted.unshift(answer.toLowerCase());

      if (wantsRebus && it?.rebusLayout && allowedRebusTypes.has(it.rebusLayout.type)) {
        const rl = it.rebusLayout;
        const cleanLayout = {
          type: rl.type,
          ...(rl.top ? { top: String(rl.top).trim().slice(0, 24) } : {}),
          ...(rl.bottom ? { bottom: String(rl.bottom).trim().slice(0, 24) } : {}),
          ...(rl.left ? { left: String(rl.left).trim().slice(0, 20) } : {}),
          ...(rl.center ? { center: String(rl.center).trim().slice(0, 20) } : {}),
          ...(rl.right ? { right: String(rl.right).trim().slice(0, 20) } : {}),
          ...(rl.word ? { word: String(rl.word).trim().slice(0, 18) } : {})
        };
        const validLayout =
          (rl.type === 'stacked' && cleanLayout.top && cleanLayout.bottom) ||
          (rl.type === 'between' && cleanLayout.left && cleanLayout.center && cleanLayout.right) ||
          ((rl.type === 'spaced' || rl.type === 'vertical') && cleanLayout.word) ||
          (rl.type === 'inside' && cleanLayout.center && cleanLayout.right);
        if (!validLayout) continue;
        // Reject spoiled layouts that literally spell the answer or spatial prepositions
        const layoutTokens = [cleanLayout.top, cleanLayout.bottom, cleanLayout.left, cleanLayout.center, cleanLayout.right, cleanLayout.word]
          .filter(Boolean)
          .map((t) => t.toUpperCase());
        const joinedNorm = layoutTokens.join(' ').replace(/[^A-Z0-9 ]/g, '').trim();
        const ansNorm = answer.replace(/[^A-Z0-9 ]/g, '').trim();
        if (joinedNorm === ansNorm) continue;
        if (rl.type === 'stacked' && /\b(OVER|UNDER|ABOVE|BELOW)\b/.test(joinedNorm)) continue;
        if (rl.type === 'between' && /\b(BETWEEN|MIDDLE)\b/.test(joinedNorm)) continue;
        if (rl.type === 'inside' && /\b(INSIDE|OUTSIDE)\b/.test(joinedNorm)) continue;
        seenAnswers.add(answer);
        cleaned.push({
          id: `ai-reb-${Date.now()}-${cleaned.length}`,
          kind: 'rebus',
          roundTitle: String(it?.roundTitle || 'Visual Wordplay · Say What You See').slice(0, 70),
          prompt: String(it?.prompt || 'Say what you see').slice(0, 80),
          hint: String(it?.hint || '').slice(0, 140),
          answer,
          acceptedAnswers: accepted,
          rebusLayout: cleanLayout
        });
      } else {
        const cleanPrompt = sanitizeAiEmojiPrompt(it?.prompt);
        if (!cleanPrompt) continue;
        seenAnswers.add(answer);
        cleaned.push({
          id: `ai-ic-${Date.now()}-${cleaned.length}`,
          kind: 'emoji_clue',
          roundTitle: String(it?.roundTitle || `${providerLabel} Icon Puzzle`).slice(0, 70),
          prompt: cleanPrompt,
          hint: String(it?.hint || '').slice(0, 140),
          answer,
          acceptedAnswers: accepted,
          wikiActors: Array.isArray(it?.wikiActors)
            ? it.wikiActors.map((a) => String(a || '').trim()).filter(Boolean).slice(0, 2)
            : [],
          wikiPoster: String(it?.wikiPoster || '').trim().slice(0, 100),
          wikiPortrait: String(it?.wikiPortrait || '').trim().slice(0, 100),
          year: String(it?.year || '').trim().slice(0, 12),
          industry: String(it?.industry || '').trim().slice(0, 40)
        });
      }
      if (cleaned.length >= desiredCount) break;
    }
    if (cleaned.length === 0) return null;
    const enrichedItems = wantsRebus ? cleaned : await enrichIconPuzzleDeck(cleaned);
    return { label: promptText || `${providerLabel} Live Icons`, items: enrichedItems };
  }

  if (gameType === 'word_scramble' && Array.isArray(parsed.items) && parsed.items.length > 0) {
    const seenWords = new Set();
    const items = [];
    for (const it of parsed.items) {
      const ans = String(it?.answer || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 14);
      if (ans.length < 4 || seenWords.has(ans) || excludeSet.has(ans)) continue;
      seenWords.add(ans);
      items.push({
        id: `gem-ws-${Date.now()}-${items.length}`,
        kind: 'scramble',
        roundTitle: String(it?.roundTitle || 'AI Word Scramble').slice(0, 70),
        prompt: scrambleWordLetters(ans),
        hint: String(it?.hint || '').slice(0, 140),
        answer: ans,
        acceptedAnswers: [ans.toLowerCase()]
      });
      if (items.length >= desiredCount) break;
    }
    if (items.length === 0) return null;
    return { label: promptText || `${providerLabel} Live Scrambles`, items };
  }

  if (gameType === 'gk_math' && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
    const seenQ = new Set();
    const questions = [];
    for (const q of parsed.questions) {
      const qText = String(q?.question || '').trim().slice(0, 220);
      if (!qText || seenQ.has(qText.toUpperCase()) || excludeSet.has(qText.toUpperCase())) continue;
      seenQ.add(qText.toUpperCase());
      questions.push({
        id: `gem-gk-${Date.now()}-${questions.length}`,
        category: String(q.category || 'Trivia').slice(0, 40),
        difficulty: ['kids', 'teens', 'adults'].includes(q.difficulty) ? q.difficulty : 'teens',
        question: qText,
        options: Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => String(o).slice(0, 100)) : ['A', 'B', 'C', 'D'],
        correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
        hint: String(q.hint || '').slice(0, 140),
        didYouKnow: String(q.didYouKnow || '').slice(0, 240),
        kidsVariant:
          q.kidsVariant && Array.isArray(q.kidsVariant.options)
            ? {
                question: String(q.kidsVariant.question || '').slice(0, 200),
                options: q.kidsVariant.options.slice(0, 4).map((o) => String(o).slice(0, 100)),
                correctIndex: Math.max(0, Math.min(3, Number(q.kidsVariant.correctIndex) || 0))
              }
            : undefined
      });
      if (questions.length >= desiredCount) break;
    }
    if (questions.length === 0) return null;
    return { label: promptText || `${providerLabel} Live GK`, questions };
  }

  if (gameType === 'treasure' && Array.isArray(parsed.clues) && parsed.clues.length > 0) {
    const clues = parsed.clues.slice(0, 8).map((c, idx) => ({
      step: idx + 1,
      hidingSpot: String(c.hidingSpot || 'Living Room').slice(0, 120),
      hint: String(c.hint || '').slice(0, 240),
      kidsHint: String(c.kidsHint || '').slice(0, 160),
      hintStyle: c.hintStyle === 'Emoji' ? 'Emoji' : 'Rhyme',
      unlockCode: String(c.unlockCode || 100 + idx * 111).slice(0, 8)
    }));
    return { title: String(parsed.title || 'AI Treasure Hunt').slice(0, 100), clues };
  }

  return null;
}
