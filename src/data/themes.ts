import type { AgeGroup, BuzzerSoundId, LocationId, ThemeId } from '../types';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  bgImage: string;
  scrimGradient: string;
  cardBg: string;
  accent: string;
  accentDark: string;
  accentSecondary: string;
  badgeBg: string;
  badgeText: string;
  particles: string[];
  confettiColors: string[];
  bingoGreeting: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  studio: {
    id: 'studio',
    name: 'Prism White Studio',
    shortName: 'Prism White',
    emoji: '✨',
    tagline: 'Minimalist White Refractive Prism & Crisp Gallery Stage',
    bgImage: '/backgrounds/prism-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.24) 0%, rgba(248, 250, 252, 0.42) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.92)',
    accent: '#2563eb',
    accentDark: '#1d4ed8',
    accentSecondary: '#0891b2',
    badgeBg: '#eff6ff',
    badgeText: '#1e40af',
    particles: ['✦', '◇', '○', '✧'],
    confettiColors: ['#2563eb', '#06b6d4', '#f59e0b', '#10b981', '#ec4899'],
    bingoGreeting: 'Eyes on your cards — calling the next lucky number!'
  },
  alabaster: {
    id: 'alabaster',
    name: 'Alabaster Silk White',
    shortName: 'Alabaster Silk',
    emoji: '🤍',
    tagline: 'Sculptural Pure White Silk & Soft Daylight Elevation',
    bgImage: '/backgrounds/alabaster-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(248, 250, 252, 0.45) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    accent: '#0f766e',
    accentDark: '#115e59',
    accentSecondary: '#d97706',
    badgeBg: '#f0fdfa',
    badgeText: '#115e59',
    particles: ['✦', '◇', '○', '✧'],
    confettiColors: ['#0f766e', '#d97706', '#2563eb', '#e11d48'],
    bingoGreeting: 'Clean, bright, and ready to roll — dab those numbers!'
  },
  new_year: {
    id: 'new_year',
    name: 'Champagne Celebration',
    shortName: 'Celebration',
    emoji: '🎉',
    tagline: 'Luminous Prism White with Champagne Gold Accents',
    bgImage: '/backgrounds/prism-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 253, 245, 0.34) 0%, rgba(254, 249, 231, 0.48) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.93)',
    accent: '#b45309',
    accentDark: '#92400e',
    accentSecondary: '#e11d48',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    particles: ['✨', '🎉', '🥂', '✦'],
    confettiColors: ['#d97706', '#e11d48', '#2563eb', '#10b981'],
    bingoGreeting: 'Let the celebration begin — dab those lucky numbers!'
  },
  christmas: {
    id: 'christmas',
    name: 'Winter Frost White',
    shortName: 'Holidays',
    emoji: '🎄',
    tagline: 'Pure Winter White, Pine Emerald & Festive Crimson',
    bgImage: '/backgrounds/prism-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(240, 253, 250, 0.32) 0%, rgba(248, 250, 252, 0.48) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.93)',
    accent: '#15803d',
    accentDark: '#166534',
    accentSecondary: '#dc2626',
    badgeBg: '#dcfce7',
    badgeText: '#14532d',
    particles: ['❄️', '🎄', '✨', '🔔'],
    confettiColors: ['#dc2626', '#16a34a', '#d97706', '#2563eb'],
    bingoGreeting: 'Holiday Bingo time — check your cards and call it out!'
  },
  thanksgiving: {
    id: 'thanksgiving',
    name: 'Warm Harvest Ivory',
    shortName: 'Harvest',
    emoji: '🍂',
    tagline: 'Alabaster Ivory with Autumn Amber & Terracotta',
    bgImage: '/backgrounds/alabaster-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 250, 245, 0.34) 0%, rgba(255, 247, 237, 0.48) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    accent: '#c2410c',
    accentDark: '#9a3412',
    accentSecondary: '#b45309',
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    particles: ['🍂', '🍁', '✨', '🌻'],
    confettiColors: ['#ea580c', '#d97706', '#dc2626', '#65a30d'],
    bingoGreeting: 'Grateful for family, friends, and fast buzzers!'
  },
  valentine: {
    id: 'valentine',
    name: 'Rose Pearl White',
    shortName: "Valentine's",
    emoji: '💖',
    tagline: 'Luminous Prism Pearl with Crimson Rose Accents',
    bgImage: '/backgrounds/prism-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 245, 247, 0.36) 0%, rgba(255, 250, 251, 0.5) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    accent: '#be123c',
    accentDark: '#9f1239',
    accentSecondary: '#d97706',
    badgeBg: '#ffe4e6',
    badgeText: '#9f1239',
    particles: ['💖', '✨', '🌹', '◇'],
    confettiColors: ['#e11d48', '#fb7185', '#d97706', '#2563eb'],
    bingoGreeting: 'Sweetheart Bingo is live — watch those lucky numbers!'
  },
  halloween: {
    id: 'halloween',
    name: 'October Crisp White',
    shortName: 'Halloween',
    emoji: '🎃',
    tagline: 'Minimalist Daylight White with Spiced Tangerine & Moss',
    bgImage: '/backgrounds/alabaster-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 251, 247, 0.34) 0%, rgba(255, 247, 237, 0.48) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    accent: '#c2410c',
    accentDark: '#9a3412',
    accentSecondary: '#4d7c0f',
    badgeBg: '#ffedd5',
    badgeText: '#9a3412',
    particles: ['🎃', '✨', '🍂', '🍬'],
    confettiColors: ['#ea580c', '#65a30d', '#d97706', '#2563eb'],
    bingoGreeting: 'All treats, zero tricks — buzz in fast!'
  },
  diwali: {
    id: 'diwali',
    name: 'Festival of Lights White',
    shortName: 'Lights Fest',
    emoji: '🪔',
    tagline: 'Pure Prism White with Marigold Gold & Ruby Highlights',
    bgImage: '/backgrounds/prism-white.jpg',
    scrimGradient:
      'linear-gradient(180deg, rgba(255, 253, 245, 0.34) 0%, rgba(254, 249, 231, 0.48) 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    accent: '#b45309',
    accentDark: '#92400e',
    accentSecondary: '#be123c',
    badgeBg: '#fef3c7',
    badgeText: '#92400e',
    particles: ['🪔', '✨', '🌼', '✦'],
    confettiColors: ['#d97706', '#e11d48', '#eab308', '#10b981'],
    bingoGreeting: 'Festival Housie & Bingo — eyes down for lucky numbers!'
  }
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

