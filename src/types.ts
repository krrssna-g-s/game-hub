export type ThemeId =
  | 'studio'
  | 'alabaster'
  | 'new_year'
  | 'christmas'
  | 'thanksgiving'
  | 'valentine'
  | 'diwali'
  | 'halloween';

export type LocationId = 'us' | 'global' | 'uk_eu' | 'ca' | 'au' | 'in';

export type AgeGroup = 'little' | 'kids' | 'teens' | 'adults' | 'seniors';

export type BuzzerSoundId = 'airhorn' | 'bell' | 'laser' | 'ding' | 'fanfare';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'openrouter'
  | 'openai_compatible';

export interface AiClientConfig {
  provider: AiProviderId;
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

export type GameId =
  | 'lobby'
  | 'icon_puzzle'
  | 'word_scramble'
  | 'buzzer'
  | 'tambola'
  | 'gk_math'
  | 'memory'
  | 'word_rush'
  | 'vault'
  | 'reflex'
  | 'treasure';

export interface Player {
  id: string;
  name: string;
  isTeam: boolean;
  members: string[];
  ageGroups: AgeGroup[];
  avatar: string;
  avatarUrl?: string;
  color: string;
  buzzerSound: BuzzerSoundId;
  score: number;
  connected: boolean;
  rttMs: number;
  fastestBuzzMs: number | null;
  tambolaTicket?: (number | null)[][];
  tambolaTickets?: (number | null)[][][];
  tambolaMarked?: number[];
  treasureStep?: number;
}

export interface BuzzEntry {
  playerId: string;
  playerName: string;
  color: string;
  avatar: string;
  buzzerSound: BuzzerSoundId;
  correctedTs: number;
  deltaMs: number;
  rttMs: number;
}

export interface PuzzleCardItem {
  id: string;
  kind: 'emoji_clue' | 'scramble' | 'rebus';
  pack?: string;
  regions?: LocationId[];
  roundTitle: string;
  prompt: string;
  hint?: string;
  kidsHint?: string;
  answer: string;
  seenKey?: string;
  acceptedAnswers: string[];
  media?: {
    clueImages?: Array<{
      url: string;
      caption?: string;
      style?: 'portrait' | 'blurred_poster' | 'silhouette';
    }>;
    revealPosterUrl?: string;
    year?: string;
    industry?: string;
  };
  rebusLayout?: {
    type: 'between' | 'stacked' | 'spaced' | 'vertical' | 'inside';
    top?: string;
    bottom?: string;
    left?: string;
    center?: string;
    right?: string;
    word?: string;
  };
}

export interface GKQuestion {
  id: string;
  category: string;
  regions?: LocationId[];
  difficulty: 'kids' | 'teens' | 'adults';
  question: string;
  options: string[];
  correctIndex: number;
  hint?: string;
  didYouKnow: string;
  kidsVariant?: {
    question: string;
    options: string[];
    correctIndex: number;
    hint?: string;
  };
}

export interface TreasureClue {
  step: number;
  hidingSpot: string;
  hint: string;
  kidsHint: string;
  hintStyle: 'Rhyme' | 'Emoji' | 'Rebus';
  unlockCode: string;
}

export interface DeckGameState {
  deckId: string;
  sourceMode: 'available' | 'dynamic_ai' | 'custom_prompt';
  sourceLabel: string;
  sourceEngine: string;
  index: number;
  revealed: boolean;
  showHint: boolean;
  solvedBy: string | null;
  currentItem: PuzzleCardItem | null;
  totalItems: number;
}

export interface RoomState {
  code: string;
  roomName?: string;
  themeId: ThemeId;
  locationId: LocationId;
  roomLocked: boolean;
  activeGame: GameId;
  hostRemote?: {
    active: boolean;
    hostName: string;
    refereeOnly: boolean;
    aiProvider: AiProviderId | null;
  };
  players: Player[];
  buzzer: {
    status: 'locked' | 'armed' | 'arbitrating' | 'resolved';
    armedAt: number | null;
    earlyLockoutEnabled: boolean;
    entries: BuzzEntry[];
    activeResponderIndex: number;
    questionLabel: string;
  };
  iconPuzzle: DeckGameState;
  wordScramble: DeckGameState;
  tambola: {
    calledNumbers: number[];
    currentNumber: number | null;
    autoCall: boolean;
    ticketsPerPlayer: number;
    claims: {
      early5: string | null;
      corners: string | null;
      topLine: string | null;
      middleLine: string | null;
      bottomLine: string | null;
      fullHouse: string | null;
    };
    lastBanner: string | null;
  };
  gkMath: {
    mode: 'mixed' | 'gk' | 'math';
    category: string;
    sourceMode: 'available' | 'dynamic_ai' | 'custom_prompt';
    sourceLabel: string;
    sourceEngine: string;
    index: number;
    question: GKQuestion | null;
    showHint: boolean;
    revealed: boolean;
    answers: Record<string, { optionIndex: number; correct: boolean; timeMs: number; usesKidsVariant?: boolean }>;
    questionStartedAt: number | null;
  };
  memory: {
    round: number;
    phase: 'memorize' | 'recall' | 'reveal';
    gridSize: number;
    pattern: number[];
    patternLength?: number;
    startedAt: number | null;
    submissions: Record<string, { correct: boolean; timeMs: number; matched: number }>;
  };
  wordRush: {
    sourceMode: 'available' | 'dynamic_ai' | 'custom_prompt';
    sourceLabel: string;
    letters: string[];
    showHint: boolean;
    themeHint: string;
    endsAt: number | null;
    active: boolean;
    submissions: Record<string, string[]>;
  };
  vault: {
    sourceMode: 'available' | 'dynamic_ai' | 'custom_prompt';
    missionTitle: string;
    story: string;
    targetCode: string;
    dials: number[];
    unlocked: boolean;
    endsAt: number | null;
    cluesByPlayer: Record<string, { label: string; clue: string; dialIndex: number }>;
    cluesListByPlayer?: Record<string, { label: string; clue: string; dialIndex: number }[]>;
    attempts: number;
  };
  reflex: {
    phase: 'idle' | 'waiting' | 'fakeout' | 'go' | 'resolved';
    fakeoutLabel: string | null;
    goAt: number | null;
    results: { playerId: string; playerName: string; color: string; reactionMs: number; falseStart: boolean }[];
  };
  treasure: {
    title: string;
    venue: string;
    active: boolean;
    clues: TreasureClue[];
    winnerName: string | null;
  };
}

export interface ScheduledPartyDoc {
  id?: string;
  inviteCode: string;
  title: string;
  themeId: ThemeId;
  hostName: string;
  startTimeIso: string;
  validHours: number;
  games: GameId[];
  rsvpCount?: number;
  ownerId: string;
  createdAt: string;
}

export interface TreasureHuntDoc {
  id?: string;
  title: string;
  venue: string;
  themeId: ThemeId;
  ageGroups: AgeGroup[];
  clues: TreasureClue[];
  ownerId: string;
  createdAt: string;
}

export interface ClubRecordDoc {
  id?: string;
  clubName: string;
  gameName: string;
  themeId: ThemeId;
  winnerName: string;
  fastestBuzzMs?: number;
  playerCount: number;
  standings: { name: string; score: number; avatar: string }[];
  ownerId: string;
  createdAt: string;
}
