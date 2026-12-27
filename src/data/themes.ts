import type { AgeGroup, BuzzerSoundId, ThemeId } from '../types';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  bgGradient: string;
  cardBg: string;
  accent: string;
  accentSecondary: string;
  badgeBg: string;
  particles: string[];
  confettiColors: string[];
  tambolaGreeting: string;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  new_year: {
    id: 'new_year',
    name: "New Year's Eve",
    shortName: 'NYE',
    emoji: '🎆',
    tagline: 'Midnight Gold & Countdown Fireworks',
    bgGradient: 'radial-gradient(circle at 20% 20%, #1e1b4b 0%, #090d1f 55%, #020617 100%)',
    cardBg: 'rgba(15, 23, 42, 0.82)',
    accent: '#fbbf24',
    accentSecondary: '#ec4899',
    badgeBg: 'rgba(251, 191, 36, 0.16)',
    particles: ['🎆', '✨', '🥂', '🎉', '🕛'],
    confettiColors: ['#fbbf24', '#f472b6', '#38bdf8', '#ffffff'],
    tambolaGreeting: 'Countdown to midnight — eyes down for lucky numbers!'
  },
  diwali: {
    id: 'diwali',
    name: 'Diwali & Indian Festivals',
    shortName: 'Diwali',
    emoji: '🪔',
    tagline: 'Royal Marigold, Diya Glow & Rangoli',
    bgGradient: 'radial-gradient(circle at 25% 15%, #7c2d12 0%, #3b0764 55%, #1a0626 100%)',
    cardBg: 'rgba(42, 12, 46, 0.84)',
    accent: '#f59e0b',
    accentSecondary: '#f43f5e',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
    particles: ['🪔', '✨', '🌺', '🎇', '🍬'],
    confettiColors: ['#f59e0b', '#fb7185', '#facc15', '#c084fc'],
    tambolaGreeting: 'Shubh Deepavali! Let the Housie & Trivia celebration begin!'
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas & Winter',
    shortName: 'Christmas',
    emoji: '🎄',
    tagline: 'Cozy Fireplace, Snowfall & Sleigh Bells',
    bgGradient: 'radial-gradient(circle at 20% 15%, #14532d 0%, #064e3b 45%, #1f1024 100%)',
    cardBg: 'rgba(12, 44, 34, 0.84)',
    accent: '#ef4444',
    accentSecondary: '#fde047',
    badgeBg: 'rgba(239, 68, 68, 0.18)',
    particles: ['🎄', '❄️', '🎁', '⛄', '🔔'],
    confettiColors: ['#ef4444', '#22c55e', '#fde047', '#ffffff'],
    tambolaGreeting: 'Ho Ho Ho! Check your stockings and dab those numbers!'
  },
  halloween: {
    id: 'halloween',
    name: 'Halloween Spookfest',
    shortName: 'Halloween',
    emoji: '🎃',
    tagline: 'Spooky Violet & Pumpkin Neon',
    bgGradient: 'radial-gradient(circle at 30% 15%, #4c1d95 0%, #1e1033 55%, #090412 100%)',
    cardBg: 'rgba(28, 16, 48, 0.86)',
    accent: '#fb923c',
    accentSecondary: '#a855f7',
    badgeBg: 'rgba(251, 146, 60, 0.18)',
    particles: ['🎃', '👻', '🦇', '🕸️', '🍬'],
    confettiColors: ['#fb923c', '#a855f7', '#84cc16', '#fde047'],
    tambolaGreeting: 'No tricks, only treats — buzz in before the ghosts do!'
  },
  valentine: {
    id: 'valentine',
    name: "Valentine's & Date Night",
    shortName: "Valentine's",
    emoji: '💖',
    tagline: 'Rose Gold, Neon Pink & Sparkle',
    bgGradient: 'radial-gradient(circle at 25% 15%, #831843 0%, #4c0519 55%, #1c0514 100%)',
    cardBg: 'rgba(62, 10, 34, 0.84)',
    accent: '#f472b6',
    accentSecondary: '#fbbf24',
    badgeBg: 'rgba(244, 114, 182, 0.18)',
    particles: ['💖', '💘', '🌹', '✨', '🥂'],
    confettiColors: ['#f472b6', '#fb7185', '#fbbf24', '#ffffff'],
    tambolaGreeting: 'Love is in the air — and so is fierce friendly competition!'
  },
  thanksgiving: {
    id: 'thanksgiving',
    name: 'Thanksgiving Harvest',
    shortName: 'Thanksgiving',
    emoji: '🍂',
    tagline: 'Warm Autumn Gold & Cozy Feast',
    bgGradient: 'radial-gradient(circle at 20% 20%, #78350f 0%, #451a03 55%, #1c0d04 100%)',
    cardBg: 'rgba(56, 26, 8, 0.85)',
    accent: '#fb923c',
    accentSecondary: '#facc15',
    badgeBg: 'rgba(251, 146, 60, 0.18)',
    particles: ['🍂', '🦃', '🥧', '🍁', '✨'],
    confettiColors: ['#fb923c', '#facc15', '#ef4444', '#a3e635'],
    tambolaGreeting: 'Grateful for family, pie, and beating everyone to the buzzer!'
  }
};