export interface LocationConfig {
  id: LocationId;
  name: string;
  shortName: string;
  flag: string;
  bingoTitle: string;
  teamNames: string[];
}

export const LOCATIONS: Record<LocationId, LocationConfig> = {
  us: {
    id: 'us',
    name: 'United States',
    shortName: 'USA',
    flag: '🇺🇸',
    bingoTitle: '90-Ball Bingo & Housie',
    teamNames: [
      'Golden Eagles',
      'Cosmic Rockets',
      'Buzzer Bandits',
      'Thunder Bears',
      'Quiz Wizards',
      'Couch Champions',
      'Starlight Squad',
      'Turbo Falcons'
    ]
  },
  global: {
    id: 'global',
    name: 'Global / International',
    shortName: 'Global',
    flag: '🌍',
    bingoTitle: '90-Ball Bingo & Housie',
    teamNames: [
      'World Explorers',
      'Quiz Wizards',
      'Buzzer Legends',
      'Ocean Voyagers',
      'Golden Phoenix',
      'Couch Champions',
      'Nova Strikers',
      'Puzzle Masters'
    ]
  },
  uk_eu: {
    id: 'uk_eu',
    name: 'UK & Europe',
    shortName: 'UK & Europe',
    flag: '🇬🇧',
    bingoTitle: '90-Ball Housie Bingo',
    teamNames: [
      'Royal Lions',
      'Quiz Masters',
      'Thames Titans',
      'Alpine Eagles',
      'Buzzer Brigade',
      'Sunday Legends',
      'Crown Champs',
      'Northern Stars'
    ]
  },
  ca: {
    id: 'ca',
    name: 'Canada',
    shortName: 'Canada',
    flag: '🇨🇦',
    bingoTitle: '90-Ball Family Bingo',
    teamNames: [
      'Maple Legends',
      'Northern Lights',
      'Aurora Bears',
      'Buzzer Blizzard',
      'Rockies Crew',
      'Ice Breakers',
      'Quiz Moose',
      'Pacific Falcons'
    ]
  },
  au: {
    id: 'au',
    name: 'Australia & APAC',
    shortName: 'Australia',
    flag: '🇦🇺',
    bingoTitle: '90-Ball Housie Bingo',
    teamNames: [
      'Southern Stars',
      'Coral Flyers',
      'Outback Legends',
      'Boomerang Buzzers',
      'Harbour Champs',
      'Golden Roos',
      'Pacific Titans',
      'Sunlit Squad'
    ]
  },
  in: {
    id: 'in',
    name: 'India & South Asia',
    shortName: 'India',
    flag: '🇮🇳',
    bingoTitle: 'Tambola / Housie (90-Ball)',
    teamNames: [
      'Royal Tigers',
      'Monsoon Mavericks',
      'Diya Dynamos',
      'Buzzer Badshahs',
      'Chai Champions',
      'Samosa Squad',
      'Rangoli Rockets',
      'Deccan Chargers'
    ]
  }
};

