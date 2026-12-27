import crypto from 'node:crypto';

// ============================================================
// 1. EXPANDED GUESS THE WORD & EMOJI BANK (80+ Curated Puzzles)
// Packs: new_year, diwali, movies, kids, holidays, rebus, all
// ============================================================
export const EMOJI_WORD_PACKS = [
  { id: 'all', label: 'All-Access Mix', emoji: '🎲' },
  { id: 'new_year', label: "New Year's Eve", emoji: '🎆' },
  { id: 'diwali', label: 'Diwali & India', emoji: '🪔' },
  { id: 'movies', label: 'Movies & Pop Culture', emoji: '🎬' },
  { id: 'kids', label: 'Kids & Animals', emoji: '🚀' },
  { id: 'holidays', label: 'Christmas / Halloween / Holidays', emoji: '🎄' },
  { id: 'rebus', label: 'Visual Rebus Brainteasers', emoji: '🧠' }
];

export const EMOJI_WORD_BANK = [
  // ---- NEW YEAR'S EVE PACK (including user's 31st Night slides + extras) ----
  {
    id: 'ny-1',
    pack: 'new_year',
    kind: 'emoji_clue',
    roundTitle: 'Emoji Picture Clue · Zero Reading!',
    prompt: '☀️  +  🌻',
    hint: 'A bright tall yellow flower',
    kidsHint: 'SUN + FLOWER',
    answer: 'SUNFLOWER',
    acceptedAnswers: ['sunflower', 'sun flower']
  },
  {
    id: 'ny-2',
    pack: 'new_year',
    kind: 'emoji_clue',
    roundTitle: 'Emoji Picture Clue · Zero Reading!',
    prompt: '🌧️  +  🎀',
    hint: 'Seven colors in the sky after rain',
    kidsHint: 'RAIN + BOW',
    answer: 'RAINBOW',
    acceptedAnswers: ['rainbow', 'rain bow']
  },
  {
    id: 'ny-3',
    pack: 'new_year',
    kind: 'emoji_clue',
    roundTitle: 'Emoji Picture Clue · Zero Reading!',
    prompt: '🧈  +  🦋',
    hint: 'A colorful winged insect',
    kidsHint: 'BUTTER + FLY',
    answer: 'BUTTERFLY',
    acceptedAnswers: ['butterfly', 'butter fly']
  },
  {
    id: 'ny-4',
    pack: 'new_year',
    kind: 'emoji_clue',
    roundTitle: 'Emoji Picture Clue · Zero Reading!',
    prompt: '🔥  +  WORKS',
    hint: 'Lights up the midnight sky!',
    kidsHint: 'FIRE + WORKS',
    answer: 'FIREWORKS',
    acceptedAnswers: ['fireworks', 'firework', 'fire works']
  },
  {
    id: 'ny-5',
    pack: 'new_year',
    kind: 'scramble',
    roundTitle: 'Party & Food Scramble',
    prompt: 'T  R  A  P  Y',
    hint: '🎉 Fun celebration',
    kidsHint: 'Starts with P (5 letters)',
    answer: 'PARTY',
    acceptedAnswers: ['party']
  },
  {
    id: 'ny-6',
    pack: 'new_year',
    kind: 'scramble',
    roundTitle: 'Party & Food Scramble',
    prompt: 'C  I  M  S  U',
    hint: '🎵 Dancing sound',
    kidsHint: 'Starts with M (5 letters)',
    answer: 'MUSIC',
    acceptedAnswers: ['music']
  },
  {
    id: 'ny-7',
    pack: 'new_year',
    kind: 'scramble',
    roundTitle: 'Party & Food Scramble',
    prompt: 'G  I  H  N  D  M  T  I',
    hint: '🕛 12:00 AM',
    kidsHint: 'MID + NIGHT',
    answer: 'MIDNIGHT',
    acceptedAnswers: ['midnight', 'mid night']
  },
  {
    id: 'ny-8',
    pack: 'new_year',
    kind: 'scramble',
    roundTitle: 'Party & Food Scramble',
    prompt: 'S  A  S  O  M  A',
    hint: '🥟 Crispy triangle snack',
    kidsHint: 'SAM + OSA',
    answer: 'SAMOSA',
    acceptedAnswers: ['samosa']
  },
  {
    id: 'ny-9',
    pack: 'new_year',
    kind: 'emoji_clue',
    roundTitle: 'Emoji Picture Clue',
    prompt: '🕛  +  🔟  9️⃣  8️⃣  ⬇️',
    hint: 'What everyone shouts together before January 1st!',
    kidsHint: 'COUNT + DOWN',
    answer: 'COUNTDOWN',
    acceptedAnswers: ['countdown', 'count down']
  },
  {
    id: 'ny-10',
    pack: 'new_year',
    kind: 'scramble',
    roundTitle: 'New Year Scramble',
    prompt: 'F  E  T  C  O  N  I  T',
    hint: '🎊 Colorful paper shower at midnight',
    kidsHint: 'CON + FETTI',
    answer: 'CONFETTI',
    acceptedAnswers: ['confetti']
  },

  // ---- DIWALI & INDIAN FESTIVALS PACK ----
  {
    id: 'diw-1',
    pack: 'diwali',
    kind: 'emoji_clue',
    roundTitle: 'Festive Emoji Clue',
    prompt: '🪔  +  ✨  +  🏠',
    hint: 'The Festival of Lights',
    kidsHint: 'Starts with DI...',
    answer: 'DIWALI',
    acceptedAnswers: ['diwali', 'deepavali']
  },
  {
    id: 'diw-2',
    pack: 'diwali',
    kind: 'emoji_clue',
    roundTitle: 'Festive Emoji Clue',
    prompt: '🌈  +  💦  +  🎨',
    hint: 'Spring festival of colors!',
    kidsHint: '4 letters, starts with H',
    answer: 'HOLI',
    acceptedAnswers: ['holi']
  },
  {
    id: 'diw-3',
    pack: 'diwali',
    kind: 'scramble',
    roundTitle: 'Festive Scramble',
    prompt: 'G  O  L  A  N  R  I',
    hint: '🌺 Colorful doorstep floor art',
    kidsHint: 'RAN + GOLI',
    answer: 'RANGOLI',
    acceptedAnswers: ['rangoli']
  },
  {
    id: 'diw-4',
    pack: 'diwali',
    kind: 'scramble',
    roundTitle: 'Indian Treats Scramble',
    prompt: 'J  A  B  I  L  E',
    hint: '🥨 Crispy orange spiral sweet soaked in syrup',
    kidsHint: 'JA + LEBI',
    answer: 'JALEBI',
    acceptedAnswers: ['jalebi']
  },
  {
    id: 'diw-5',
    pack: 'diwali',
    kind: 'scramble',
    roundTitle: 'Indian Treats Scramble',
    prompt: 'B  I  Y  R  A  N  I',
    hint: '🍛 Fragrant spiced rice feast',
    kidsHint: 'BIR + YANI',
    answer: 'BIRYANI',
    acceptedAnswers: ['biryani']
  },
  {
    id: 'diw-6',
    pack: 'diwali',
    kind: 'emoji_clue',
    roundTitle: 'Desi Emoji Clue',
    prompt: '🏏  +  🏆  +  🇮🇳',
    hint: 'Most loved sport across India!',
    kidsHint: 'Starts with CR...',
    answer: 'CRICKET',
    acceptedAnswers: ['cricket', 'world cup']
  },
  {
    id: 'diw-7',
    pack: 'diwali',
    kind: 'emoji_clue',
    roundTitle: 'Desi Emoji Clue',
    prompt: '🌹  +  💧  +  🍩',
    hint: 'Warm syrup-soaked round Indian dessert',
    kidsHint: 'GULAB + ...',
    answer: 'GULAB JAMUN',
    acceptedAnswers: ['gulab jamun', 'gulabjamun']
  },
  {
    id: 'diw-8',
    pack: 'diwali',
    kind: 'scramble',
    roundTitle: 'Festive Scramble',
    prompt: 'A  N  T  A  K  S  H  A  R  I',
    hint: '🎤 Classic family singing chain game',
    kidsHint: 'ANTAK + SHARI',
    answer: 'ANTAKSHARI',
    acceptedAnswers: ['antakshari']
  },
  {
    id: 'diw-9',
    pack: 'diwali',
    kind: 'emoji_clue',
    roundTitle: 'Desi Emoji Clue',
    prompt: '🫖  +  🌶️  +  🥛',
    hint: 'Spiced Indian tea everyone loves with snacks',
    kidsHint: 'MASALA + ...',
    answer: 'MASALA CHAI',
    acceptedAnswers: ['masala chai', 'chai', 'tea']
  },
  {
    id: 'diw-10',
    pack: 'diwali',
    kind: 'scramble',
    roundTitle: 'Festive Scramble',
    prompt: 'T  A  M  L  O  B  A',
    hint: '🎱 90-ball family Housie game!',
    kidsHint: 'TAM + BOLA',
    answer: 'TAMBOLA',
    acceptedAnswers: ['tambola', 'housie']
  },

  // ---- MOVIES & POP CULTURE PACK (Teens + Adults) ----
  {
    id: 'mov-1',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '🦁  +  👑',
    hint: 'Classic animated tale of Simba',
    kidsHint: 'THE LION ...',
    answer: 'THE LION KING',
    acceptedAnswers: ['lion king', 'the lion king']
  },
  {
    id: 'mov-2',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Bollywood Emoji Clue',
    prompt: '3️⃣  +  🤪  +  🎓',
    hint: 'Famous Aamir Khan college comedy ("All is well!")',
    kidsHint: '3 + IDIOTS',
    answer: '3 IDIOTS',
    acceptedAnswers: ['3 idiots', 'three idiots']
  },
  {
    id: 'mov-3',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '🕷️  +  🧑  +  🕸️',
    hint: 'Friendly neighborhood superhero',
    kidsHint: 'SPIDER + MAN',
    answer: 'SPIDER-MAN',
    acceptedAnswers: ['spiderman', 'spider-man', 'spider man']
  },
  {
    id: 'mov-4',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '❄️  +  👸  +  ⛄',
    hint: 'Disney hit with "Let It Go!"',
    kidsHint: 'Starts with FRO...',
    answer: 'FROZEN',
    acceptedAnswers: ['frozen']
  },
  {
    id: 'mov-5',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Bollywood Emoji Clue',
    prompt: '🚂  +  🌾  +  💘',
    hint: 'Iconic SRK & Kajol train romance (DDLJ)',
    kidsHint: 'Dilwale Dulhania ...',
    answer: 'DDLJ',
    acceptedAnswers: ['ddlj', 'dilwale dulhania le jayenge']
  },
  {
    id: 'mov-6',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '🚢  +  🧊  +  💔',
    hint: '1997 blockbuster starring Leonardo DiCaprio',
    kidsHint: 'Starts with TI...',
    answer: 'TITANIC',
    acceptedAnswers: ['titanic']
  },
  {
    id: 'mov-7',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '🦖  +  🦕  +  🏞️',
    hint: 'Dinosaur theme park adventure',
    kidsHint: 'JURASSIC + ...',
    answer: 'JURASSIC PARK',
    acceptedAnswers: ['jurassic park', 'jurassic world']
  },
  {
    id: 'mov-8',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Bollywood Emoji Clue',
    prompt: '🤼‍♀️  +  🥇  +  🇮🇳',
    hint: 'True story of the Phogat wrestling sisters',
    kidsHint: 'Starts with DAN...',
    answer: 'DANGAL',
    acceptedAnswers: ['dangal']
  },
  {
    id: 'mov-9',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '⚡  +  👓  +  🧙‍♂️  +  🦉',
    hint: 'Boy wizard who goes to Hogwarts',
    kidsHint: 'HARRY + ...',
    answer: 'HARRY POTTER',
    acceptedAnswers: ['harry potter']
  },
  {
    id: 'mov-10',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Indian Cinema Emoji Clue',
    prompt: '🔥  +  🌊  +  🤝  +  🕺',
    hint: 'Oscar-winning "Naatu Naatu" epic!',
    kidsHint: '3 identical letters!',
    answer: 'RRR',
    acceptedAnswers: ['rrr']
  },
  {
    id: 'mov-11',
    pack: 'movies',
    kind: 'emoji_clue',
    roundTitle: 'Movie Emoji Clue',
    prompt: '🔎  +  🐠  +  🌊',
    hint: 'Pixar clownfish adventure across the ocean',
    kidsHint: 'FINDING + ...',
    answer: 'FINDING NEMO',
    acceptedAnswers: ['finding nemo']
  },
  {
    id: 'mov-12',
    pack: 'movies',
    kind: 'scramble',
    roundTitle: 'Pop Culture Scramble',
    prompt: 'N  E  A  V  E  R  G  S',
    hint: '🦸 Earth’s Mightiest Heroes',
    kidsHint: 'AVEN + GERS',
    answer: 'AVENGERS',
    acceptedAnswers: ['avengers', 'the avengers']
  },

  // ---- KIDS & ANIMALS PACK (Zero-Reading Friendly!) ----
  {
    id: 'kid-1',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '⭐  +  🐟',
    hint: 'Five-armed sea creature on the ocean floor',
    kidsHint: 'STAR + FISH',
    answer: 'STARFISH',
    acceptedAnswers: ['starfish', 'star fish']
  },
  {
    id: 'kid-2',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🥞  +  🍳',
    hint: 'Fluffy breakfast cake cooked in a pan',
    kidsHint: 'PAN + CAKE',
    answer: 'PANCAKE',
    acceptedAnswers: ['pancake', 'pancakes', 'pan cake']
  },
  {
    id: 'kid-3',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🔥  +  🪰',
    hint: 'Tiny bug that glows in the dark at night',
    kidsHint: 'FIRE + FLY',
    answer: 'FIREFLY',
    acceptedAnswers: ['firefly', 'fire fly']
  },
  {
    id: 'kid-4',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🏀  +  🧺',
    hint: 'Bouncing orange ball thrown through a hoop',
    kidsHint: 'BASKET + BALL',
    answer: 'BASKETBALL',
    acceptedAnswers: ['basketball', 'basket ball']
  },
  {
    id: 'kid-5',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🦷  +  🖌️',
    hint: 'You use this every morning & night for shiny teeth!',
    kidsHint: 'TOOTH + BRUSH',
    answer: 'TOOTHBRUSH',
    acceptedAnswers: ['toothbrush', 'tooth brush']
  },
  {
    id: 'kid-6',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🍉  +  💧',
    hint: 'Big green juicy red summer fruit',
    kidsHint: 'WATER + MELON',
    answer: 'WATERMELON',
    acceptedAnswers: ['watermelon', 'water melon']
  },
  {
    id: 'kid-7',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🧁  +  ☕',
    hint: 'Mini birthday cake baked in a paper cup',
    kidsHint: 'CUP + CAKE',
    answer: 'CUPCAKE',
    acceptedAnswers: ['cupcake', 'cup cake']
  },
  {
    id: 'kid-8',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🌙  +  🚶',
    hint: 'Famous dance move & astronaut walk',
    kidsHint: 'MOON + WALK',
    answer: 'MOONWALK',
    acceptedAnswers: ['moonwalk', 'moon walk']
  },
  {
    id: 'kid-9',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🍿  +  🌽',
    hint: 'Crunchy movie theater snack that pops!',
    kidsHint: 'POP + CORN',
    answer: 'POPCORN',
    acceptedAnswers: ['popcorn', 'pop corn']
  },
  {
    id: 'kid-10',
    pack: 'kids',
    kind: 'scramble',
    roundTitle: 'Kids Animal Scramble',
    prompt: 'P  E  L  E  H  A  N  T',
    hint: '🐘 Biggest land animal with a long trunk',
    kidsHint: 'ELE + PHANT',
    answer: 'ELEPHANT',
    acceptedAnswers: ['elephant']
  },
  {
    id: 'kid-11',
    pack: 'kids',
    kind: 'scramble',
    roundTitle: 'Kids Space Scramble',
    prompt: 'T  O  R  C  K  E',
    hint: '🚀 Blasts astronauts into space',
    kidsHint: 'ROC + KET',
    answer: 'ROCKET',
    acceptedAnswers: ['rocket']
  },
  {
    id: 'kid-12',
    pack: 'kids',
    kind: 'emoji_clue',
    roundTitle: 'Kids Emoji Clue',
    prompt: '🐴  +  🌊',
    hint: 'Tiny curled creature swimming in the ocean',
    kidsHint: 'SEA + HORSE',
    answer: 'SEAHORSE',
    acceptedAnswers: ['seahorse', 'sea horse']
  },

  // ---- HOLIDAYS PACK (Christmas, Halloween, Valentine's, Thanksgiving) ----
  {
    id: 'hol-1',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Winter Emoji Clue',
    prompt: '❄️  +  👨',
    hint: 'Frosty friend with a carrot nose',
    kidsHint: 'SNOW + MAN',
    answer: 'SNOWMAN',
    acceptedAnswers: ['snowman', 'snow man']
  },
  {
    id: 'hol-2',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Christmas Emoji Clue',
    prompt: '🦌  +  🔴  +  👃',
    hint: 'Santa’s most famous glowing reindeer',
    kidsHint: 'Starts with RU...',
    answer: 'RUDOLPH',
    acceptedAnswers: ['rudolph', 'rudolf']
  },
  {
    id: 'hol-3',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Christmas Emoji Clue',
    prompt: '🍪  +  🏠  +  🍬',
    hint: 'Sweet edible house decorated with frosting',
    kidsHint: 'GINGERBREAD + ...',
    answer: 'GINGERBREAD HOUSE',
    acceptedAnswers: ['gingerbread house', 'gingerbread']
  },
  {
    id: 'hol-4',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Halloween Emoji Clue',
    prompt: '🎃  +  🕯️  +  😁',
    hint: 'Carved glowing pumpkin on October 31',
    kidsHint: 'JACK-O-...',
    answer: 'JACK-O-LANTERN',
    acceptedAnswers: ['jack o lantern', 'jack-o-lantern', 'pumpkin']
  },
  {
    id: 'hol-5',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Halloween Emoji Clue',
    prompt: '🍬  +  OR  +  👻',
    hint: 'What kids shout at doors on Halloween!',
    kidsHint: 'TRICK OR ...',
    answer: 'TRICK OR TREAT',
    acceptedAnswers: ['trick or treat']
  },
  {
    id: 'hol-6',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: "Valentine's Emoji Clue",
    prompt: '💘  +  👼  +  🏹',
    hint: 'Winged archer of love',
    kidsHint: '5 letters, starts with C',
    answer: 'CUPID',
    acceptedAnswers: ['cupid']
  },
  {
    id: 'hol-7',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: "Valentine's Emoji Clue",
    prompt: '🍯  +  🌙',
    hint: 'Post-wedding dream vacation',
    kidsHint: 'HONEY + MOON',
    answer: 'HONEYMOON',
    acceptedAnswers: ['honeymoon', 'honey moon']
  },
  {
    id: 'hol-8',
    pack: 'holidays',
    kind: 'emoji_clue',
    roundTitle: 'Thanksgiving Emoji Clue',
    prompt: '🎃  +  🥧',
    hint: 'Classic warm autumn Thanksgiving dessert',
    kidsHint: 'PUMPKIN + PIE',
    answer: 'PUMPKIN PIE',
    acceptedAnswers: ['pumpkin pie']
  },
  {
    id: 'hol-9',
    pack: 'holidays',
    kind: 'scramble',
    roundTitle: 'Holiday Scramble',
    prompt: 'T  U  R  Y  E  K',
    hint: '🦃 Centerpiece bird of Thanksgiving',
    kidsHint: 'TUR + KEY',
    answer: 'TURKEY',
    acceptedAnswers: ['turkey']
  },
  {
    id: 'hol-10',
    pack: 'holidays',
    kind: 'scramble',
    roundTitle: 'Winter Scramble',
    prompt: 'W  O  N  S  F  L  A  K  E',
    hint: '❄️ No two are ever identical!',
    kidsHint: 'SNOW + FLAKE',
    answer: 'SNOWFLAKE',
    acceptedAnswers: ['snowflake', 'snow flake']
  },

  // ---- VISUAL REBUS TYPOGRAPHY PACK ("Say What You See") ----
  {
    id: 'reb-1',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look closely at how the words are arranged!',
    hint: 'A secret phrase between two people',
    kidsHint: 'JUST is between YOU and ME!',
    answer: 'JUST BETWEEN YOU AND ME',
    acceptedAnswers: ['just between you and me', 'just between you & me', 'between you and me'],
    rebusLayout: { type: 'between', left: 'YOU', center: 'JUST', right: 'ME' }
  },
  {
    id: 'reb-2',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at what is above and below!',
    hint: 'What you say when something makes sense',
    kidsHint: 'I is UNDER STAND!',
    answer: 'I UNDERSTAND',
    acceptedAnswers: ['i understand', 'understand'],
    rebusLayout: { type: 'stacked', top: 'STAND', bottom: 'I' }
  },
  {
    id: 'reb-3',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at the spacing of the letters!',
    hint: 'When something stretches out for hours or years',
    kidsHint: 'Spaced out / LONG ...',
    answer: 'LONG TIME',
    acceptedAnswers: ['long time', 'spread out time', 'long time no see', 'space time'],
    rebusLayout: { type: 'spaced', word: 'TIME' }
  },
  {
    id: 'reb-4',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Notice the direction of the letters!',
    hint: 'A cheerful wish going top to bottom',
    kidsHint: 'HAPPY going DOWN / STAY HAPPY',
    answer: 'STAY HAPPY',
    acceptedAnswers: ['stay happy', 'happy down', 'downright happy'],
    rebusLayout: { type: 'vertical', word: 'HAPPY' }
  },
  {
    id: 'reb-5',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at where the word is placed!',
    hint: 'Creative problem-solving phrase',
    kidsHint: 'THINK is outside the BOX!',
    answer: 'THINK OUTSIDE THE BOX',
    acceptedAnswers: ['think outside the box', 'thinking outside the box'],
    rebusLayout: { type: 'inside', center: 'BOX', right: 'THINK' }
  },
  {
    id: 'reb-6',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at top vs. bottom!',
    hint: 'Famous phrase about willpower',
    kidsHint: 'MIND is OVER MATTER!',
    answer: 'MIND OVER MATTER',
    acceptedAnswers: ['mind over matter'],
    rebusLayout: { type: 'stacked', top: 'MIND', bottom: 'MATTER' }
  },
  {
    id: 'reb-7',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at top vs. bottom!',
    hint: 'When you are feeling sick or chilly',
    kidsHint: 'UNDER THE ...',
    answer: 'UNDER THE WEATHER',
    acceptedAnswers: ['under the weather'],
    rebusLayout: { type: 'stacked', top: 'THE WEATHER', bottom: 'ME' }
  },
  {
    id: 'reb-8',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at what is sitting in the middle!',
    hint: 'Classic idiom when things aren’t obvious',
    kidsHint: 'READ is BETWEEN THE LINES!',
    answer: 'READ BETWEEN THE LINES',
    acceptedAnswers: ['read between the lines', 'reading between the lines'],
    rebusLayout: { type: 'between', left: 'LINES', center: 'READ', right: 'LINES' }
  },
  {
    id: 'reb-9',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look closely at top vs. bottom!',
    hint: 'What happens at 6 AM when you wake up',
    kidsHint: 'HEAD OVER ...',
    answer: 'HEAD OVER HEELS',
    acceptedAnswers: ['head over heels'],
    rebusLayout: { type: 'stacked', top: 'HEAD', bottom: 'HEELS' }
  },
  {
    id: 'reb-10',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at the wide gap in the word!',
    hint: 'A quick rest during a busy day',
    kidsHint: 'COFFEE / TEA ... (spaced out!)',
    answer: 'BIG BREAK',
    acceptedAnswers: ['big break', 'long break', 'break time', 'coffee break'],
    rebusLayout: { type: 'spaced', word: 'BREAK' }
  },
  {
    id: 'reb-11',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at top vs. bottom!',
    hint: 'A cozy bedtime greeting',
    kidsHint: 'SLEEPING OVER / OVERNIGHT!',
    answer: 'OVERNIGHT',
    acceptedAnswers: ['overnight', 'over night'],
    rebusLayout: { type: 'stacked', top: 'OVER', bottom: 'NIGHT' }
  },
  {
    id: 'reb-12',
    pack: 'rebus',
    kind: 'rebus',
    roundTitle: 'Say What You See · Visual Rebus',
    prompt: 'Look at how the word drops straight down!',
    hint: 'An unforgettable autumn season',
    kidsHint: 'FALL going DOWN!',
    answer: 'WATERFALL',
    acceptedAnswers: ['waterfall', 'fall down', 'falling down', 'free fall'],
    rebusLayout: { type: 'vertical', word: 'WATER' }
  }
];