export const THEME_LIST: ThemeConfig[] = Object.values(THEMES);

export const AGE_GROUPS: { id: AgeGroup; label: string; range: string; emoji: string }[] = [
  { id: 'little', label: 'Little Ones', range: '< 6', emoji: '🧸' },
  { id: 'kids', label: 'Kids', range: '6–11', emoji: '🚀' },
  { id: 'teens', label: 'Teens', range: '12–17', emoji: '⚡' },
  { id: 'adults', label: 'Adults', range: '18–59', emoji: '🎯' },
  { id: 'seniors', label: 'Legends', range: '60+', emoji: '👑' }
];

export const AVATARS = ['🦁', '🐼', '🦊', '🚀', '🦄', '🐯', '🦉', '🐙', '🎸', '👑', '🔥', '🌟'];

export const PLAYER_COLORS = [
  '#f43f5e',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#a855f7',
  '#06b6d4',
  '#ec4899',
  '#84cc16'
];

export const BUZZER_SOUNDS: { id: BuzzerSoundId; label: string; emoji: string }[] = [
  { id: 'ding', label: 'Game Show Ding', emoji: '🔔' },
  { id: 'airhorn', label: 'Party Airhorn', emoji: '📯' },
  { id: 'laser', label: 'Neon Laser', emoji: '⚡' },
  { id: 'bell', label: 'Festive Bell', emoji: '🪔' },
  { id: 'fanfare', label: 'Victory Trumpet', emoji: '🎺' }
];

export const FUN_TEAM_NAMES = [
  'Samosa Squad',
  'Firework Ninjas',
  'Midnight Owls',
  'Diya Dynamos',
  'Buzzer Bandits',
  'Couch Champions',
  'Turbo Tigers',
  'Rangoli Rockets'
];

export const TAMBOLA_RHYMES: Record<number, string> = {
  1: 'Kelly’s eye, number 1',
  2: 'One little duck, number 2',
  5: 'High five, number 5',
  7: 'Lucky seven, number 7',
  10: 'A big fat hen, number 10',
  11: 'Legs eleven, number 11',
  12: 'One dozen, midnight clock, 12',
  21: 'Key of the door, 21',
  22: 'Two little ducks, 22',
  33: 'All the threes, 33',
  44: 'Droopy drawers, 44',
  50: 'Half a century, 50',
  55: 'All the fives, 55',
  66: 'Clickety click, 66',
  77: 'Sunset strip, 77',
  88: 'Two fat ladies, 88',
  90: 'Top of the house, 90!'
};
