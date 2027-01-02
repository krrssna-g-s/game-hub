import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Home,
  KeyRound,
  LayoutGrid,
  Lightbulb,
  Lock,
  LogIn,
  LogOut,
  Play,
  Plus,
  QrCode,
  Radio,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wand2,
  Zap
} from 'lucide-react';
import type { GameId, LocationId, Player, RoomState, ThemeId } from '../types';
import {
  AGE_GROUPS,
  LOCATION_LIST,
  LOCATIONS,
  TAMBOLA_RHYMES,
  THEMES,
  THEME_LIST
} from '../data/themes';
import { RebusRenderer } from './RebusRenderer';
import { ArcadeBuzzer3D } from './ArcadeBuzzer3D';
import { playBuzzerSound, playSuccessChime, speakHostLine, stopSpeech } from '../utils/sound';
import type { SocketEvent } from '../hooks/useGameSocket';
import { WooplioTVHeader } from './shared/WooplioTVHeader';
import { PlayerAvatar } from './shared/PlayerAvatar';

const TV_GAME_LABELS: Record<GameId, string> = {
  lobby: 'TV Host Hub',
  icon_puzzle: 'Icon & Picture Puzzles',
  word_scramble: 'Word Scrambles',
  buzzer: 'Universal Buzzer',
  gk_math: 'Age-Adaptive GK & Math',
  tambola: '90-Ball Bingo & Housie',
  memory: 'Memory Pattern Clash',
  word_rush: 'Word Rush 45s',
  vault: 'Vault Breakers',
  reflex: 'Millisecond Reflex Duel',
  treasure: 'Treasure Hunt'
};

type ContentSourceMode = 'available' | 'dynamic_ai' | 'custom_prompt';

const ICON_PACK_OPTIONS = [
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
  { id: 'rebus', label: 'Visual Rebus', emoji: '🧠' },
  { id: 'all', label: 'All Mix', emoji: '🎲' }
];

const SCRAMBLE_PACK_OPTIONS = [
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
  { id: 'all', label: 'All Mix', emoji: '🔤' }
];

const GK_CATEGORY_OPTIONS = [
  { id: 'Location & World Mix', label: 'Location & World Mix', emoji: '🌍' },
  { id: 'Geography & Landmarks', label: 'Geography', emoji: '🗺️' },
  { id: 'History & Pioneers', label: 'History', emoji: '🏛️' },
  { id: 'Civics & Government', label: 'Civics & Politics', emoji: '⚖️' },
  { id: 'Science & Space', label: 'Science & Space', emoji: '🚀' },
  { id: 'Sports & Pop Culture', label: 'Sports & Pop', emoji: '🏆' }
];

const PUZZLE_COUNT_PRESETS = [5, 10, 15, 20];

const clampPuzzleCount = (val: string | number): number => {
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed <= 0) return 10;
  return Math.max(3, Math.min(30, Math.round(parsed)));
};

interface Props {
  roomState: RoomState;
  lastEvent: SocketEvent | null;
  send: (payload: Record<string, unknown>) => void;
  connected?: boolean;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSwitchToPhone: () => void;
  onOpenScheduler: () => void;
  onOpenTreasurePrep: () => void;
  onOpenClubs: () => void;
}