// ============================================================
// 2. EXPANDED VERIFIED GK BANK (40+ Verified Questions + Kids Variants)
// Categories: Regional India, World Geography, History, Civics & Politics, Science & Space, Pop Culture & Sports
// ============================================================
export const GK_CATEGORIES = [
  'All Topics',
  'Regional India',
  'World Geography',
  'History',
  'Civics & Politics',
  'Science & Space',
  'Pop Culture & Sports'
];

export const VERIFIED_GK_BANK = [
  // ---- REGIONAL INDIA ----
  {
    id: 'gk-in-1',
    category: 'Regional India',
    difficulty: 'adults',
    question: 'Which ancient Indian empire built the Brihadeeswarar Temple at Thanjavur?',
    options: ['Maurya Empire', 'Chola Dynasty', 'Gupta Empire', 'Vijayanagara Empire'],
    correctIndex: 1,
    didYouKnow: 'Completed in 1010 CE under Raja Raja Chola I, its 66-meter granite tower is a UNESCO World Heritage marvel.',
    kidsVariant: {
      question: 'Which famous Indian festival is known as the "Festival of Lights"?',
      options: ['Holi', 'Diwali', 'Pongal', 'Baisakhi'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-2',
    category: 'Regional India',
    difficulty: 'teens',
    question: 'Which Indian state has the longest coastline?',
    options: ['Maharashtra', 'Tamil Nadu', 'Gujarat', 'Andhra Pradesh'],
    correctIndex: 2,
    didYouKnow: 'Gujarat’s coastline stretches roughly 1,600 km along the Arabian Sea.',
    kidsVariant: {
      question: 'Which majestic big cat is the national animal of India?',
      options: ['Lion', 'Bengal Tiger', 'Leopard', 'Cheetah'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-3',
    category: 'Regional India',
    difficulty: 'teens',
    question: 'Which river is known as the "Dakshina Ganga" (Ganges of the South)?',
    options: ['Krishna', 'Kaveri', 'Godavari', 'Narmada'],
    correctIndex: 2,
    didYouKnow: 'Originating at Trimbakeshwar in Maharashtra, the Godavari is India’s second-longest river at ~1,465 km.',
    kidsVariant: {
      question: 'Which colorful bird is the national bird of India?',
      options: ['Eagle', 'Peacock', 'Parrot', 'Flamingo'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-4',
    category: 'Regional India',
    difficulty: 'adults',
    question: 'In which state are the ancient rock-cut Ajanta and Ellora Caves located?',
    options: ['Madhya Pradesh', 'Maharashtra', 'Karnataka', 'Rajasthan'],
    correctIndex: 1,
    didYouKnow: 'The Kailasa temple at Ellora was carved top-down from a single massive basalt rock!',
    kidsVariant: {
      question: 'In which Indian city is the famous white marble Taj Mahal located?',
      options: ['Mumbai', 'Agra', 'Jaipur', 'Chennai'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-5',
    category: 'Regional India',
    difficulty: 'teens',
    question: 'Which city is famous as the "Pink City" of India?',
    options: ['Udaipur', 'Jaipur', 'Jodhpur', 'Bikaner'],
    correctIndex: 1,
    didYouKnow: 'Jaipur was painted terracotta pink in 1876 to welcome the Prince of Wales as a symbol of hospitality.',
    kidsVariant: {
      question: 'Which sweet yellow fruit is known as the "King of Fruits" in India?',
      options: ['Banana', 'Mango', 'Apple', 'Orange'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-6',
    category: 'Regional India',
    difficulty: 'adults',
    question: 'Where is the headquarters of ISRO (Indian Space Research Organisation) located?',
    options: ['Hyderabad', 'Sriharikota', 'Bengaluru', 'Thiruvananthapuram'],
    correctIndex: 2,
    didYouKnow: 'ISRO is headquartered in Bengaluru while most orbital launches blast off from Satish Dhawan Space Centre in Sriharikota.',
    kidsVariant: {
      question: 'What is the capital city of India?',
      options: ['Mumbai', 'New Delhi', 'Kolkata', 'Bengaluru'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-in-7',
    category: 'Regional India',
    difficulty: 'adults',
    question: 'Which classical dance form originated in Kerala and is famous for elaborate makeup and expressions?',
    options: ['Bharatanatyam', 'Kathakali', 'Odissi', 'Kuchipudi'],
    correctIndex: 1,
    didYouKnow: 'Kathakali combines dance, drama, music, and intricate natural-pigment facial art to tell stories from Indian epics.',
    kidsVariant: {
      question: 'How many colors (excluding the blue wheel) are on the Indian national flag?',
      options: ['2', '3', '4', '5'],
      correctIndex: 1
    }
  },

  // ---- WORLD GEOGRAPHY ----
  {
    id: 'gk-geo-1',
    category: 'World Geography',
    difficulty: 'teens',
    question: 'Which river flows through or borders the most countries in the world?',
    options: ['Nile', 'Amazon', 'Danube', 'Mekong'],
    correctIndex: 2,
    didYouKnow: 'The Danube passes through or borders 10 European countries—more than any other river on Earth.',
    kidsVariant: {
      question: 'Which is the largest ocean on planet Earth?',
      options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-geo-2',
    category: 'World Geography',
    difficulty: 'adults',
    question: 'Which mountain range forms the traditional boundary between Europe and Asia?',
    options: ['Alps', 'Ural Mountains', 'Andes', 'Carpathians'],
    correctIndex: 1,
    didYouKnow: 'The Ural Mountains run roughly 2,500 km north-to-south from the Arctic tundra to Kazakhstan.',
    kidsVariant: {
      question: 'Mount Everest is part of which giant mountain range?',
      options: ['Rockies', 'Himalayas', 'Alps', 'Andes'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-geo-3',
    category: 'World Geography',
    difficulty: 'teens',
    question: 'Which desert is the largest hot desert in the world?',
    options: ['Gobi', 'Kalahari', 'Sahara', 'Arabian'],
    correctIndex: 2,
    didYouKnow: 'The Sahara covers ~9.2 million sq km across 11 North African nations—nearly the size of the entire United States!',
    kidsVariant: {
      question: 'Which continent is home to kangaroos and koalas?',
      options: ['Africa', 'Australia', 'Europe', 'South America'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-geo-4',
    category: 'World Geography',
    difficulty: 'adults',
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'],
    correctIndex: 2,
    didYouKnow: 'Canberra was purpose-built in 1913 as a compromise between rivals Sydney and Melbourne.',
    kidsVariant: {
      question: 'How many continents are there on Earth?',
      options: ['5', '6', '7', '8'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-geo-5',
    category: 'World Geography',
    difficulty: 'teens',
    question: 'Which U.S. state has the most active volcanoes and the longest coastline?',
    options: ['Hawaii', 'California', 'Alaska', 'Washington'],
    correctIndex: 2,
    didYouKnow: 'Alaska’s jagged coastline is longer than the coastlines of all other 49 U.S. states combined!',
    kidsVariant: {
      question: 'Which country is famous for the Eiffel Tower?',
      options: ['Italy', 'France', 'Spain', 'Germany'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-geo-6',
    category: 'World Geography',
    difficulty: 'adults',
    question: 'Which country spans the most time zones when including its overseas territories?',
    options: ['Russia', 'United States', 'France', 'China'],
    correctIndex: 2,
    didYouKnow: 'Including overseas territories across the Pacific, Atlantic, and Indian Oceans, France spans 12 time zones!',
    kidsVariant: {
      question: 'Which famous pyramids stand near Cairo in Africa?',
      options: ['Mayan Pyramids', 'Pyramids of Giza (Egypt)', 'Stonehenge', 'Colosseum'],
      correctIndex: 1
    }
  },

  // ---- HISTORY ----
  {
    id: 'gk-his-1',
    category: 'History',
    difficulty: 'teens',
    question: 'In which year did India’s Chandrayaan-3 achieve the first soft landing near the Moon’s south pole?',
    options: ['2019', '2021', '2023', '2025'],
    correctIndex: 2,
    didYouKnow: 'On August 23, 2023, Vikram lander touched down at Shiv Shakti Point near the lunar south pole.',
    kidsVariant: {
      question: 'Who was the first person to walk on the Moon?',
      options: ['Buzz Aldrin', 'Neil Armstrong', 'Yuri Gagarin', 'Kalpana Chawla'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-his-2',
    category: 'History',
    difficulty: 'adults',
    question: 'Which ancient university in Bihar was one of the world’s earliest residential universities?',
    options: ['Takshashila', 'Nalanda', 'Vikramashila', 'Valabhi'],
    correctIndex: 1,
    didYouKnow: 'Founded in the 5th century CE, Nalanda hosted ~10,000 students and scholars from across Asia.',
    kidsVariant: {
      question: 'Which ancient creatures roamed Earth millions of years before humans?',
      options: ['Dinosaurs', 'Robots', 'Penguins', 'Dolphins'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-his-3',
    category: 'History',
    difficulty: 'teens',
    question: 'Who invented the World Wide Web in 1989 while working at CERN?',
    options: ['Alan Turing', 'Tim Berners-Lee', 'Vint Cerf', 'Steve Jobs'],
    correctIndex: 1,
    didYouKnow: 'Tim Berners-Lee gave the Web protocol away royalty-free to the world in 1993!',
    kidsVariant: {
      question: 'Who invented the first successful powered airplane in 1903?',
      options: ['The Wright Brothers', 'Thomas Edison', 'Isaac Newton', 'Albert Einstein'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-his-4',
    category: 'History',
    difficulty: 'adults',
    question: 'In what year did the Berlin Wall fall, paving the way for German reunification?',
    options: ['1979', '1985', '1989', '1993'],
    correctIndex: 2,
    didYouKnow: 'On November 9, 1989, crowds celebrated atop the wall after 28 years of division.',
    kidsVariant: {
      question: 'Which ship famously sank in 1912 after hitting an iceberg?',
      options: ['Mayflower', 'Titanic', 'Santa Maria', 'Voyager'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-his-5',
    category: 'History',
    difficulty: 'adults',
    question: 'Which mathematician of ancient India formalized zero as a number and rules for computing with it in 628 CE?',
    options: ['Brahmagupta', 'Euclid', 'Pythagoras', 'Fibonacci'],
    correctIndex: 0,
    didYouKnow: 'Brahmagupta’s Brahmasphutasiddhanta gave the earliest explicit rules for arithmetic with zero and negative numbers.',
    kidsVariant: {
      question: 'Which country gifted the Statue of Liberty to the United States?',
      options: ['United Kingdom', 'France', 'Italy', 'Spain'],
      correctIndex: 1
    }
  },

  // ---- CIVICS & POLITICS (Objective, Non-Partisan) ----
  {
    id: 'gk-civ-1',
    category: 'Civics & Politics',
    difficulty: 'adults',
    question: 'Which country has the longest written national constitution in the world?',
    options: ['United States', 'India', 'Brazil', 'Switzerland'],
    correctIndex: 1,
    didYouKnow: 'Adopted on November 26, 1949, India’s Constitution originally contained 395 articles and 8 schedules.',
    kidsVariant: {
      question: 'What is the capital city of the United States?',
      options: ['New York', 'Washington, D.C.', 'Los Angeles', 'Chicago'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-civ-2',
    category: 'Civics & Politics',
    difficulty: 'teens',
    question: 'How many permanent member nations hold veto power on the UN Security Council?',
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
    id: 'gk-civ-3',
    category: 'Civics & Politics',
    difficulty: 'adults',
    question: 'What are the two houses of the Parliament of India called?',
    options: [
      'Senate & House',
      'Lok Sabha & Rajya Sabha',
      'Commons & Lords',
      'Assembly & Council'
    ],
    correctIndex: 1,
    didYouKnow: 'Lok Sabha is the directly elected House of the People, while Rajya Sabha is the Council of States.',
    kidsVariant: {
      question: 'What are the three branches of the U.S. government?',
      options: [
        'Army, Navy, Air Force',
        'Executive, Legislative, Judicial',
        'North, South, West',
        'Mayor, Governor, Sheriff'
      ],
      correctIndex: 1
    }
  },
  {
    id: 'gk-civ-4',
    category: 'Civics & Politics',
    difficulty: 'teens',
    question: 'Which city hosts the headquarters of the International Court of Justice (ICJ)?',
    options: ['Geneva', 'New York', 'The Hague', 'Brussels'],
    correctIndex: 2,
    didYouKnow: 'The ICJ sits at the Peace Palace in The Hague, Netherlands—the only main UN organ located outside New York.',
    kidsVariant: {
      question: 'Which international organization’s flag shows a world map framed by olive branches?',
      options: ['FIFA', 'United Nations', 'NASA', 'Olympics'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-civ-5',
    category: 'Civics & Politics',
    difficulty: 'adults',
    question: 'In 1893, which country became the first self-governing nation to grant women the right to vote?',
    options: ['United Kingdom', 'New Zealand', 'United States', 'Sweden'],
    correctIndex: 1,
    didYouKnow: 'Led by suffragist Kate Sheppard, New Zealand’s Electoral Act of 1893 paved the way globally.',
    kidsVariant: {
      question: 'How many years is one full term for a U.S. President?',
      options: ['2 years', '4 years', '6 years', '8 years'],
      correctIndex: 1
    }
  },

  // ---- SCIENCE & SPACE ----
  {
    id: 'gk-sci-1',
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
  },
  {
    id: 'gk-sci-2',
    category: 'Science & Space',
    difficulty: 'teens',
    question: 'Approximately how long does sunlight take to travel from the Sun to Earth?',
    options: ['8 seconds', '8 minutes 20 seconds', '1 hour', '24 hours'],
    correctIndex: 1,
    didYouKnow: 'Light travels ~300,000 km per second across 150 million km to reach your eyes!',
    kidsVariant: {
      question: 'What gas do plants absorb from the air to make food?',
      options: ['Oxygen', 'Carbon Dioxide', 'Helium', 'Neon'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-sci-3',
    category: 'Science & Space',
    difficulty: 'adults',
    question: 'Which chemical element has the symbol "Au" on the periodic table?',
    options: ['Silver', 'Gold', 'Aluminum', 'Argon'],
    correctIndex: 1,
    didYouKnow: 'Au comes from the Latin word "aurum," meaning shining dawn.',
    kidsVariant: {
      question: 'Water freezes into ice at what temperature in Celsius?',
      options: ['0°C', '32°C', '50°C', '100°C'],
      correctIndex: 0
    }
  },
  {
    id: 'gk-sci-4',
    category: 'Science & Space',
    difficulty: 'teens',
    question: 'How many hearts does an octopus have?',
    options: ['1', '2', '3', '5'],
    correctIndex: 2,
    didYouKnow: 'An octopus has 3 hearts, 9 brains (one central + one in each arm), and blue copper-based blood!',
    kidsVariant: {
      question: 'How many legs does a spider have?',
      options: ['6', '8', '10', '12'],
      correctIndex: 1
    }
  },

  // ---- POP CULTURE & SPORTS (Teens + Families!) ----
  {
    id: 'gk-pop-1',
    category: 'Pop Culture & Sports',
    difficulty: 'teens',
    question: 'Which cricketer holds the record for the most international centuries (100) in history?',
    options: ['Virat Kohli', 'Sachin Tendulkar', 'Ricky Ponting', 'Brian Lara'],
    correctIndex: 1,
    didYouKnow: 'Sachin Tendulkar scored 51 Test centuries and 49 ODI centuries across his 24-year career.',
    kidsVariant: {
      question: 'How many players are on the field for one cricket team at a time?',
      options: ['7', '9', '11', '15'],
      correctIndex: 2
    }
  },
  {
    id: 'gk-pop-2',
    category: 'Pop Culture & Sports',
    difficulty: 'teens',
    question: 'Which best-selling video game of all time lets players mine blocks and build entire worlds?',
    options: ['Fortnite', 'Minecraft', 'Tetris', 'Roblox'],
    correctIndex: 1,
    didYouKnow: 'Minecraft has sold over 300 million copies worldwide since launching in 2011!',
    kidsVariant: {
      question: 'In Mario games, what color hat does Luigi wear?',
      options: ['Red', 'Green', 'Blue', 'Yellow'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-pop-3',
    category: 'Pop Culture & Sports',
    difficulty: 'teens',
    question: 'How many rings appear on the Olympic flag?',
    options: ['4', '5', '6', '7'],
    correctIndex: 1,
    didYouKnow: 'The 5 interlocking rings represent the union of the five inhabited continents of the world.',
    kidsVariant: {
      question: 'In soccer (football), which player is allowed to use their hands inside the penalty box?',
      options: ['Striker', 'Goalkeeper', 'Captain', 'Referee'],
      correctIndex: 1
    }
  },
  {
    id: 'gk-pop-4',
    category: 'Pop Culture & Sports',
    difficulty: 'teens',
    question: 'Which Indian song won the Academy Award (Oscar) for Best Original Song in 2023?',
    options: ['Jai Ho', 'Naatu Naatu', 'Kesariya', 'Chaiyya Chaiyya'],
    correctIndex: 1,
    didYouKnow: 'Composed by M. M. Keeravani with lyrics by Chandrabose, "Naatu Naatu" from RRR brought the house down at the Oscars!',
    kidsVariant: {
      question: 'Which musical instrument has 88 black and white keys?',
      options: ['Guitar', 'Piano', 'Drums', 'Flute'],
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

export function generateDeterministicMathQuestion(seedIndex) {
  const s = Math.max(1, Number(seedIndex) || 1);
  const variant = s % 6;

  if (variant === 0) {
    const a = 12 + ((s * 7) % 16);
    const b = 6 + ((s * 5) % 9);
    const ans = a * b;
    const opts = shuffleFixed([ans, ans + b, ans - a, ans + 10], s);
    const ka = 4 + (s % 6);
    const kb = 3 + ((s * 3) % 6);
    const kans = ka * kb;
    const kopts = shuffleFixed([kans, kans + 2, kans + 4, Math.max(2, kans - 3)], s + 1);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'adults',
      question: `Speed Multiplication: What is ${a} × ${b}?`,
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
    const x = 5 + ((s * 3) % 14);
    const m = 3 + (s % 5);
    const c = 7 + ((s * 2) % 11);
    const rhs = m * x + c;
    const opts = shuffleFixed([x, x + 2, x - 1, x + 4], s);
    const ka = 14 + (s % 16);
    const kb = 7 + (s % 9);
    const kans = ka + kb;
    const kopts = shuffleFixed([kans, kans + 3, kans - 2, kans + 5], s);
    return {
      id: `math-${s}`,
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
  if (variant === 2) {
    const base = [120, 160, 200, 240, 320, 400][s % 6];
    const pct = [15, 25, 35, 45][s % 4];
    const ans = (base * pct) / 100;
    const opts = shuffleFixed([ans, ans + 10, ans - 8, ans + 20], s);
    const ka = 20 + (s % 10) * 2;
    const kans = ka / 2;
    const kopts = shuffleFixed([kans, kans + 2, kans - 2, kans + 4], s);
    return {
      id: `math-${s}`,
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
  if (variant === 3) {
    // Pattern / Number Sequence Cracker
    const start = 3 + (s % 7);
    const step = 4 + (s % 6);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const ans = start + step * 4;
    const opts = shuffleFixed([ans, ans + step, ans - 2, ans + 3], s);
    const ks = 2 + (s % 5);
    const kstep = 2 + (s % 3);
    const kseq = [ks, ks + kstep, ks + kstep * 2];
    const kans = ks + kstep * 3;
    const kopts = shuffleFixed([kans, kans + 1, kans + 2, Math.max(1, kans - 1)], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Sequence Cracker: ${seq.join(', ')}, ?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      didYouKnow: `Each term increases by +${step}, so ${seq[3]} + ${step} = ${ans}!`,
      kidsVariant: {
        question: `What comes next? ${kseq.join(', ')}, ?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  if (variant === 4) {
    // Squares & Roots
    const n = 9 + (s % 11);
    const ans = n * n;
    const opts = shuffleFixed([ans, ans + n, ans - n, ans + 12], s);
    const kn = 3 + (s % 6);
    const kans = kn * kn;
    const kopts = shuffleFixed([kans, kans + 3, kans - 2, kans + 5], s);
    return {
      id: `math-${s}`,
      category: 'Math Sprint',
      difficulty: 'teens',
      question: `Power Square: What is ${n}² (${n} × ${n})?`,
      options: opts.map(String),
      correctIndex: opts.indexOf(ans),
      didYouKnow: `Knowing squares up to 20² = 400 makes mental estimation super fast!`,
      kidsVariant: {
        question: `Kids Math Star: What is ${kn} × ${kn}?`,
        options: kopts.map(String),
        correctIndex: kopts.indexOf(kans)
      }
    };
  }
  // Variant 5: Time / Clock / Word Problem
  const mins = 45 + (s % 4) * 15;
  const hrs = 2 + (s % 3);
  const ans = hrs * 60 + mins;
  const opts = shuffleFixed([ans, ans + 30, ans - 15, ans + 60], s);
  const kmins = 10 + (s % 5) * 5;
  const kans = 60 + kmins;
  const kopts = shuffleFixed([kans, kans + 10, kans - 10, kans + 20], s);
  return {
    id: `math-${s}`,
    category: 'Math Sprint',
    difficulty: 'adults',
    question: `Time Blitz: How many minutes are in ${hrs} hours and ${mins} minutes?`,
    options: opts.map(String),
    correctIndex: opts.indexOf(ans),
    didYouKnow: `${hrs} × 60 = ${hrs * 60}, plus ${mins} = ${ans} minutes!`,
    kidsVariant: {
      question: `How many minutes are in 1 hour and ${kmins} minutes?`,
      options: kopts.map(String),
      correctIndex: kopts.indexOf(kans)
    }
  };
}

// ============================================================
// 4. EXPANDED WORD RUSH RACKS + INFINITE RANDOM RACK GENERATOR
// ============================================================
export const WORD_RUSH_ROUNDS = [
  { letters: ['P', 'A', 'R', 'T', 'Y', 'S', 'M', 'O', 'E'], themeHint: 'Celebration & Snacks (PARTY, SAMOSA, ROAST, TEAM, STAR...)' },
  { letters: ['L', 'I', 'G', 'H', 'T', 'S', 'D', 'A', 'N'], themeHint: 'Festival of Lights (LIGHTS, NIGHT, STAND, LAND, HAND...)' },
  { letters: ['W', 'I', 'N', 'T', 'E', 'R', 'S', 'O', 'A'], themeHint: 'Winter & Holiday Cheer (WINTER, SNOW, STAR, TONE, RAIN...)' },
  { letters: ['F', 'A', 'M', 'I', 'L', 'Y', 'S', 'O', 'N'], themeHint: 'Family Gathering (FAMILY, SMILE, LION, NAIL, FILM...)' },
  { letters: ['S', 'P', 'A', 'C', 'E', 'R', 'O', 'T', 'N'], themeHint: 'Space Explorers (SPACE, PLANET, CRATE, STORE, STAR...)' },
  { letters: ['M', 'U', 'S', 'I', 'C', 'D', 'A', 'N', 'E'], themeHint: 'Music & Dance Night (MUSIC, DANCE, MINE, SAND, IDEA...)' },
  { letters: ['B', 'R', 'A', 'I', 'N', 'G', 'A', 'M', 'E'], themeHint: 'Brainiac Arena (BRAIN, GAME, RING, RAIN, MAIN...)' },
  { letters: ['T', 'R', 'E', 'A', 'S', 'U', 'R', 'E', 'D'], themeHint: 'Treasure Quest (TREASURE, TRADE, REST, STAR, READ...)' }
];

export function generateDynamicWordRack(customTopic = '') {
  const vowels = ['A', 'E', 'I', 'O', 'U'];
  const commonCons = ['R', 'S', 'T', 'N', 'L', 'C', 'D', 'P', 'M', 'H', 'G', 'B'];
  const chosen = [];
  for (let i = 0; i < 3; i++) chosen.push(vowels[crypto.randomInt(0, vowels.length)]);
  for (let i = 0; i < 6; i++) chosen.push(commonCons[crypto.randomInt(0, commonCons.length)]);
  // Shuffle
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return {
    letters: chosen,
    themeHint: customTopic
      ? `Dynamic Rack inspired by "${customTopic}" — build any 3+ letter words!`
      : 'AI Dynamic Vowel-Balanced Rack — build as many 3+ letter words as you can!'
  };
}

// ============================================================
// 5. PROCEDURAL VAULT BREAKERS GENERATOR (Infinite Fresh Codes!)
// ============================================================
export function generateDynamicVaultMission(themeId = 'new_year', customPrompt = '') {
  const d0 = crypto.randomInt(1, 9);
  const d1 = crypto.randomInt(0, 9);
  const d2 = crypto.randomInt(1, 9);
  const d3 = crypto.randomInt(0, 9);
  const code = `${d0}${d1}${d2}${d3}`;

  const themeNames = {
    new_year: 'Midnight Countdown Vault',
    diwali: 'Golden Diya Treasure Chest',
    christmas: "Santa's Secret Sleigh Lock",
    halloween: 'Haunted Mansion Crypt',
    valentine: "Cupid's Golden Heart Vault",
    thanksgiving: 'Harvest Feast Pantry Vault'
  };

  const title = customPrompt
    ? `Custom Escape: ${customPrompt.slice(0, 48)}`
    : `${themeNames[themeId] || 'Mystery Family Vault'} #${crypto.randomInt(10, 99)}`;

  const clues = [
    {
      dialIndex: 0,
      label: 'Dial 1 Secret',
      clue: `Dial 1 equals ${d0 + 3} minus 3 (Hint: ${d0}).`
    },
    {
      dialIndex: 1,
      label: 'Dial 2 Secret',
      clue:
        d1 === 0
          ? 'Dial 2 is shaped like a sparkling zero (0)!'
          : `Dial 1 + Dial 2 together add up to ${d0 + d1}! Ask whoever has Dial 1!`
    },
    {
      dialIndex: 2,
      label: 'Dial 3 Secret',
      clue: `Dial 3 multiplied by 2 equals ${d2 * 2}!`
    },
    {
      dialIndex: 3,
      label: 'Dial 4 Secret',
      clue: `All 4 dials added together equal ${d0 + d1 + d2 + d3}! Combine Dials 1, 2 & 3 to unlock Dial 4!`
    }
  ];

  return {
    title,
    story:
      'Every phone holds a different private clue — talk across the room and spin the 4 dials together to crack this brand-new code!',
    code,
    clues
  };
}

// ============================================================
// 6. HYBRID AI / SMART COMPOSER (Live Gemini API OR Smart Built-In Engine)
// ============================================================
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getAvailableEmojiDeck(packId = 'all', shuffle = false) {
  const base =
    packId && packId !== 'all'
      ? EMOJI_WORD_BANK.filter((item) => item.pack === packId)
      : EMOJI_WORD_BANK;
  const result = base.length > 0 ? [...base] : [...EMOJI_WORD_BANK];
  return shuffle ? shuffleArray(result) : result;
}

export function getAvailableGkDeck(category = 'All Topics', shuffle = false) {
  const base =
    category && category !== 'All Topics'
      ? VERIFIED_GK_BANK.filter((q) => q.category === category)
      : VERIFIED_GK_BANK;
  const result = base.length > 0 ? [...base] : [...VERIFIED_GK_BANK];
  return shuffle ? shuffleArray(result) : result;
}

/**
 * Generates dynamic decks for Guess the Word & Emoji OR GK & Math OR Treasure Hunt.
 * Uses Live Gemini API (gemini-2.5-flash) if apiKey is provided (env GEMINI_API_KEY or optional session header),
 * and otherwise falls back cleanly to a smart theme/age/keyword-aware composer so it ALWAYS works seamlessly!
 */
export async function generateDynamicDeck({
  gameType,
  mode, // 'dynamic_ai' | 'custom_prompt'
  promptText = '',
  themeId = 'new_year',
  ageGroups = ['kids', 'teens', 'adults'],
  apiKey = ''
}) {
  const effectiveKey = (apiKey || process.env.GEMINI_API_KEY || '').trim();
  const cleanPrompt = String(promptText || '').trim().slice(0, 240);

  // Attempt Live Gemini API if a key is available
  if (effectiveKey) {
    try {
      const liveResult = await callGeminiStructured({
        apiKey: effectiveKey,
        gameType,
        promptText: cleanPrompt,
        themeId,
        ageGroups
      });
      if (liveResult) {
        return { source: 'gemini_live', ...liveResult };
      }
    } catch (err) {
      console.warn('Gemini live call fell back to smart composer:', err?.message || err);
    }
  }

  // Built-in Smart Dynamic Composer (Zero-config, instant, reliable!)
  const query = `${cleanPrompt} ${themeId} ${ageGroups.join(' ')}`.toLowerCase();

  if (gameType === 'emoji_word') {
    const scored = EMOJI_WORD_BANK.map((item) => {
      let weight = Math.random() * 2;
      const hay = `${item.pack} ${item.roundTitle} ${item.hint} ${item.answer}`.toLowerCase();
      if (query.includes('diwali') || query.includes('india') || query.includes('bollywood') || query.includes('desi')) {
        if (item.pack === 'diwali' || item.pack === 'movies') weight += 6;
      }
      if (query.includes('movie') || query.includes('cinema') || query.includes('teen')) {
        if (item.pack === 'movies') weight += 6;
      }
      if (query.includes('kid') || query.includes('animal') || query.includes('little')) {
        if (item.pack === 'kids') weight += 5;
      }
      if (query.includes('rebus') || query.includes('visual') || query.includes('brain') || query.includes('hard')) {
        if (item.pack === 'rebus') weight += 7;
      }
      if (query.includes('christmas') || query.includes('halloween') || query.includes('valentine') || query.includes('thanksgiving')) {
        if (item.pack === 'holidays') weight += 6;
      }
      if (cleanPrompt) {
        for (const word of cleanPrompt.toLowerCase().split(/\W+/).filter((w) => w.length >= 3)) {
          if (hay.includes(word)) weight += 8;
        }
      }
      return { item, weight };
    }).sort((a, b) => b.weight - a.weight);

    const items = scored.slice(0, 12).map((x, idx) => ({
      ...x.item,
      id: `dyn-ew-${Date.now()}-${idx}`,
      roundTitle:
        mode === 'custom_prompt' && cleanPrompt
          ? `Custom Mix ("${cleanPrompt.slice(0, 28)}") · ${x.item.kind.replace('_', ' ')}`
          : `Dynamic AI Mix · ${x.item.roundTitle}`
    }));

    return {
      source: 'smart_composer',
      label: cleanPrompt ? `Custom: ${cleanPrompt}` : `Dynamic ${themeId.replace('_', ' ')} Mix`,
      items
    };
  }

  if (gameType === 'gk_math') {
    const scored = VERIFIED_GK_BANK.map((q) => {
      let weight = Math.random() * 2;
      const hay = `${q.category} ${q.question} ${q.didYouKnow}`.toLowerCase();
      if (query.includes('india') || query.includes('diwali') || query.includes('regional')) {
        if (q.category === 'Regional India') weight += 6;
      }
      if (query.includes('geo') || query.includes('map') || query.includes('river') || query.includes('world')) {
        if (q.category === 'World Geography') weight += 6;
      }
      if (query.includes('hist') || query.includes('ancient') || query.includes('empire')) {
        if (q.category === 'History') weight += 6;
      }
      if (query.includes('politic') || query.includes('civic') || query.includes('constit') || query.includes('gov')) {
        if (q.category === 'Civics & Politics') weight += 6;
      }
      if (query.includes('sci') || query.includes('space') || query.includes('planet')) {
        if (q.category === 'Science & Space') weight += 6;
      }
      if (query.includes('sport') || query.includes('teen') || query.includes('movie') || query.includes('cricket') || query.includes('game')) {
        if (q.category === 'Pop Culture & Sports') weight += 6;
      }
      if (cleanPrompt) {
        for (const word of cleanPrompt.toLowerCase().split(/\W+/).filter((w) => w.length >= 3)) {
          if (hay.includes(word)) weight += 8;
        }
      }
      return { q, weight };
    }).sort((a, b) => b.weight - a.weight);

    const includeMath = query.includes('math') || !cleanPrompt;
    const baseSeed = crypto.randomInt(10, 900);
    const selected = [];
    for (let i = 0; i < 10; i++) {
      if (includeMath && (query.includes('math') ? i % 2 === 0 : i % 3 === 2)) {
        selected.push(generateDeterministicMathQuestion(baseSeed + i));
      } else if (scored[i]) {
        selected.push(scored[i].q);
      }
    }

    return {
      source: 'smart_composer',
      label: cleanPrompt ? `Custom GK: ${cleanPrompt}` : `Dynamic Multi-Age GK + Math Mix`,
      questions: selected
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

async function callGeminiStructured({ apiKey, gameType, promptText, themeId, ageGroups }) {
  const audienceDesc = `Theme: ${themeId}. Age groups in room: ${ageGroups.join(', ')}. ${
    promptText ? `Host custom prompt: "${promptText}".` : 'Generate a fresh, fun, family-safe party round!'
  }`;

  let systemInstruction = '';
  if (gameType === 'emoji_word') {
    systemInstruction =
      'Return valid JSON: {"items":[{"kind":"emoji_clue"|"scramble","roundTitle":"string","prompt":"string","hint":"string","kidsHint":"string","answer":"UPPERCASE","acceptedAnswers":["lowercase"]}]}. Generate 8 super fun, family-safe emoji clues and word scrambles matching the theme/prompt.';
  } else if (gameType === 'gk_math') {
    systemInstruction =
      'Return valid JSON: {"questions":[{"category":"Regional India"|"World Geography"|"History"|"Civics & Politics"|"Science & Space"|"Pop Culture & Sports","difficulty":"kids"|"teens"|"adults","question":"string","options":["a","b","c","d"],"correctIndex":0,"didYouKnow":"1-sentence verified fact","kidsVariant":{"question":"simpler kids question","options":["a","b","c","d"],"correctIndex":0}}]}. Generate 8 factually verified, politically neutral questions matching the prompt.';
  } else if (gameType === 'treasure') {
    systemInstruction =
      'Return valid JSON: {"title":"string","clues":[{"step":1,"hidingSpot":"safe indoor/outdoor spot","hint":"fun rhyming or emoji clue","kidsHint":"easier hint for kids","hintStyle":"Rhyme"|"Emoji","unlockCode":"3-digit string"}]}. Generate 5 clever real-world hiding spots and clues matching the prompt.';
  } else {
    return null;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${systemInstruction}\n\n${audienceDesc}` }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.85 }
    })
  });
  if (!resp.ok) return null;
  const json = await resp.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;
  const parsed = JSON.parse(rawText);

  if (gameType === 'emoji_word' && Array.isArray(parsed.items) && parsed.items.length > 0) {
    const items = parsed.items.slice(0, 12).map((it, idx) => ({
      id: `gem-ew-${Date.now()}-${idx}`,
      pack: 'custom',
      kind: it.kind === 'scramble' ? 'scramble' : 'emoji_clue',
      roundTitle: String(it.roundTitle || 'AI Generated Round').slice(0, 80),
      prompt: String(it.prompt || '✨ + 🎉').slice(0, 80),
      hint: String(it.hint || '').slice(0, 120),
      kidsHint: String(it.kidsHint || '').slice(0, 120),
      answer: String(it.answer || 'PARTY').toUpperCase().slice(0, 60),
      acceptedAnswers: Array.isArray(it.acceptedAnswers)
        ? it.acceptedAnswers.map((a) => String(a).toLowerCase().slice(0, 60))
        : [String(it.answer || 'party').toLowerCase()]
    }));
    return { label: promptText || `Gemini Live (${themeId})`, items };
  }

  if (gameType === 'gk_math' && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
    const questions = parsed.questions.slice(0, 12).map((q, idx) => ({
      id: `gem-gk-${Date.now()}-${idx}`,
      category: String(q.category || 'Science & Space').slice(0, 40),
      difficulty: ['kids', 'teens', 'adults'].includes(q.difficulty) ? q.difficulty : 'teens',
      question: String(q.question || '').slice(0, 220),
      options: Array.isArray(q.options) ? q.options.slice(0, 4).map((o) => String(o).slice(0, 100)) : ['A', 'B', 'C', 'D'],
      correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
      didYouKnow: String(q.didYouKnow || '').slice(0, 240),
      kidsVariant:
        q.kidsVariant && Array.isArray(q.kidsVariant.options)
          ? {
              question: String(q.kidsVariant.question || '').slice(0, 200),
              options: q.kidsVariant.options.slice(0, 4).map((o) => String(o).slice(0, 100)),
              correctIndex: Math.max(0, Math.min(3, Number(q.kidsVariant.correctIndex) || 0))
            }
          : undefined
    }));
    return { label: promptText || `Gemini Live GK (${themeId})`, questions };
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
    return { title: String(parsed.title || 'AI Custom Treasure Hunt').slice(0, 100), clues };
  }

  return null;
}
