import type { AgeGroup, BuzzerSoundId, ThemeId } from '../types';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  shortName: string;
  emoji: string;
  tagline: string;
  bgGradient: string;
  cardBg: string;
  stageBg: string;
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
    tagline: 'Midnight Sapphire, Champagne Gold & Countdown Spark',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #172554 0%, #0b1120 52%, #040711 100%)',
    cardBg: 'linear-gradient(165deg, rgba(19, 28, 49, 0.92), rgba(10, 15, 29, 0.95))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(245, 158, 11, 0.14), rgba(7, 11, 22, 0.92) 70%)',
    accent: '#fbbf24',
    accentSecondary: '#f43f5e',
    badgeBg: 'rgba(251, 191, 36, 0.15)',
    particles: ['🎆', '✨', '🥂', '🎉', '🕛'],
    confettiColors: ['#fbbf24', '#f43f5e', '#38bdf8', '#ffffff'],
    tambolaGreeting: 'Countdown to midnight — eyes down for lucky numbers!'
  },
  diwali: {
    id: 'diwali',
    name: 'Diwali & Indian Festivals',
    shortName: 'Diwali',
    emoji: '🪔',
    tagline: 'Royal Marigold, Warm Terracotta & Golden Diya Glow',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #7c2d12 0%, #3b0d11 52%, #140608 100%)',
    cardBg: 'linear-gradient(165deg, rgba(58, 18, 20, 0.92), rgba(28, 9, 12, 0.95))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(245, 158, 11, 0.18), rgba(24, 7, 10, 0.92) 70%)',
    accent: '#f59e0b',
    accentSecondary: '#fb7185',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
    particles: ['🪔', '✨', '🌺', '🎇', '🍬'],
    confettiColors: ['#f59e0b', '#fb7185', '#facc15', '#34d399'],
    tambolaGreeting: 'Shubh Deepavali! Let the Housie & Trivia celebration begin!'
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas & Winter',
    shortName: 'Christmas',
    emoji: '🎄',
    tagline: 'Evergreen Pine, Sleigh Crimson & Fireplace Gold',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #14532d 0%, #07291e 54%, #04130e 100%)',
    cardBg: 'linear-gradient(165deg, rgba(14, 49, 36, 0.92), rgba(7, 26, 20, 0.96))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(239, 68, 68, 0.14), rgba(5, 22, 16, 0.92) 70%)',
    accent: '#facc15',
    accentSecondary: '#ef4444',
    badgeBg: 'rgba(250, 204, 21, 0.16)',
    particles: ['🎄', '❄️', '🎁', '⛄', '🔔'],
    confettiColors: ['#ef4444', '#22c55e', '#fde047', '#ffffff'],
    tambolaGreeting: 'Ho Ho Ho! Check your stockings and dab those numbers!'
  },
  halloween: {
    id: 'halloween',
    name: 'Halloween Lantern Night',
    shortName: 'Halloween',
    emoji: '🎃',
    tagline: 'Obsidian Charcoal, Jack-o’-Lantern Ember & Ecto Lime',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #431407 0%, #18181b 54%, #09090b 100%)',
    cardBg: 'linear-gradient(165deg, rgba(36, 24, 20, 0.93), rgba(16, 14, 16, 0.96))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(249, 115, 22, 0.17), rgba(12, 11, 13, 0.93) 70%)',
    accent: '#fb923c',
    accentSecondary: '#84cc16',
    badgeBg: 'rgba(251, 146, 60, 0.18)',
    particles: ['🎃', '👻', '🦇', '🕯️', '🍬'],
    confettiColors: ['#fb923c', '#84cc16', '#fde047', '#f97316'],
    tambolaGreeting: 'No tricks, only treats — buzz in before the ghosts do!'
  },
  valentine: {
    id: 'valentine',
    name: "Valentine's & Date Night",
    shortName: "Valentine's",
    emoji: '💖',
    tagline: 'Velvet Rosewood, Warm Coral & Champagne Gold',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #881337 0%, #3f091d 54%, #19040c 100%)',
    cardBg: 'linear-gradient(165deg, rgba(66, 12, 33, 0.92), rgba(31, 6, 17, 0.96))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(251, 113, 133, 0.16), rgba(24, 5, 13, 0.92) 70%)',
    accent: '#fb7185',
    accentSecondary: '#fbbf24',
    badgeBg: 'rgba(251, 113, 133, 0.18)',
    particles: ['💖', '💘', '🌹', '✨', '🥂'],
    confettiColors: ['#fb7185', '#fda4af', '#fbbf24', '#ffffff'],
    tambolaGreeting: 'Love is in the air — and so is fierce friendly competition!'
  },
  thanksgiving: {
    id: 'thanksgiving',
    name: 'Thanksgiving Harvest',
    shortName: 'Thanksgiving',
    emoji: '🍂',
    tagline: 'Roasted Walnut, Harvest Amber & Hearth Gold',
    bgGradient:
      'radial-gradient(ellipse at 50% 0%, #78350f 0%, #3b1806 54%, #170902 100%)',
    cardBg: 'linear-gradient(165deg, rgba(58, 26, 9, 0.92), rgba(27, 12, 4, 0.96))',
    stageBg: 'radial-gradient(circle at 50% 25%, rgba(245, 158, 11, 0.17), rgba(22, 10, 3, 0.92) 70%)',
    accent: '#f59e0b',
    accentSecondary: '#ea580c',
    badgeBg: 'rgba(245, 158, 11, 0.18)',
    particles: ['🍂', '🦃', '🥧', '🍁', '✨'],
    confettiColors: ['#fb923c', '#facc15', '#ef4444', '#84cc16'],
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
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#fb7185',
  '#06b6d4',
  '#eab308',
  '#84cc16'
];

export const BUZZER_SOUNDS: { id: BuzzerSoundId; label: string; emoji: string }[] = [
  { id: 'ding', label: 'Game Show Ding', emoji: '🔔' },
  { id: 'airhorn', label: 'Party Airhorn', emoji: '📯' },
  { id: 'laser', label: 'Studio Laser', emoji: '⚡' },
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