export const LOCATION_LIST: LocationConfig[] = Object.values(LOCATIONS);

export const AGE_GROUPS: { id: AgeGroup; label: string; range: string; emoji: string }[] = [
  { id: 'little', label: 'Little Ones', range: '< 6', emoji: '🧸' },
  { id: 'kids', label: 'Kids', range: '6–11', emoji: '🚀' },
  { id: 'teens', label: 'Teens', range: '12–17', emoji: '⚡' },
  { id: 'adults', label: 'Adults', range: '18–59', emoji: '🎯' },
  { id: 'seniors', label: 'Legends', range: '60+', emoji: '👑' }
];

export const AVATARS = ['🦁', '🐼', '🦊', '🚀', '🦄', '🐯', '🦉', '🐙', '🎸', '👑', '🌟', '🦅'];

export const PLAYER_COLORS = [
  '#2563eb',
  '#e11d48',
  '#15803d',
  '#d97706',
  '#0d9488',
  '#dc2626',
  '#4f46e5',
  '#65a30d'
];

export const BUZZER_SOUNDS: { id: BuzzerSoundId; label: string; emoji: string }[] = [
  { id: 'ding', label: 'Studio Chime', emoji: '🔔' },
  { id: 'airhorn', label: 'Arena Airhorn', emoji: '📯' },
  { id: 'laser', label: 'Arcade Laser', emoji: '⚡' },
  { id: 'bell', label: 'Golden Bell', emoji: '🛎️' },
  { id: 'fanfare', label: 'Victory Horn', emoji: '🎺' }
];

export const TAMBOLA_RHYMES: Record<number, string> = {
  1: 'Number 1 — Top of the board!',
  2: 'One little duck, number 2',
  5: 'High five, number 5',
  7: 'Lucky seven, number 7',
  10: 'Perfect ten, number 10',
  11: 'Legs eleven, number 11',
  12: 'One dozen, number 12',
  21: 'Key of the door, 21',
  22: 'Two little ducks, 22',
  33: 'All the threes, 33',
  44: 'All the fours, 44',
  50: 'Half a century, 50',
  55: 'All the fives, 55',
  66: 'Clickety click, 66',
  77: 'Lucky sevens, 77',
  88: 'Two fat ladies, 88',
  90: 'Top of the house, 90!'
};