export function TVHostView({
  roomState,
  lastEvent,
  send,
  connected,
  user,
  onSignIn,
  onSignOut,
  onSwitchToPhone,
  onOpenScheduler,
  onOpenTreasurePrep,
  onOpenClubs
}: Props) {
  const theme = THEMES[roomState.themeId] || THEMES.studio;
  const location = LOCATIONS[roomState.locationId || 'us'] || LOCATIONS.us;

  // Smart TV Hub state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [carouselOffset, setCarouselOffset] = useState<number>(0);
  const [showAllGames, setShowAllGames] = useState<boolean>(false);
  const [showLocationSettings, setShowLocationSettings] = useState<boolean>(false);
  const configDockRef = useRef<HTMLDivElement | null>(null);

  // Lobby pre-game setup state
  const [selectedGameId, setSelectedGameId] = useState<GameId>('icon_puzzle');
  const [sourceMode, setSourceMode] = useState<ContentSourceMode>('available');
  const [selectedCategory, setSelectedCategory] = useState<string>('regional');
  const [puzzleCount, setPuzzleCount] = useState<number>(10);
  const [puzzleCountInput, setPuzzleCountInput] = useState<string>('10');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);
  const [sessionApiKey, setSessionApiKey] = useState<string>('');

  // Shared TV state
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const voiceEnabledRef = useRef<boolean>(voiceEnabled);
  const [buzzerQuestionInput, setBuzzerQuestionInput] = useState<string>('Buzz in as soon as you know!');
  const [tambolaTicketsPerPlayer, setTambolaTicketsPerPlayer] = useState<number>(1);
  const [tambolaViewMode, setTambolaViewMode] = useState<'board' | 'tickets'>('board');
  const [memorySize, setMemorySize] = useState<number>(3);
  const [wordRushIndex, setWordRushIndex] = useState<number>(0);
  const [wordRushSecLeft, setWordRushSecLeft] = useState<number>(45);

  const toggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      voiceEnabledRef.current = next;
      if (!next) {
        stopSpeech();
      }
      return next;
    });
  };

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    if (!voiceEnabled) {
      stopSpeech();
    }
  }, [voiceEnabled]);

  const joinUrl = useMemo(() => {
    const h = window.location.hostname.toLowerCase();
    const base =
      h === 'wooplio.com' || h === 'www.wooplio.com' || h === 'wooplio.app' || h === 'www.wooplio.app'
        ? 'https://wooplio.app'
        : window.location.origin;
    return `${base}/play?room=${encodeURIComponent(roomState.code)}`;
  }, [roomState.code]);

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#161822', light: '#ffffff' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [joinUrl]);

  // Reset sensible default category when host switches selected game in Lobby
  useEffect(() => {
    if (selectedGameId === 'icon_puzzle') {
      if (!ICON_PACK_OPTIONS.some((o) => o.id === selectedCategory)) {
        setSelectedCategory('regional');
      }
    } else if (selectedGameId === 'word_scramble') {
      if (!SCRAMBLE_PACK_OPTIONS.some((o) => o.id === selectedCategory)) {
        setSelectedCategory('regional');
      }
    } else if (selectedGameId === 'gk_math') {
      if (!GK_CATEGORY_OPTIONS.some((o) => o.id === selectedCategory)) {
        setSelectedCategory('Location & World Mix');
      }
    }
  }, [selectedGameId, selectedCategory]);

  // Sound & confetti reactions for live socket events
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.kind === 'buzzer_resolved') {
      const sound = (lastEvent.buzzerSound as 'ding' | 'airhorn' | 'laser' | 'bell' | 'fanfare') || 'ding';
      playBuzzerSound(sound);
      if (voiceEnabledRef.current && typeof lastEvent.winnerName === 'string') {
        speakHostLine(`${lastEvent.winnerName} buzzed in first!`);
      }
    } else if (
      lastEvent.kind === 'puzzle_solved' ||
      lastEvent.kind === 'vault_unlocked' ||
      lastEvent.kind === 'tambola_claim_won' ||
      lastEvent.kind === 'treasure_won'
    ) {
      playSuccessChime();
      confetti({
        particleCount: 75,
        spread: 68,
        origin: { y: 0.62 },
        colors: theme.confettiColors,
        disableForReducedMotion: true
      });
    } else if (lastEvent.kind === 'tambola_number' && typeof lastEvent.number === 'number') {
      const num = lastEvent.number;
      if (voiceEnabledRef.current) {
        const rhyme = TAMBOLA_RHYMES[num];
        speakHostLine(rhyme || `Number ${num}`);
      }
    }
  }, [lastEvent, theme.confettiColors]);

  // Live Word Rush 45s countdown ticker from endsAt
  useEffect(() => {
    if (roomState.activeGame !== 'word_rush' || !roomState.wordRush.active || !roomState.wordRush.endsAt) {
      setWordRushSecLeft(roomState.wordRush.active ? 45 : 0);
      return;
    }
    const updateCountdown = () => {
      const remaining = Math.max(0, Math.ceil((roomState.wordRush.endsAt! - Date.now()) / 1000));
      setWordRushSecLeft(remaining);
    };
    updateCountdown();
    const id = setInterval(updateCountdown, 250);
    return () => clearInterval(id);
  }, [roomState.activeGame, roomState.wordRush.active, roomState.wordRush.endsAt]);

  const gameCatalog = useMemo(
    () => [
      {
        id: 'icon_puzzle' as GameId,
        emoji: '🧩',
        thumb: '/images/thumb_icon_puzzles.jpg',
        title: 'Icon & Picture Puzzles',
        badge: 'Movies · Rebus',
        desc: 'Guess Hollywood, Disney, Bollywood, Telugu, Tamil movies, actors & visual wordplay from big icons.'
      },
      {
        id: 'word_scramble' as GameId,
        emoji: '🔤',
        thumb: '/images/thumb_word_scrambles.jpg',
        title: 'Word Scrambles',
        badge: '3D Letter Tiles',
        desc: 'Unscramble crisp 3D letter tiles across movies, stars, characters, holidays, and kids favorites.'
      },
      {
        id: 'gk_math' as GameId,
        emoji: '🌍',
        thumb: '/images/thumb_gk_math.jpg',
        title: 'Age-Adaptive GK & Math',
        badge: 'Regional · Trivia',
        desc: 'Location-aware Geography, History, Civics & exact Math calibrated for Kids, Teens & Adults.'
      },
      {
        id: 'buzzer' as GameId,
        emoji: '🚨',
        thumb: '/images/thumb_3d_buzzer.jpg',
        title: 'Universal 3D Buzzer',
        badge: 'Phone Sync · Fast',
        desc: 'Open-ended studio buzzer stage for music quizzes, movie trivia & live group host games.'
      },
      {
        id: 'tambola' as GameId,
        emoji: '🎱',
        thumb: '/images/thumb_bingo.jpg',
        title: location.bingoTitle,
        badge: 'Classic · Up to 100',
        desc: 'Big 1–90 board + voice caller rhymes + automatic digital tickets & verified claims on every phone.'
      },
      {
        id: 'memory' as GameId,
        emoji: '🧠',
        thumb: '/images/thumb_memory_clash.jpg',
        title: 'Memory Pattern Clash',
        badge: 'Zero Typing · Visual',
        desc: 'Flash a pattern on TV — players recreate it on phones. Fastest exact recall takes the crown!'
      },
      {
        id: 'word_rush' as GameId,
        emoji: '⚡',
        thumb: '/images/thumb_word_rush.jpg',
        title: 'Word Rush 45s',
        badge: '45s Sprint · Arcade',
        desc: 'Shared 9-letter rack on screen — race against the clock to forge as many words as possible!'
      },
      {
        id: 'vault' as GameId,
        emoji: '🔐',
        thumb: '/images/thumb_vault_breakers.jpg',
        title: 'Vault Breakers (Co-op)',
        badge: 'Co-op Heist · 4-Dial',
        desc: 'Every phone gets a different secret clue — collaborate aloud to crack the 4-digit vault!'
      },
      {
        id: 'reflex' as GameId,
        emoji: '⏱️',
        thumb: '/images/thumb_reflex_duel.jpg',
        title: 'Millisecond Reflex Duel',
        badge: 'Fastest Fingers',
        desc: 'High-tension WAIT… FAKE-OUT… GO! reaction challenge measured down to the exact millisecond.'
      },
      {
        id: 'treasure' as GameId,
        emoji: '🗺️',
        thumb: '/images/thumb_treasure_hunt.jpg',
        title: 'AI Treasure Hunt Live',
        badge: 'Real-World Hybrid',
        desc: 'Generate hiding-spot clues for your home or venue and track teams live as they enter unlock codes.'
      }
    ],
    [location.bingoTitle]
  );

  const visibleCatalog = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();
    return queryLower
      ? gameCatalog.filter(
          (g) =>
            g.title.toLowerCase().includes(queryLower) ||
            g.badge.toLowerCase().includes(queryLower) ||
            g.desc.toLowerCase().includes(queryLower)
        )
      : gameCatalog;
  }, [gameCatalog, searchQuery]);

  // Smart TV D-Pad & Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (roomState.activeGame === 'lobby') {
        if (visibleCatalog.length === 0) return;
        const idx = Math.max(0, visibleCatalog.findIndex((g) => g.id === selectedGameId));
        const len = visibleCatalog.length;
        const cols = 5;
        let nextIdx: number | null = null;
        if (e.key === 'ArrowRight') {
          nextIdx = (idx + 1) % len;
        } else if (e.key === 'ArrowLeft') {
          nextIdx = (idx - 1 + len) % len;
        } else if (e.key === 'ArrowDown') {
          nextIdx = idx + cols < len ? idx + cols : idx % cols;
        } else if (e.key === 'ArrowUp') {
          nextIdx = idx - cols >= 0 ? idx - cols : Math.min(len - 1, idx + cols);
        }
        if (nextIdx !== null && visibleCatalog[nextIdx]) {
          e.preventDefault();
          setSelectedGameId(visibleCatalog[nextIdx].id);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        send({ type: 'select_game', gameId: 'lobby' });
        return;
      }

      if (roomState.activeGame === 'icon_puzzle' || roomState.activeGame === 'word_scramble' || roomState.activeGame === 'gk_math') {
        const isIcon = roomState.activeGame === 'icon_puzzle';
        const isScramble = roomState.activeGame === 'word_scramble';
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          send({ type: isIcon ? 'icon_prev' : isScramble ? 'scramble_prev' : 'gk_prev' });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          send({ type: isIcon ? 'icon_next' : isScramble ? 'scramble_next' : 'gk_next' });
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'h' || e.key === 'H')) {
          e.preventDefault();
          send({ type: isIcon ? 'icon_toggle_hint' : isScramble ? 'scramble_toggle_hint' : 'gk_toggle_hint' });
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'r' || e.key === 'R')) {
          e.preventDefault();
          send({ type: isIcon ? 'icon_reveal' : isScramble ? 'scramble_reveal' : 'gk_reveal' });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [roomState.activeGame, selectedGameId, visibleCatalog, send]);

  const reconnectBanner =
    connected === false ? (
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'fixed',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 18px',
          borderRadius: 999,
          background: 'rgba(120, 53, 15, 0.94)',
          border: '1px solid rgba(251, 191, 36, 0.6)',
          color: '#fef3c7',
          fontSize: '0.84rem',
          fontWeight: 800,
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
          backdropFilter: 'blur(8px)'
        }}
      >
        <Radio size={15} /> Reconnecting to live room…
      </div>
    ) : null;

  const selectedGameMeta = gameCatalog.find((g) => g.id === selectedGameId) || gameCatalog[0];
  const supportsDeckConfig = ['icon_puzzle', 'word_scramble', 'gk_math'].includes(selectedGameId);
  const supportsSourceOnly = ['word_rush', 'vault'].includes(selectedGameId);

  const activeCategoryOptions =
    selectedGameId === 'icon_puzzle'
      ? ICON_PACK_OPTIONS
      : selectedGameId === 'word_scramble'
        ? SCRAMBLE_PACK_OPTIONS
        : selectedGameId === 'gk_math'
          ? GK_CATEGORY_OPTIONS
          : [];

  const handleStartSelectedGame = () => {
    if (selectedGameId === 'treasure') {
      onOpenTreasurePrep();
      return;
    }
    const finalCount = clampPuzzleCount(puzzleCountInput);
    setPuzzleCount(finalCount);
    setPuzzleCountInput(String(finalCount));
    send({
      type: 'start_game',
      gameId: selectedGameId,
      sourceMode,
      packOrCategory: selectedCategory,
      promptText: customPrompt.trim(),
      puzzleCount: finalCount,
      ticketsPerPlayer: tambolaTicketsPerPlayer,
      apiKey: sessionApiKey.trim(),
      shuffle: true
    });
  };

  // =========================================================================
  // SCREEN 1: WOOPLIO NORDIC CORAL — CINEMA SMART TV HOST HUB
  // =========================================================================
  if (roomState.activeGame === 'lobby') {
    const lobbySortedPlayers = [...roomState.players].sort((a, b) => b.score - a.score);
    const sessionLeader = lobbySortedPlayers[0] || null;

    const cycleLocation = () => {
      const idx = LOCATION_LIST.findIndex((l) => l.id === (roomState.locationId || 'us'));
      const next = LOCATION_LIST[(idx + 1) % LOCATION_LIST.length];
      send({ type: 'set_location', locationId: next.id as LocationId });
    };

    const handleGenerateAiAndStart = () => {
      if (selectedGameId === 'treasure') {
        onOpenTreasurePrep();
        return;
      }
      const finalCount = clampPuzzleCount(puzzleCountInput);
      setPuzzleCount(finalCount);
      setPuzzleCountInput(String(finalCount));
      setSourceMode('dynamic_ai');
      send({
        type: 'start_game',
        gameId: selectedGameId,
        sourceMode: 'dynamic_ai',
        packOrCategory: selectedCategory,
        promptText: customPrompt.trim(),
        puzzleCount: finalCount,
        ticketsPerPlayer: tambolaTicketsPerPlayer,
        apiKey: sessionApiKey.trim(),
        shuffle: true
      });
    };

    return (
      <div className="nc-shell">
        {reconnectBanner}
        {/* Slim Left TV Icon Rail */}
        <aside className="nc-rail no-print" aria-label="TV Navigation">
          <div className="nc-rail-logo">
            <img src="/images/wooplio_logo.jpg" alt="Wooplio" />
            <span>TV</span>
          </div>

          <nav className="nc-rail-nav">
            <button
              type="button"
              className={`nc-rail-btn ${showLocationSettings ? 'is-active' : ''}`}
              aria-label="Search Games"
              title="Search Games"
              onClick={() => setShowLocationSettings((v) => !v)}
            >
              <Search size={20} />
            </button>
            <button
              type="button"
              className={`nc-rail-btn ${!showLocationSettings ? 'is-active' : ''}`}
              aria-label="Home Stage"
              title="Wooplio Home Stage"
              onClick={() => {
                setShowLocationSettings(false);
                setSearchQuery('');
              }}
            >
              <Home size={20} />
            </button>
            <button
              type="button"
              className="nc-rail-btn"
              aria-label="Treasure Hunt Prep"
              title="Treasure & Scavenger Hunt Prep"
              onClick={onOpenTreasurePrep}
            >
              <Compass size={20} />
            </button>
            <button
              type="button"
              className="nc-rail-btn"
              aria-label="Schedule 24 to 48 hour Invite"
              title="Schedule 24–48h Party Invite"
              onClick={onOpenScheduler}
            >
              <CalendarClock size={20} />
            </button>
            <button
              type="button"
              className="nc-rail-btn"
              aria-label="Session Leaderboard & Clubs"
              title="Session Leaderboard & Clubs"
              onClick={onOpenClubs}
            >
              <Trophy size={20} />
            </button>
            <button
              type="button"
              className="nc-rail-btn"
              aria-label={`Cycle Region (Current: ${location.shortName})`}
              title={`Region: ${location.name} (Click to cycle)`}
              onClick={cycleLocation}
            >
              <Globe size={20} />
            </button>
            <button
              type="button"
              className="nc-rail-btn"
              aria-label="Switch to Phone Controller"
              title="Switch to Phone Controller"
              onClick={onSwitchToPhone}
            >
              <Smartphone size={20} />
            </button>
          </nav>

          {user ? (
            <button
              type="button"
              className="nc-rail-btn"
              style={{ background: 'var(--surface-hover)', color: 'var(--accent)' }}
              onClick={onSignOut}
              aria-label="Sign Out"
              title={`${user.displayName || 'Host'} · Sign Out`}
            >
              <LogOut size={18} />
            </button>
          ) : (
            <button
              type="button"
              className="nc-rail-btn"
              style={{ background: 'var(--surface-hover)', color: 'var(--ink)' }}
              onClick={onSignIn}
              aria-label="Host Sign In"
              title="Sign in with Google"
            >
              <LogIn size={18} />
            </button>
          )}
        </aside>

        {/* Main Cinema Stage */}
        <main className="nc-main">
          <div style={{ padding: '18px 28px 0' }}>
            <WooplioTVHeader
              tabs={
                <>
                  <button
                    type="button"
                    className={`cg-tv-tab ${!showLocationSettings ? 'is-active' : ''}`}
                    onClick={() => {
                      setShowLocationSettings(false);
                      setSearchQuery('');
                    }}
                  >
                    Play
                  </button>
                  <button type="button" className="cg-tv-tab" onClick={onOpenClubs}>
                    Leaderboard
                  </button>
                  <button type="button" className="cg-tv-tab" onClick={onOpenTreasurePrep}>
                    Treasure
                  </button>
                  <button type="button" className="cg-tv-tab" onClick={onOpenScheduler}>
                    Schedule
                  </button>
                  <button
                    type="button"
                    className={`cg-tv-tab ${showLocationSettings ? 'is-active' : ''}`}
                    onClick={() => setShowLocationSettings((v) => !v)}
                  >
                    Search
                  </button>
                </>
              }
              rightSlot={
                <div className="cg-tv-room-pill">
                  <QrCode size={15} />
                  <span>{roomState.roomName || roomState.code}</span>
                  <span className="cg-tv-room-pill__meta">
                    {roomState.players.length} {roomState.players.length === 1 ? 'Player' : 'Players'}
                  </span>
                </div>
              }
            />
          </div>

          {/* Full-Bleed Billboard Hero */}
          <section className="nc-billboard" aria-label="Featured Billboard">
            <img
              src={selectedGameMeta.thumb}
              alt={selectedGameMeta.title}
              className="nc-billboard-bg"
            />
            <div className="nc-billboard-scrim-x" aria-hidden="true" />
            <div className="nc-billboard-scrim-y" aria-hidden="true" />

            {/* Top Bar inside Billboard */}
            <div className="nc-billboard-top">
              <div className="nc-badges-row">
                <span className="nc-orig-badge">WOOPLIO ORIGINAL</span>
                <span className="nc-pill-dark">{selectedGameMeta.badge}</span>
                <button
                  type="button"
                  className="nc-pill-dark"
                  style={{ cursor: 'pointer', color: 'var(--muted)' }}
                  onClick={cycleLocation}
                  title="Click to cycle regional favorites"
                >
                  {location.flag} Region: {location.shortName}
                </button>
                {showLocationSettings && (
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter games..."
                    aria-label="Filter games"
                    className="input"
                    style={{ width: 200, padding: '5px 12px', fontSize: '0.8rem', borderRadius: 999 }}
                  />
                )}
              </div>

              {/* Compact Floating Room & QR HUD */}
              <div className="nc-qr-hud">
                {qrDataUrl && (
                  <div className="nc-qr-box">
                    <img src={qrDataUrl} alt={`QR Code for room ${roomState.roomName || roomState.code}`} />
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.15rem',
                        fontWeight: 700,
                        color: '#FFFFFF',
                        letterSpacing: '-0.01em'
                      }}
                    >
                      {roomState.roomName || roomState.code}
                    </span>
                    <span
                      className="cg-tabular"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--muted)',
                        padding: '2px 8px',
                        borderRadius: 999,
                        background: 'rgba(255,255,255,0.08)'
                      }}
                    >
                      {roomState.code}
                    </span>
                    {roomState.hostRemote?.active && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '3px 9px',
                          borderRadius: 999,
                          background: 'rgba(255, 255, 255, 0.12)',
                          border: '1px solid rgba(255, 255, 255, 0.28)',
                          color: '#FFFFFF',
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}
                      >
                        📱 {roomState.hostRemote.hostName}
                        {roomState.hostRemote.aiProvider ? ` · ${roomState.hostRemote.aiProvider.toUpperCase()} AI` : ''}
                        <button
                          type="button"
                          onClick={() => send({ type: 'host_release_remote' })}
                          aria-label="Eject Host Remote"
                          title="Eject Host Remote"
                          style={{
                            marginLeft: 2,
                            background: 'transparent',
                            border: 'none',
                            color: '#FFFFFF',
                            cursor: 'pointer',
                            fontWeight: 800,
                            fontSize: '0.88rem',
                            lineHeight: 1,
                            padding: '0 2px'
                          }}
                        >
                          ×
                        </button>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => send({ type: 'toggle_room_lock' })}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: 'none',
                        cursor: 'pointer',
                        background: roomState.roomLocked ? 'var(--secondary-container)' : 'var(--surface-highest)',
                        color: roomState.roomLocked ? 'var(--on-secondary-container)' : 'var(--secondary)',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}
                      title="Toggle room lock"
                    >
                      {roomState.roomLocked ? <Lock size={11} /> : <Unlock size={11} />}
                      {roomState.roomLocked ? 'Locked' : 'Open'} · {roomState.players.length}{' '}
                      {roomState.players.length === 1 ? 'Player' : 'Players'}
                    </button>
                  </div>
                  <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                    Scan on phone to join · 3D Buzzers ready
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <a
                      href={joinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        color: 'var(--accent)',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        textDecoration: 'none'
                      }}
                    >
                      <Smartphone size={13} /> Open Phone Controller
                    </a>
                    <button
                      type="button"
                      onClick={toggleVoice}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--muted)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        padding: 0
                      }}
                    >
                      {voiceEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
                      {voiceEnabled ? 'Voice ON' : 'Muted'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Billboard Content + Inline Config Bar + CTAs */}
            <div className="nc-hero-content">
              <div>
                <h1 className="nc-hero-title">{selectedGameMeta.title}</h1>
                <div className="nc-hero-meta" style={{ marginTop: 6 }}>
                  <span style={{ color: 'var(--accent)' }}>98% Party Match</span>
                  <span style={{ color: 'var(--muted)' }}>·</span>
                  <span>2–100 Players</span>
                  <span style={{ color: 'var(--muted)' }}>·</span>
                  <span style={{ color: 'var(--secondary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Trophy size={14} />
                    {sessionLeader
                      ? `#1 ${sessionLeader.name} · ${sessionLeader.score} pts`
                      : 'Ready for Round 1'}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 5,
                      border: '1px solid var(--surface-bright)',
                      color: 'var(--muted)',
                      fontSize: '0.72rem'
                    }}
                  >
                    3D PHONE BUZZER
                  </span>
                </div>
                <p className="nc-hero-desc" style={{ marginTop: 6 }}>
                  {selectedGameMeta.desc}
                </p>
              </div>

              {/* Inline Round Configuration Bar */}
              {(supportsDeckConfig || supportsSourceOnly) && (
                <div className="nc-config-bar">
                  <div className="nc-seg-group" role="group" aria-label="Puzzle Source">
                    <button
                      type="button"
                      className={`nc-seg-btn ${sourceMode === 'available' ? 'is-active' : ''}`}
                      onClick={() => setSourceMode('available')}
                    >
                      Ready Deck
                    </button>
                    <button
                      type="button"
                      className={`nc-seg-btn ${sourceMode === 'dynamic_ai' ? 'is-active' : ''}`}
                      onClick={() => setSourceMode('dynamic_ai')}
                    >
                      AI Dynamic
                    </button>
                    <button
                      type="button"
                      className={`nc-seg-btn ${sourceMode === 'custom_prompt' ? 'is-active' : ''}`}
                      onClick={() => setSourceMode('custom_prompt')}
                    >
                      Custom Prompt
                    </button>
                  </div>

                  {supportsDeckConfig && sourceMode !== 'custom_prompt' && (
                    <>
                      {activeCategoryOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          className={`nc-chip ${selectedCategory === opt.id ? 'is-active' : ''}`}
                          onClick={() => setSelectedCategory(opt.id)}
                        >
                          {opt.emoji} {opt.label}
                        </button>
                      ))}
                    </>
                  )}

                  {supportsDeckConfig && (
                    <>
                      <span style={{ color: 'var(--muted)', padding: '0 4px' }}>|</span>
                      {PUZZLE_COUNT_PRESETS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`nc-chip ${puzzleCount === n ? 'is-active' : ''}`}
                          onClick={() => {
                            setPuzzleCount(n);
                            setPuzzleCountInput(String(n));
                          }}
                        >
                          {n} Rounds
                        </button>
                      ))}
                      <input
                        aria-label="Custom puzzle count"
                        type="number"
                        min={3}
                        max={30}
                        className="input"
                        style={{ width: 64, padding: '4px 8px', fontSize: '0.78rem', textAlign: 'center', borderRadius: 999 }}
                        value={puzzleCountInput}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setPuzzleCountInput(raw);
                          const parsed = Number(raw);
                          if (raw.trim() !== '' && Number.isFinite(parsed) && parsed >= 3 && parsed <= 30) {
                            setPuzzleCount(Math.round(parsed));
                          }
                        }}
                        onBlur={() => {
                          const clamped = clampPuzzleCount(puzzleCountInput);
                          setPuzzleCount(clamped);
                          setPuzzleCountInput(String(clamped));
                        }}
                      />
                    </>
                  )}

                  <button
                    type="button"
                    className="nc-chip"
                    onClick={() => setShowKeyInput((v) => !v)}
                    title="Optional Gemini API Key"
                  >
                    <KeyRound size={12} style={{ marginRight: 4 }} />
                    {sessionApiKey ? 'AI Key Set' : 'AI Key'}
                  </button>
                </div>
              )}

              {sourceMode === 'custom_prompt' && (supportsDeckConfig || supportsSourceOnly) && (
                <input
                  className="input"
                  style={{ maxWidth: 620, padding: '8px 14px', fontSize: '0.86rem' }}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Describe your custom topic (e.g. 90s Telugu hits, Marvel heroes, Disney songs, Space facts)..."
                  maxLength={220}
                />
              )}

              {showKeyInput && (
                <input
                  type="password"
                  className="input"
                  style={{ maxWidth: 480, padding: '7px 12px', fontSize: '0.82rem' }}
                  value={sessionApiKey}
                  onChange={(e) => setSessionApiKey(e.target.value)}
                  placeholder="Optional: Paste Gemini API Key for live open-ended AI (session memory only)"
                />
              )}

              {selectedGameId === 'tambola' && (
                <div className="nc-config-bar">
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--muted)' }}>
                    Tickets per Player (3×9 · 6 Prize Slots):
                  </span>
                  {[1, 2, 3].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      className={`nc-chip ${tambolaTicketsPerPlayer === cnt ? 'is-active' : ''}`}
                      onClick={() => setTambolaTicketsPerPlayer(cnt)}
                    >
                      🎫 {cnt} {cnt === 1 ? 'Ticket' : 'Tickets'}
                    </button>
                  ))}
                </div>
              )}

              {/* Primary CTAs */}
              <div className="nc-cta-row">
                <button type="button" className="nc-btn-play" onClick={handleStartSelectedGame}>
                  <Play size={18} fill="currentColor" /> Play Now
                </button>
                <button type="button" className="nc-btn-sec" onClick={handleGenerateAiAndStart}>
                  <Sparkles size={16} color="var(--accent)" /> Generate with AI
                </button>
                <button
                  type="button"
                  className="nc-btn-sec"
                  style={{ color: 'var(--secondary)' }}
                  onClick={onOpenClubs}
                >
                  <Trophy size={16} /> Session Leaderboard
                </button>
                <button type="button" className="nc-btn-sec" onClick={onOpenTreasurePrep}>
                  <Compass size={16} /> Treasure Prep
                </button>
              </div>
            </div>
          </section>

          {/* Bottom 5x2 Poster-Thumb Lineup Grid (All 10 Games on One TV Screen) */}
          <section className="nc-lineup" aria-label="Tonight's Lineup">
            <div className="nc-lineup-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem', margin: 0 }}>
                  Tonight&apos;s Lineup
                </h2>
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: 5,
                    background: 'var(--surface-hover)',
                    color: 'var(--accent)',
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    letterSpacing: '0.05em'
                  }}
                >
                  TOP {visibleCatalog.length} PARTY PICKS
                </span>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 600 }}>
                🔒 Starting locks room · 💡 Hints stay hidden until requested
              </span>
            </div>

            <div className="nc-poster-grid">
              {visibleCatalog.map((game, idx) => {
                const isSelected = selectedGameId === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    className={`nc-poster-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedGameId(game.id)}
                    aria-pressed={isSelected}
                  >
                    <img src={game.thumb} alt={game.title} />
                    <div className="nc-poster-scrim" />
                    <span className="nc-poster-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="nc-poster-tag">
                      {isSelected ? 'Selected' : game.emoji}
                    </span>
                    <div className="nc-poster-caption">
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: isSelected ? 'var(--accent)' : 'var(--secondary)'
                        }}
                      >
                        {game.badge}
                      </span>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          color: 'var(--ink)',
                          lineHeight: 1.2
                        }}
                      >
                        {game.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: DEDICATED FULL-SCREEN IN-GAME ARENA STAGE
  // ONLY the active game stage + Left (and Right if > 4 players) Score Rails!
  // =========================================================================
  const sortedPlayers = [...roomState.players].sort((a, b) => b.score - a.score);
  const useDualRails = sortedPlayers.length > 4;
  const splitIdx = useDualRails ? Math.ceil(sortedPlayers.length / 2) : sortedPlayers.length;
  const leftRailPlayers = sortedPlayers.slice(0, splitIdx);
  const rightRailPlayers = useDualRails ? sortedPlayers.slice(splitIdx) : [];

  const activeResponder = roomState.buzzer.entries[roomState.buzzer.activeResponderIndex] || null;
  const buzzIndexByPlayer = new Map<string, number>();
  roomState.buzzer.entries.forEach((entry, idx) => {
    buzzIndexByPlayer.set(entry.playerId, idx);
  });

  const renderPlayerCard = (player: Player) => {
    const buzzRank = buzzIndexByPlayer.get(player.id);
    const isActiveBuzzer =
      roomState.buzzer.status === 'resolved' && activeResponder?.playerId === player.id;
    const isQueuedBuzzer =
      roomState.buzzer.status === 'resolved' &&
      buzzRank !== undefined &&
      buzzRank > roomState.buzzer.activeResponderIndex;
    const buzzEntry = buzzRank !== undefined ? roomState.buzzer.entries[buzzRank] : null;

    return (
      <div
        key={player.id}
        className={`arena-player-card ${isActiveBuzzer ? 'buzzed-first' : ''} ${
          isQueuedBuzzer ? 'buzzed-queued' : ''
        }`}
      >
        <div className="arena-player-row">
          <div className="arena-player-identity">
            <PlayerAvatar
              name={player.name}
              avatar={player.avatar}
              avatarUrl={player.avatarUrl}
              size={36}
              highlighted={isActiveBuzzer}
            />
            <div style={{ minWidth: 0 }}>
              <div className="arena-player-name">{player.name}</div>
              <div className="arena-player-meta">
                {player.isTeam ? 'Team' : 'Player'}
                {!player.connected ? ' · Offline' : ''}
              </div>
            </div>
          </div>
          <div className="arena-player-score cg-tabular" aria-label={`${player.name} score ${player.score}`}>
            {player.score}
          </div>
        </div>

        {isActiveBuzzer && buzzEntry && (
          <>
            <div className="arena-buzz-badge first">
              <span>🔔 #{buzzRank! + 1} BUZZED!</span>
              <span>{buzzRank === 0 ? 'FIRST' : `+${buzzEntry.deltaMs}ms`}</span>
            </div>
            <div className="arena-player-actions">
              <button
                type="button"
                className="arena-mini-btn award"
                onClick={() => {
                  send({ type: 'award_points', playerId: player.id, delta: 100 });
                  playSuccessChime();
                }}
              >
                <Check size={12} /> +100
              </button>
              <button
                type="button"
                className="arena-mini-btn"
                onClick={() => send({ type: 'buzzer_pass_next' })}
                disabled={roomState.buzzer.activeResponderIndex + 1 >= roomState.buzzer.entries.length}
              >
                Pass
              </button>
              <button
                type="button"
                className="arena-mini-btn"
                onClick={() => send({ type: 'buzzer_arm' })}
                title="Re-arm buzzers"
              >
                <RotateCcw size={12} />
              </button>
            </div>
          </>
        )}

        {isQueuedBuzzer && buzzEntry && (
          <div className="arena-buzz-badge queued">
            <span>#{buzzRank! + 1} in queue</span>
            <span>+{buzzEntry.deltaMs}ms</span>
          </div>
        )}

        {roomState.activeGame === 'tambola' && (() => {
          const calledSet = new Set(roomState.tambola.calledNumbers);
          const primaryTicket = player.tambolaTickets?.[0] || player.tambolaTicket;
          if (!primaryTicket) return null;
          const allNums = primaryTicket.flat().filter((n): n is number => typeof n === 'number');
          const hits = allNums.filter((n) => calledSet.has(n)).length;
          const ticketCount = player.tambolaTickets?.length || 1;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: '#FFFFFF'
                }}
              >
                <span>
                  🎫 {ticketCount > 1 ? `${ticketCount} Tickets` : 'Ticket'}
                </span>
                <span className="cg-tabular">{hits} / 15 hit</span>
              </div>
              <div className="tambola-mini-grid" aria-hidden="true">
                {primaryTicket.flatMap((row, rIdx) =>
                  row.map((num, cIdx) => (
                    <span
                      key={`${rIdx}-${cIdx}`}
                      className={`tambola-mini-cell ${
                        num === null ? 'empty' : calledSet.has(num) ? 'hit' : ''
                      }`}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })()}

        {!isActiveBuzzer && roomState.activeGame !== 'tambola' && (
          <div className="arena-player-actions" style={{ opacity: 0.85 }}>
            <button
              type="button"
              className="arena-mini-btn"
              onClick={() => send({ type: 'award_points', playerId: player.id, delta: 50 })}
            >
              <Plus size={11} /> 50
            </button>
            <button
              type="button"
              className="arena-mini-btn"
              onClick={() => send({ type: 'award_points', playerId: player.id, delta: 100 })}
            >
              <Plus size={11} /> 100
            </button>
          </div>
        )}
      </div>
    );
  };

  // Helper to render top-right Exit + Voice controls cleanly inside Center Stage
  const renderStageTopActions = (counterText?: string) => (
    <div className="arena-stage-top-right">
      {counterText && <span className="arena-counter-pill cg-tabular">{counterText}</span>}
      <span
        className="arena-counter-pill"
        title={`Room Code: ${roomState.code}`}
        style={{
          fontWeight: 600,
          color: '#FFFFFF'
        }}
      >
        {roomState.roomName || roomState.code}
      </span>
      {roomState.hostRemote?.active && (
        <span
          className="arena-counter-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(255, 255, 255, 0.12)',
            border: '1px solid rgba(255, 255, 255, 0.28)',
            color: '#FFFFFF'
          }}
        >
          📱 {roomState.hostRemote.hostName}
          <button
            type="button"
            onClick={() => send({ type: 'host_release_remote' })}
            aria-label="Eject Host Remote"
            title="Eject Host Remote"
            style={{
              marginLeft: 2,
              background: 'transparent',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              fontWeight: 800,
              fontSize: '0.9rem',
              lineHeight: 1,
              padding: '0 2px'
            }}
          >
            ×
          </button>
        </span>
      )}
      <button
        type="button"
        className="arena-counter-pill"
        onClick={() => send({ type: 'toggle_room_lock' })}
        title={roomState.roomLocked ? 'Room is locked — click to unlock' : 'Room is open — click to lock'}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          cursor: 'pointer',
          border: '1px solid var(--surface-bright)',
          background: roomState.roomLocked ? 'var(--secondary-container)' : 'var(--surface-highest)',
          color: roomState.roomLocked ? 'var(--on-secondary-container)' : 'var(--secondary)'
        }}
      >
        {roomState.roomLocked ? <Lock size={13} /> : <Unlock size={13} />}
        {roomState.roomLocked ? 'Locked' : 'Open'}
      </button>
      <button
        type="button"
        className="btn"
        style={{ padding: '7px 11px' }}
        onClick={toggleVoice}
        aria-label={voiceEnabled ? 'Mute voice host' : 'Enable voice host'}
      >
        {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
      </button>
      <button
        type="button"
        className="btn"
        style={{ padding: '7px 14px', fontSize: '0.82rem' }}
        onClick={() => send({ type: 'select_game', gameId: 'lobby' })}
      >
        <ArrowLeft size={14} /> Lobby
      </button>
    </div>
  );

  // Determine Center Stage Content by Active Game
  const renderCenterStage = () => {
    // ------------------------------------------------------------------
    // 1. ICON & PICTURE PUZZLES / 2. WORD SCRAMBLES (Dedicated Puzzle Stage)
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'icon_puzzle' || roomState.activeGame === 'word_scramble') {
      const isIcon = roomState.activeGame === 'icon_puzzle';
      const deck = isIcon ? roomState.iconPuzzle : roomState.wordScramble;
      const item = deck.currentItem;
      const prevEvt = isIcon ? 'icon_prev' : 'scramble_prev';
      const nextEvt = isIcon ? 'icon_next' : 'scramble_next';
      const hintEvt = isIcon ? 'icon_toggle_hint' : 'scramble_toggle_hint';
      const revealEvt = isIcon ? 'icon_reveal' : 'scramble_reveal';

      return (
        <section className="arena-stage-card" aria-label={isIcon ? 'Icon Puzzle Stage' : 'Word Scramble Stage'}>
          <div className="arena-stage-top">
            <span
              className="arena-round-pill"
              style={{ background: theme.badgeBg, color: theme.badgeText }}
            >
              {isIcon ? '🧩' : '🔤'} {item?.roundTitle || (isIcon ? 'Icon & Picture Puzzle' : 'Word Scramble')}
            </span>
            {renderStageTopActions(`Card ${deck.index + 1} / ${Math.max(1, deck.totalItems)}`)}
          </div>

          <div className="arena-stage-body" key={item?.id || deck.index}>
            {item ? (
              <>
                <RebusRenderer item={item} accent={theme.accent} showHint={deck.showHint} revealed={deck.revealed} />

                {deck.solvedBy && (
                  <div
                    className="tag"
                    style={{
                      background: 'rgba(16, 185, 129, 0.16)',
                      border: '1px solid rgba(52, 211, 153, 0.45)',
                      color: '#6ee7b7',
                      fontSize: '1rem',
                      padding: '8px 18px'
                    }}
                  >
                    🏆 Solved by {deck.solvedBy}! (+100 pts)
                  </div>
                )}

                {deck.revealed && (
                  <div className="arena-answer-banner" role="status">
                    <div className="arena-answer-label">Answer</div>
                    <div className="arena-answer-text">{item.answer}</div>
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--muted)' }}>Loading puzzle deck...</p>
            )}
          </div>

          <div className="arena-stage-controls">
            <button type="button" className="btn btn-lg" onClick={() => send({ type: prevEvt })}>
              <ChevronLeft size={18} /> Prev
            </button>
            <button
              type="button"
              className={`btn btn-lg ${deck.showHint ? 'btn-amber' : ''}`}
              onClick={() => send({ type: hintEvt })}
            >
              <Lightbulb size={17} /> {deck.showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              type="button"
              className={`btn btn-lg ${deck.revealed ? 'btn-success' : 'btn-primary'}`}
              onClick={() => send({ type: revealEvt })}
            >
              {deck.revealed ? <EyeOff size={17} /> : <Eye size={17} />}
              {deck.revealed ? 'Hide Answer' : 'Reveal Answer'}
            </button>
            <button type="button" className="btn btn-lg" onClick={() => send({ type: nextEvt })}>
              Next Puzzle <ChevronRight size={18} />
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 3. AGE-ADAPTIVE GK & MATH
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'gk_math') {
      const gk = roomState.gkMath;
      const q = gk.question;
      const answerCount = Object.keys(gk.answers).length;

      return (
        <section className="arena-stage-card" aria-label="GK and Math Quiz Stage">
          <div className="arena-stage-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span
                className="arena-round-pill"
                style={{ background: theme.badgeBg, color: theme.badgeText }}
              >
                🌍 {q?.category || 'GK & Math'}
              </span>
              <div className="pill-select">
                {(['mixed', 'gk', 'math'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`pill-option ${gk.mode === m ? 'selected' : ''}`}
                    style={{ padding: '5px 11px', fontSize: '0.76rem' }}
                    onClick={() => send({ type: 'gk_mode', mode: m })}
                  >
                    {m === 'mixed' ? 'Mixed' : m === 'gk' ? 'GK Only' : 'Math Only'}
                  </button>
                ))}
              </div>
            </div>
            {renderStageTopActions(`Q#${gk.index + 1} · ${answerCount} answered`)}
          </div>

          <div className="arena-stage-body" key={q?.id || gk.index}>
            {q ? (
              <>
                <h2 className="gk-question-text">{q.question}</h2>

                <div className="gk-options-grid">
                  {q.options.map((opt, idx) => {
                    const isCorrect = gk.revealed && idx === q.correctIndex;
                    return (
                      <div key={idx} className={`gk-option-card ${isCorrect ? 'is-correct' : ''}`}>
                        <span className="gk-option-letter">{['A', 'B', 'C', 'D'][idx]}</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                {gk.showHint && q.hint && (
                  <div className="arena-hint-banner">💡 Hint: {q.hint}</div>
                )}

                {gk.revealed && q.didYouKnow && (
                  <div className="arena-answer-banner" style={{ maxWidth: 780 }}>
                    <div className="arena-answer-label">Did You Know?</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#d1fae5' }}>
                      {q.didYouKnow}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p style={{ color: 'var(--muted)' }}>Loading question...</p>
            )}
          </div>

          <div className="arena-stage-controls">
            <button type="button" className="btn btn-lg" onClick={() => send({ type: 'gk_prev' })}>
              <ChevronLeft size={18} /> Prev
            </button>
            <button
              type="button"
              className={`btn btn-lg ${gk.showHint ? 'btn-amber' : ''}`}
              onClick={() => send({ type: 'gk_toggle_hint' })}
            >
              <Lightbulb size={17} /> {gk.showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => send({ type: 'gk_reveal' })}
            >
              <Eye size={17} /> Reveal Answer
            </button>
            <button type="button" className="btn btn-lg" onClick={() => send({ type: 'gk_next' })}>
              Next Question <ChevronRight size={18} />
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 4. UNIVERSAL 3D MILLISECOND BUZZER
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'buzzer') {
      const bz = roomState.buzzer;
      return (
        <section className="arena-stage-card" aria-label="Universal Buzzer Stage">
          <div className="arena-stage-top">
            <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🚨 Universal Millisecond Buzzer
            </span>
            {renderStageTopActions(
              bz.status === 'armed'
                ? 'LIVE · ARMED'
                : bz.status === 'resolved'
                  ? `${bz.entries.length} Buzzed`
                  : 'LOCKED'
            )}
          </div>

          <div className="arena-stage-body">
            <h2 className="gk-question-text">{bz.questionLabel}</h2>

            {bz.status === 'resolved' && activeResponder ? (
              <div className="arena-answer-banner">
                <div className="arena-answer-label">First Buzzer</div>
                <div className="arena-answer-text">
                  {activeResponder.avatar} {activeResponder.playerName}
                </div>
                <div style={{ marginTop: 6, fontWeight: 700, color: '#6ee7b7' }}>
                  {bz.activeResponderIndex === 0
                    ? 'Fastest reaction (+0ms)'
                    : `Runner-up (+${activeResponder.deltaMs}ms)`}
                </div>
              </div>
            ) : (
              <ArcadeBuzzer3D
                variant={bz.status === 'armed' ? 'armed' : 'locked'}
                headline={bz.status === 'armed' ? 'BUZZERS LIVE' : 'STANDBY'}
                sublabel={
                  bz.status === 'armed'
                    ? 'Waiting for first phone buzz...'
                    : 'Press Arm Buzzers to open round'
                }
                ledReadout={bz.status === 'armed' ? 'NTP SYNC ACTIVE · ±1ms' : 'LOCKED BY HOST'}
                onPress={() =>
                  send(
                    bz.status === 'armed'
                      ? { type: 'buzzer_lock' }
                      : { type: 'buzzer_arm', questionLabel: buzzerQuestionInput }
                  )
                }
              />
            )}

            <input
              className="input"
              style={{ maxWidth: 520, textAlign: 'center' }}
              value={buzzerQuestionInput}
              onChange={(e) => setBuzzerQuestionInput(e.target.value)}
              placeholder="Optional prompt shown on TV & phones..."
            />
          </div>

          <div className="arena-stage-controls">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => send({ type: 'buzzer_arm', questionLabel: buzzerQuestionInput })}
            >
              <Bell size={18} /> Arm Buzzers
            </button>
            <button
              type="button"
              className="btn btn-lg"
              onClick={() => send({ type: 'buzzer_lock' })}
            >
              <Lock size={17} /> Lock
            </button>
            <button
              type="button"
              className="btn btn-lg"
              disabled={bz.activeResponderIndex + 1 >= bz.entries.length}
              onClick={() => send({ type: 'buzzer_pass_next' })}
            >
              <SkipForward size={17} /> Pass to Next
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 5. 90-BALL BINGO / TAMBOLA (Board + 6 Prize Slots + Player Tickets)
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'tambola') {
      const tb = roomState.tambola;
      const calledSet = new Set(tb.calledNumbers);
      const claimSlots = [
        { key: 'early5' as const, label: '⭐ Early 5' },
        { key: 'corners' as const, label: '📐 4 Corners' },
        { key: 'topLine' as const, label: '1️⃣ Top Line' },
        { key: 'middleLine' as const, label: '2️⃣ Middle Line' },
        { key: 'bottomLine' as const, label: '3️⃣ Bottom Line' },
        { key: 'fullHouse' as const, label: '👑 Full House' }
      ];

      return (
        <section className="arena-stage-card" aria-label="Bingo and Tambola Stage">
          <div className="arena-stage-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
                🎱 {location.bingoTitle}
              </span>
              <div className="pill-select">
                <button
                  type="button"
                  className={`pill-option ${tambolaViewMode === 'board' ? 'selected' : ''}`}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  onClick={() => setTambolaViewMode('board')}
                >
                  🎱 1–90 Board
                </button>
                <button
                  type="button"
                  className={`pill-option ${tambolaViewMode === 'tickets' ? 'selected' : ''}`}
                  style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  onClick={() => setTambolaViewMode('tickets')}
                >
                  🎫 Player Tickets ({roomState.players.length})
                </button>
              </div>
            </div>
            {renderStageTopActions(`${tb.calledNumbers.length} / 90 Called`)}
          </div>

          <div className="arena-stage-body" style={{ gap: 14, padding: '12px 6px' }}>
            {/* Top Current Number Ball + Caller Announcement */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap', justifyContent: 'center' }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentSecondary})`,
                  color: 'var(--on-accent)',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: '3rem',
                  fontWeight: 700,
                  boxShadow: '0 14px 30px rgba(37, 99, 235, 0.28)'
                }}
              >
                {tb.currentNumber ?? '—'}
              </div>
              <div style={{ textAlign: 'left', maxWidth: 440 }}>
                <div className="label" style={{ marginBottom: 2 }}>Caller Announcement</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--ink)' }}>
                  {tb.currentNumber
                    ? TAMBOLA_RHYMES[tb.currentNumber] || `Number ${tb.currentNumber}!`
                    : theme.bingoGreeting}
                </div>
                {tb.lastBanner && (
                  <div style={{ marginTop: 4, color: '#6ee7b7', fontWeight: 800 }}>{tb.lastBanner}</div>
                )}
              </div>
            </div>

            {/* 6 Live Prize Claim Slots */}
            <div className="tambola-claims-grid" aria-label="Prize Claim Slots">
              {claimSlots.map((slot) => {
                const winner = tb.claims[slot.key];
                return (
                  <div key={slot.key} className={`tambola-claim-slot ${winner ? 'is-won' : ''}`}>
                    <span className="tambola-claim-slot-title">{slot.label}</span>
                    <span className="tambola-claim-slot-status">
                      {winner ? `🏆 ${winner}` : 'Open Slot'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Main Area: 1-90 Calling Board OR Full Player Tickets & Slots Gallery */}
            {tambolaViewMode === 'board' ? (
              <div className="tambola-board">
                {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => (
                  <div
                    key={n}
                    className={`tambola-cell ${calledSet.has(n) ? 'called' : ''} ${
                      tb.currentNumber === n ? 'current' : ''
                    }`}
                  >
                    {n}
                  </div>
                ))}
              </div>
            ) : (
              <div className="tambola-tv-tickets-grid">
                {roomState.players.length === 0 ? (
                  <div style={{ padding: 28, color: 'var(--muted)', fontWeight: 700 }}>
                    No players joined yet — return to Lobby so players can scan the QR code to get their 3×9 tickets!
                  </div>
                ) : (
                  roomState.players.map((player) => {
                    const pTickets =
                      Array.isArray(player.tambolaTickets) && player.tambolaTickets.length > 0
                        ? player.tambolaTickets
                        : player.tambolaTicket
                          ? [player.tambolaTicket]
                          : [];
                    return pTickets.map((ticket, tIdx) => {
                      const nums = ticket.flat().filter((n): n is number => typeof n === 'number');
                      const matched = nums.filter((n) => calledSet.has(n)).length;
                      return (
                        <div key={`${player.id}-${tIdx}`} className="tambola-ticket-card">
                          <div className="tambola-ticket-header">
                            <span>
                              {player.avatar} {player.name}
                              {pTickets.length > 1 ? ` · Ticket #${tIdx + 1}` : ''}
                            </span>
                            <span style={{ color: '#6ee7b7' }}>{matched} / 15 Matched</span>
                          </div>
                          <div className="tambola-ticket">
                            {ticket.flatMap((row, rIdx) =>
                              row.map((num, cIdx) => {
                                if (num === null) {
                                  return (
                                    <div
                                      key={`${rIdx}-${cIdx}`}
                                      className="tambola-ticket-cell empty"
                                      aria-hidden="true"
                                    />
                                  );
                                }
                                const hit = calledSet.has(num);
                                return (
                                  <div
                                    key={`${rIdx}-${cIdx}`}
                                    className={`tambola-ticket-cell ${hit ? 'marked' : ''}`}
                                    style={{ cursor: 'default' }}
                                  >
                                    {num}
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    });
                  })
                )}
              </div>
            )}
          </div>

          <div className="arena-stage-controls">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => send({ type: 'tambola_draw' })}
            >
              <Sparkles size={18} /> Draw Next Number
            </button>
            <button
              type="button"
              className={`btn btn-lg ${tb.autoCall ? 'btn-amber' : ''}`}
              onClick={() => send({ type: 'tambola_toggle_auto' })}
            >
              {tb.autoCall ? 'Pause Auto-Call' : 'Auto-Call (5s)'}
            </button>
            <button
              type="button"
              className="btn btn-lg"
              onClick={() =>
                setTambolaViewMode((m) => (m === 'board' ? 'tickets' : 'board'))
              }
            >
              {tambolaViewMode === 'board' ? '🎫 Show Player Tickets' : '🎱 Show 1–90 Board'}
            </button>
            <button
              type="button"
              className="btn btn-lg"
              onClick={() =>
                send({
                  type: 'tambola_reset',
                  ticketsPerPlayer: roomState.tambola.ticketsPerPlayer || tambolaTicketsPerPlayer
                })
              }
            >
              <RotateCcw size={17} /> Deal Fresh Tickets
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 6. MEMORY PATTERN CLASH
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'memory') {
      const mem = roomState.memory;
      const showPattern = mem.phase === 'memorize' || mem.phase === 'reveal';
      return (
        <section className="arena-stage-card" aria-label="Memory Pattern Stage">
          <div className="arena-stage-top">
            <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🧠 Memory Pattern Clash
            </span>
            {renderStageTopActions(`Round ${mem.round} · ${mem.phase.toUpperCase()}`)}
          </div>

          <div className="arena-stage-body">
            <h2 className="gk-question-text" style={{ fontSize: '1.6rem' }}>
              {mem.phase === 'memorize'
                ? 'Memorize the glowing pattern!'
                : mem.phase === 'recall'
                  ? 'Recreate the pattern on your phone now!'
                  : 'Pattern Revealed!'}
            </h2>
            <div
              className="memory-grid"
              style={{ gridTemplateColumns: `repeat(${mem.gridSize}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: mem.gridSize * mem.gridSize }, (_, idx) => (
                <div
                  key={idx}
                  className={`memory-tile ${showPattern && mem.pattern.includes(idx) ? 'lit' : ''}`}
                />
              ))}
            </div>
          </div>

          <div className="arena-stage-controls">
            {[3, 4, 5].map((sz) => (
              <button
                key={sz}
                type="button"
                className={`pill-option ${memorySize === sz ? 'selected' : ''}`}
                onClick={() => setMemorySize(sz)}
              >
                {sz}×{sz} Grid
              </button>
            ))}
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => send({ type: 'memory_start', gridSize: memorySize })}
            >
              <Play size={17} /> Flash New Pattern
            </button>
            <button
              type="button"
              className="btn btn-lg"
              onClick={() => send({ type: 'memory_reveal' })}
            >
              <Eye size={17} /> Reveal
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 7. WORD RUSH ARENA
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'word_rush') {
      const wr = roomState.wordRush;
      return (
        <section className="arena-stage-card" aria-label="Word Rush Stage">
          <div className="arena-stage-top">
            <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              ⚡ Word Rush · 45s Sprint
            </span>
            {renderStageTopActions(wr.active ? `${wordRushSecLeft}s LEFT` : 'READY')}
          </div>

          <div className="arena-stage-body">
            <div
              role="timer"
              aria-live="off"
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
                color: wr.active && wordRushSecLeft <= 10 ? '#fca5a5' : 'var(--accent)',
                padding: '6px 20px',
                borderRadius: 999,
                background: wr.active && wordRushSecLeft <= 10 ? 'rgba(185, 28, 28, 0.25)' : 'var(--surface-highest)',
                border: `1px solid ${wr.active && wordRushSecLeft <= 10 ? 'rgba(248, 113, 113, 0.55)' : 'var(--surface-bright)'}`
              }}
            >
              ⏱ {wr.active ? `${wordRushSecLeft}s` : '45s'}
            </div>
            <div className="rebus-stage" style={{ ['--tile-count' as string]: Math.max(4, wr.letters.length) }}>
              <div className="scramble-tiles">
                {wr.letters.map((ch, idx) => (
                  <span key={idx} className="scramble-tile" style={{ ['--tile-accent' as string]: theme.accent }}>
                    {ch}
                  </span>
                ))}
              </div>
            </div>
            {wr.showHint && <div className="arena-hint-banner">💡 Hint: {wr.themeHint}</div>}
          </div>

          <div className="arena-stage-controls">
            <button
              type="button"
              className={`btn btn-lg ${wr.showHint ? 'btn-amber' : ''}`}
              onClick={() => send({ type: 'word_rush_toggle_hint' })}
            >
              <Lightbulb size={17} /> {wr.showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => {
                setWordRushIndex((prev) => prev + 1);
                send({ type: 'word_rush_start' });
              }}
            >
              <Play size={17} /> Start 45s Sprint
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 8. VAULT BREAKERS (CO-OP)
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'vault') {
      const v = roomState.vault;
      return (
        <section className="arena-stage-card" aria-label="Vault Breakers Stage">
          <div className="arena-stage-top">
            <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🔐 {v.missionTitle}
            </span>
            {renderStageTopActions(v.unlocked ? 'UNLOCKED!' : `${v.attempts} tries`)}
          </div>

          <div className="arena-stage-body">
            <p className="gk-question-text" style={{ fontSize: '1.45rem' }}>
              {v.story}
            </p>
            <div className="vault-dials">
              {v.dials.map((d, i) => (
                <div key={i} className="vault-dial" style={{ borderColor: v.unlocked ? '#10b981' : undefined }}>
                  {d}
                </div>
              ))}
            </div>
            {v.unlocked && (
              <div className="arena-answer-banner">
                <div className="arena-answer-label">Vault Cracked Together!</div>
                <div className="arena-answer-text">CODE {v.targetCode} · +200 PTS ALL</div>
              </div>
            )}
          </div>

          <div className="arena-stage-controls">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => send({ type: 'vault_reset' })}>
              <RotateCcw size={17} /> New Vault Mission
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 9. MILLISECOND REFLEX DUEL
    // ------------------------------------------------------------------
    if (roomState.activeGame === 'reflex') {
      const rx = roomState.reflex;
      return (
        <section className="arena-stage-card" aria-label="Reflex Duel Stage">
          <div className="arena-stage-top">
            <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              ⏱️ Millisecond Reflex Duel
            </span>
            {renderStageTopActions(rx.phase.toUpperCase())}
          </div>

          <div className="arena-stage-body">
            <div
              style={{
                width: 'min(540px, 100%)',
                padding: '44px 28px',
                borderRadius: 28,
                background:
                  rx.phase === 'go'
                    ? '#FFFFFF'
                    : rx.phase === 'fakeout'
                      ? 'rgba(255, 69, 58, 0.18)'
                      : rx.phase === 'waiting'
                        ? 'rgba(255, 255, 255, 0.10)'
                        : '#16181F',
                color:
                  rx.phase === 'go'
                    ? '#0A0B0F'
                    : rx.phase === 'fakeout'
                      ? '#FF6B6B'
                      : '#FFFFFF',
                border:
                  rx.phase === 'go'
                    ? 'none'
                    : rx.phase === 'fakeout'
                      ? '1px solid rgba(255, 69, 58, 0.55)'
                      : '1px solid rgba(255, 255, 255, 0.14)',
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2rem, 4.5vw, 3.2rem)',
                fontWeight: 700,
                boxShadow: rx.phase === 'go' ? '0 0 60px rgba(255, 255, 255, 0.35)' : 'var(--shadow-lg)'
              }}
            >
              {rx.phase === 'go'
                ? 'FLASH! TAP NOW!'
                : rx.phase === 'fakeout'
                  ? rx.fakeoutLabel || 'FAKE-OUT! DON’T TAP!'
                  : rx.phase === 'waiting'
                    ? 'WAIT FOR THE FLASH...'
                    : 'Ready to Test Reflexes?'}
            </div>

            {rx.results.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                {rx.results.slice(0, 6).map((r, idx) => (
                  <span key={r.playerId} className="tag cg-tabular" style={{ fontSize: '0.92rem', padding: '8px 14px' }}>
                    {r.falseStart ? `❌ ${r.playerName} (False Start)` : `#${idx + 1} ${r.playerName} · ${r.reactionMs}ms`}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="arena-stage-controls">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => send({ type: 'reflex_start' })}>
              <Zap size={18} /> Launch Reflex Round
            </button>
          </div>
        </section>
      );
    }

    // ------------------------------------------------------------------
    // 10. AI TREASURE HUNT LIVE
    // ------------------------------------------------------------------
    const tr = roomState.treasure;
    return (
      <section className="arena-stage-card" aria-label="Treasure Hunt Stage">
        <div className="arena-stage-top">
          <span className="arena-round-pill" style={{ background: theme.badgeBg, color: theme.badgeText }}>
            🗺️ {tr.title}
          </span>
          {renderStageTopActions(`${tr.clues.length} Stops`)}
        </div>

        <div className="arena-stage-body">
          {tr.winnerName ? (
            <div className="arena-answer-banner">
              <div className="arena-answer-label">Treasure Hunt Champion</div>
              <div className="arena-answer-text">🏆 {tr.winnerName}!</div>
            </div>
          ) : (
            <h2 className="gk-question-text" style={{ fontSize: '1.7rem' }}>
              Teams are racing across {tr.clues.length} real-world hiding spots!
            </h2>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 640 }}>
            {roomState.players.map((p) => (
              <div key={p.id} className="lobby-roster-item">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, fontWeight: 700 }}>
                  <PlayerAvatar name={p.name} avatar={p.avatar} avatarUrl={p.avatarUrl} size={30} />
                  {p.name}
                </span>
                <span className="tag cg-tabular">
                  Stop {Math.min(tr.clues.length, p.treasureStep || 0)} / {tr.clues.length}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="arena-stage-controls">
          <button type="button" className="btn btn-primary btn-lg" onClick={onOpenTreasurePrep}>
            <Compass size={17} /> Edit Clues & Print Slips
          </button>
        </div>
      </section>
    );
  };

  return (
    <div className="arena-viewport">
      {reconnectBanner}
      <div style={{ padding: '0 0 12px' }}>
        <WooplioTVHeader
          subtitle={TV_GAME_LABELS[roomState.activeGame] || 'Live Party'}
          onBrandClick={() => send({ type: 'select_game', gameId: 'lobby' })}
          rightSlot={
            <>
              {sortedPlayers.slice(0, 3).map((p) => (
                <div key={p.id} className="cg-tv-score-pill">
                  <PlayerAvatar name={p.name} avatar={p.avatar} avatarUrl={p.avatarUrl} size={22} />
                  <span>{p.name}</span>
                  <span className="cg-tv-score-pill__pts cg-tabular">{p.score}</span>
                </div>
              ))}
              <div className="cg-tv-room-pill">
                <span>{roomState.roomName || roomState.code}</span>
              </div>
            </>
          }
        />
      </div>
      <div className={`arena-grid ${useDualRails ? 'has-right-rail' : ''}`}>
        {/* LEFT PLAYERS / TEAMS SCORE RAIL */}
        <aside className="arena-rail" aria-label="Players and Scores">
          <div className="arena-rail-title">
            <span>Players ({sortedPlayers.length})</span>
            <span>Pts</span>
          </div>
          {leftRailPlayers.length === 0 ? (
            <div style={{ padding: 14, fontSize: '0.82rem', color: 'var(--muted)', textAlign: 'center' }}>
              No players joined yet. Return to Lobby to let players scan QR.
            </div>
          ) : (
            leftRailPlayers.map(renderPlayerCard)
          )}
        </aside>

        {/* GIANT CENTERED PUZZLE / GAME STAGE */}
        {renderCenterStage()}

        {/* RIGHT PLAYERS / TEAMS SCORE RAIL (Automatically shown when players > 4) */}
        {useDualRails && (
          <aside className="arena-rail" aria-label="More Players and Scores">
            <div className="arena-rail-title">
              <span>More Players</span>
              <span>Pts</span>
            </div>
            {rightRailPlayers.map(renderPlayerCard)}
          </aside>
        )}
      </div>
    </div>
  );
}
