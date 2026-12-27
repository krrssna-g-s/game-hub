import { useEffect, useMemo, useState } from 'react';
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
  KeyRound,
  Lightbulb,
  Lock,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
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
import { playBuzzerSound, playSuccessChime, speakHostLine } from '../utils/sound';
import type { SocketEvent } from '../hooks/useGameSocket';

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

interface Props {
  roomState: RoomState;
  lastEvent: SocketEvent | null;
  send: (payload: Record<string, unknown>) => void;
  onOpenScheduler: () => void;
  onOpenTreasurePrep: () => void;
  onOpenClubs: () => void;
}

export function TVHostView({
  roomState,
  lastEvent,
  send,
  onOpenScheduler,
  onOpenTreasurePrep,
  onOpenClubs
}: Props) {
  const theme = THEMES[roomState.themeId] || THEMES.studio;
  const location = LOCATIONS[roomState.locationId || 'us'] || LOCATIONS.us;

  // Lobby pre-game setup state
  const [selectedGameId, setSelectedGameId] = useState<GameId>('icon_puzzle');
  const [sourceMode, setSourceMode] = useState<ContentSourceMode>('available');
  const [selectedCategory, setSelectedCategory] = useState<string>('hollywood');
  const [puzzleCount, setPuzzleCount] = useState<number>(10);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);
  const [sessionApiKey, setSessionApiKey] = useState<string>('');

  // Shared TV state
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [buzzerQuestionInput, setBuzzerQuestionInput] = useState<string>('Buzz in as soon as you know!');
  const [autoCallTambola, setAutoCallTambola] = useState<boolean>(false);
  const [tambolaTicketsPerPlayer, setTambolaTicketsPerPlayer] = useState<number>(1);
  const [tambolaViewMode, setTambolaViewMode] = useState<'board' | 'tickets'>('board');
  const [memorySize, setMemorySize] = useState<number>(3);
  const [wordRushIndex, setWordRushIndex] = useState<number>(0);

  const joinUrl = useMemo(() => {
    return `${window.location.origin}/play?room=${encodeURIComponent(roomState.code)}`;
  }, [roomState.code]);

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [joinUrl]);

  // Reset sensible default category when host switches selected game in Lobby
  useEffect(() => {
    if (selectedGameId === 'icon_puzzle' || selectedGameId === 'word_scramble') {
      if (!ICON_PACK_OPTIONS.some((o) => o.id === selectedCategory) && !SCRAMBLE_PACK_OPTIONS.some((o) => o.id === selectedCategory)) {
        setSelectedCategory('hollywood');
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
      if (voiceEnabled && typeof lastEvent.winnerName === 'string') {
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
        colors: theme.confettiColors
      });
    } else if (lastEvent.kind === 'tambola_number' && typeof lastEvent.number === 'number') {
      const num = lastEvent.number;
      if (voiceEnabled) {
        const rhyme = TAMBOLA_RHYMES[num];
        speakHostLine(rhyme || `Number ${num}`);
      }
    }
  }, [lastEvent, theme.confettiColors, voiceEnabled]);

  // Auto-call Bingo/Tambola interval
  useEffect(() => {
    if (!autoCallTambola || roomState.activeGame !== 'tambola') return;
    const id = setInterval(() => {
      send({ type: 'tambola_draw' });
    }, 5200);
    return () => clearInterval(id);
  }, [autoCallTambola, roomState.activeGame, send]);

  const gameCatalog = useMemo(
    () => [
      {
        id: 'icon_puzzle' as GameId,
        emoji: '🧩',
        title: 'Icon & Picture Puzzles',
        badge: 'Movies · Icons · Rebus',
        desc: 'Guess Hollywood, Disney, Bollywood, Telugu, Tamil movies, actors & visual wordplay from big icons.'
      },
      {
        id: 'word_scramble' as GameId,
        emoji: '🔤',
        title: 'Word Scrambles',
        badge: '3D Letter Tiles',
        desc: 'Unscramble crisp 3D letter tiles across movies, stars, characters, holidays, and kids favorites.'
      },
      {
        id: 'gk_math' as GameId,
        emoji: '🌍',
        title: 'Age-Adaptive GK & Math',
        badge: 'Regional · Math · Trivia',
        desc: 'Location-aware Geography, History, Civics & exact Math calibrated for Kids, Teens & Adults.'
      },
      {
        id: 'buzzer' as GameId,
        emoji: '🚨',
        title: 'Universal 3D Buzzer',
        badge: 'Millisecond Fair',
        desc: 'Open-ended studio buzzer stage for music quizzes, movie trivia & live group host games.'
      },
      {
        id: 'tambola' as GameId,
        emoji: '🎱',
        title: location.bingoTitle,
        badge: 'Classic · Up to 100',
        desc: 'Big 1–90 board + voice caller rhymes + automatic digital tickets & verified claims on every phone.'
      },
      {
        id: 'memory' as GameId,
        emoji: '🧠',
        title: 'Memory Pattern Clash',
        badge: 'Zero Typing · Visual',
        desc: 'Flash a pattern on TV — players recreate it on phones. Fastest exact recall takes the crown!'
      },
      {
        id: 'word_rush' as GameId,
        emoji: '⚡',
        title: 'Word Rush Arena',
        badge: '45s Word Sprint',
        desc: 'Shared 9-letter rack on screen — race against the clock to forge as many words as possible!'
      },
      {
        id: 'vault' as GameId,
        emoji: '🔐',
        title: 'Vault Breakers (Co-op)',
        badge: 'Team Escape Room',
        desc: 'Every phone gets a different secret clue — collaborate aloud to crack the 4-digit vault!'
      },
      {
        id: 'reflex' as GameId,
        emoji: '⏱️',
        title: 'Millisecond Reflex Duel',
        badge: 'Fastest Fingers',
        desc: 'High-tension WAIT… FAKE-OUT… GO! reaction challenge measured down to the exact millisecond.'
      },
      {
        id: 'treasure' as GameId,
        emoji: '🗺️',
        title: 'AI Treasure Hunt Live',
        badge: 'Real-World Hybrid',
        desc: 'Generate hiding-spot clues for your home or venue and track teams live as they enter unlock codes.'
      }
    ],
    [location.bingoTitle]
  );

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
    send({
      type: 'start_game',
      gameId: selectedGameId,
      sourceMode,
      packOrCategory: selectedCategory,
      promptText: customPrompt.trim(),
      puzzleCount: Math.max(3, Math.min(30, Number(puzzleCount) || 10)),
      ticketsPerPlayer: tambolaTicketsPerPlayer,
      apiKey: sessionApiKey.trim(),
      shuffle: true
    });
  };

  // =========================================================================
  // SCREEN 1: GAME SELECTION & ROUND SETUP LOBBY
  // =========================================================================
  if (roomState.activeGame === 'lobby') {
    return (
      <div className="lobby-shell">
        {/* Top Clean Location + Light Aesthetic Bar */}
        <div className="lobby-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="label" style={{ margin: 0 }}>
              Location:
            </span>
            <div className="pill-select">
              {LOCATION_LIST.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  className={`pill-option ${roomState.locationId === loc.id ? 'selected' : ''}`}
                  style={{ padding: '6px 11px', fontSize: '0.8rem' }}
                  onClick={() => send({ type: 'set_location', locationId: loc.id as LocationId })}
                >
                  {loc.flag} {loc.shortName}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              aria-label="Theme Palette"
              className="input"
              style={{ width: 'auto', padding: '7px 12px', fontSize: '0.82rem', borderRadius: 999 }}
              value={roomState.themeId}
              onChange={(e) => send({ type: 'set_theme', themeId: e.target.value as ThemeId })}
            >
              {THEME_LIST.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.emoji} {t.shortName}
                </option>
              ))}
            </select>
            <button type="button" className="btn" onClick={onOpenScheduler}>
              <CalendarClock size={15} /> Schedule 24–48h Invite
            </button>
            <button type="button" className="btn" onClick={onOpenTreasurePrep}>
              <Compass size={15} /> Treasure Prep
            </button>
            <button type="button" className="btn" onClick={onOpenClubs}>
              <Trophy size={15} /> Clubs & Records
            </button>
          </div>
        </div>

        {/* Main 2-Column Lobby Grid: Game Selector + Pre-Game Config | QR & Connected Players */}
        <div className="lobby-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Step 1: Choose a Game */}
            <div className="glass-card">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  marginBottom: 14,
                  flexWrap: 'wrap'
                }}
              >
                <div>
                  <div className="label" style={{ marginBottom: 2 }}>
                    Step 1 · Select a Game
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', margin: 0 }}>
                    Choose Tonight’s Challenge
                  </h2>
                </div>
                <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
                  {location.flag} {location.name}
                </span>
              </div>

              <div className="game-catalog-grid">
                {gameCatalog.map((game) => {
                  const isSelected = selectedGameId === game.id;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      className={`game-select-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedGameId(game.id)}
                      aria-pressed={isSelected}
                    >
                      <div className="game-select-card-top">
                        <span className="game-select-emoji">{game.emoji}</span>
                        <span
                          className="tag"
                          style={{
                            fontSize: '0.7rem',
                            background: isSelected ? theme.badgeBg : 'var(--surface-subtle)',
                            color: isSelected ? theme.badgeText : 'var(--muted)'
                          }}
                        >
                          {game.badge}
                        </span>
                      </div>
                      <h3>{game.title}</h3>
                      <p>{game.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Configure Round & Start Game */}
            <div className="setup-dock">
              <div className="setup-dock-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    className="game-select-emoji"
                    style={{
                      width: 52,
                      height: 52,
                      fontSize: '1.8rem',
                      background: theme.badgeBg
                    }}
                  >
                    {selectedGameMeta.emoji}
                  </div>
                  <div>
                    <div className="label" style={{ marginBottom: 2 }}>
                      Step 2 · Configure & Launch
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', margin: 0 }}>
                      {selectedGameMeta.title}
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-xl"
                  onClick={handleStartSelectedGame}
                >
                  <Play size={20} fill="currentColor" /> Start Game
                </button>
              </div>

              {(supportsDeckConfig || supportsSourceOnly) && (
                <>
                  {/* Source Mode: Available / Dynamic AI / Custom Prompt */}
                  <div className="setup-section-row">
                    <div className="label" style={{ marginBottom: 0 }}>
                      Puzzle Source
                    </div>
                    <div className="pill-select">
                      <button
                        type="button"
                        className={`pill-option ${sourceMode === 'available' ? 'selected' : ''}`}
                        onClick={() => setSourceMode('available')}
                      >
                        <BookOpen size={14} /> 1. Start with Available
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${sourceMode === 'dynamic_ai' ? 'selected' : ''}`}
                        onClick={() => setSourceMode('dynamic_ai')}
                      >
                        <Sparkles size={14} /> 2. Generate Dynamic with AI
                      </button>
                      <button
                        type="button"
                        className={`pill-option ${sourceMode === 'custom_prompt' ? 'selected' : ''}`}
                        onClick={() => setSourceMode('custom_prompt')}
                      >
                        <Wand2 size={14} /> 3. Custom Prompt
                      </button>
                      <button
                        type="button"
                        className="pill-option"
                        onClick={() => setShowKeyInput((v) => !v)}
                        title="Optional Gemini API key for live open-ended LLM generation"
                      >
                        <KeyRound size={14} /> {sessionApiKey ? 'Gemini Key Ready' : 'Optional AI Key'}
                      </button>
                    </div>
                  </div>

                  {/* Category Picker (Hollywood, Disney, Bollywood, Telugu, Tamil, Actors, Characters, etc.) */}
                  {supportsDeckConfig && sourceMode !== 'custom_prompt' && (
                    <div className="setup-section-row">
                      <div className="label" style={{ marginBottom: 0 }}>
                        Category / Cinema & Theme Pack
                      </div>
                      <div className="pill-select">
                        {activeCategoryOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            className={`pill-option ${selectedCategory === opt.id ? 'selected' : ''}`}
                            onClick={() => setSelectedCategory(opt.id)}
                          >
                            {opt.emoji} {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Custom Prompt Input */}
                  {sourceMode === 'custom_prompt' && (
                    <div className="setup-section-row">
                      <div className="label" style={{ marginBottom: 0 }}>
                        Describe Your Custom Topic
                      </div>
                      <input
                        className="input"
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="e.g., 90s Telugu hit movies, Marvel superheroes, Disney songs, Cricket legends, or Space facts..."
                        maxLength={220}
                      />
                    </div>
                  )}

                  {/* Host-Controlled Number of Puzzles Per Round */}
                  {supportsDeckConfig && (
                    <div className="setup-section-row">
                      <div className="label" style={{ marginBottom: 0 }}>
                        Number of Puzzles This Round
                      </div>
                      <div className="count-chip-row">
                        {PUZZLE_COUNT_PRESETS.map((n) => (
                          <button
                            key={n}
                            type="button"
                            className={`pill-option ${puzzleCount === n ? 'selected' : ''}`}
                            onClick={() => setPuzzleCount(n)}
                          >
                            {n} Puzzles
                          </button>
                        ))}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 4 }}>
                          <label
                            htmlFor="custom-puzzle-count"
                            style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--muted)' }}
                          >
                            Custom:
                          </label>
                          <input
                            id="custom-puzzle-count"
                            type="number"
                            min={3}
                            max={30}
                            className="input"
                            style={{ width: 82, padding: '7px 10px', textAlign: 'center' }}
                            value={puzzleCount}
                            onChange={(e) =>
                              setPuzzleCount(Math.max(3, Math.min(30, Number(e.target.value) || 10)))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {showKeyInput && (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="password"
                        className="input"
                        style={{ flex: '1 1 280px' }}
                        value={sessionApiKey}
                        onChange={(e) => setSessionApiKey(e.target.value)}
                        placeholder="Optional: Paste Gemini API Key for live open-ended AI (session memory only)"
                      />
                      <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        Leave blank to use our built-in curated & smart puzzle engine for free!
                      </span>
                    </div>
                  )}
                </>
              )}

              {selectedGameId === 'tambola' && (
                <div className="setup-section-row">
                  <div className="label" style={{ marginBottom: 0 }}>
                    Tickets per Player (Authentic 3×9 Grid · 15 Numbers Each)
                  </div>
                  <div className="pill-select">
                    {[1, 2, 3].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        className={`pill-option ${tambolaTicketsPerPlayer === cnt ? 'selected' : ''}`}
                        onClick={() => setTambolaTicketsPerPlayer(cnt)}
                      >
                        🎫 {cnt} {cnt === 1 ? 'Ticket' : 'Tickets'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                  paddingTop: 10,
                  borderTop: '1px solid var(--border)',
                  fontSize: '0.83rem',
                  color: 'var(--muted)',
                  fontWeight: 600
                }}
              >
                <span>
                  🔒 Starting locks the room so no new players join mid-round · 💡 Hints stay hidden until you ask
                </span>
              </div>
            </div>
          </div>

          {/* Right Sidebar: QR Code + Connected Players Waiting Room */}
          <aside className="glass-card qr-card">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div className="label" style={{ marginBottom: 2 }}>
                  Scan to Join on Phones
                </div>
                <div className="room-code-display">{roomState.code}</div>
              </div>
              <button
                type="button"
                className={`btn ${roomState.roomLocked ? 'btn-danger' : ''}`}
                style={{ padding: '7px 12px', fontSize: '0.78rem' }}
                onClick={() => send({ type: 'toggle_room_lock' })}
                title="Lock or unlock new player joins"
              >
                {roomState.roomLocked ? <Lock size={14} /> : <Unlock size={14} />}
                {roomState.roomLocked ? 'Locked' : 'Open'}
              </button>
            </div>

            <div className="qr-frame">
              {qrDataUrl && <img src={qrDataUrl} alt={`QR Code to join room ${roomState.code}`} />}
              <a
                href={joinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
                style={{ width: '100%', fontSize: '0.82rem' }}
              >
                <ExternalLink size={14} /> Open Phone Controller
              </a>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10
                }}
              >
                <span className="label" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} /> Players & Teams ({roomState.players.length})
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--muted)', fontWeight: 700 }}>
                  Waiting in Lobby
                </span>
              </div>

              {roomState.players.length === 0 ? (
                <div
                  style={{
                    padding: 18,
                    borderRadius: 16,
                    background: 'var(--surface-subtle)',
                    textAlign: 'center',
                    fontSize: '0.84rem',
                    color: 'var(--muted)',
                    lineHeight: 1.5
                  }}
                >
                  Scan the QR code with any phone or tablet to join as a solo player or family team!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {roomState.players.map((p) => (
                    <div key={p.id} className="lobby-roster-item">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <span
                          className="arena-player-avatar"
                          style={{ width: 34, height: 34, borderColor: p.color }}
                        >
                          {p.avatar}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div className="arena-player-name">{p.name}</div>
                          <div className="arena-player-meta">
                            {p.isTeam ? 'Team · ' : ''}
                            {p.ageGroups
                              .map((ag) => AGE_GROUPS.find((x) => x.id === ag)?.emoji || '')
                              .join(' ')}{' '}
                            {p.connected ? '· Live' : '· Reconnecting'}
                          </div>
                        </div>
                      </div>
                      <span className="arena-player-score" style={{ fontSize: '0.96rem' }}>
                        {p.score}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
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
            <span className="arena-player-avatar" style={{ borderColor: player.color }}>
              {player.avatar}
            </span>
            <div style={{ minWidth: 0 }}>
              <div className="arena-player-name">{player.name}</div>
              <div className="arena-player-meta">
                {player.isTeam ? 'Team' : 'Player'}
                {!player.connected ? ' · Offline' : ''}
              </div>
            </div>
          </div>
          <div className="arena-player-score" aria-label={`${player.name} score ${player.score}`}>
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
                  fontWeight: 800,
                  color: '#047857'
                }}
              >
                <span>
                  🎫 {ticketCount > 1 ? `${ticketCount} Tickets` : 'Ticket'}
                </span>
                <span>{hits} / 15 hit</span>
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
      {counterText && <span className="arena-counter-pill">{counterText}</span>}
      <span
        className="arena-counter-pill"
        title="Room is locked while game is in progress"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
      >
        <Lock size={13} /> Locked
      </span>
      <button
        type="button"
        className="btn"
        style={{ padding: '7px 11px' }}
        onClick={() => setVoiceEnabled((v) => !v)}
        aria-label={voiceEnabled ? 'Mute voice host' : 'Enable voice host'}
      >
        {voiceEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
      </button>
      <button
        type="button"
        className="btn"
        style={{ padding: '7px 14px', fontSize: '0.82rem' }}
        onClick={() => {
          setAutoCallTambola(false);
          send({ type: 'select_game', gameId: 'lobby' });
        }}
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
                <RebusRenderer item={item} accent={theme.accent} showHint={deck.showHint} />

                {deck.solvedBy && (
                  <div className="tag" style={{ background: '#ecfdf5', color: '#047857', fontSize: '1rem', padding: '8px 18px' }}>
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
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#064e3b' }}>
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
              <div className="arena-answer-banner" style={{ minWidth: 320 }}>
                <div className="arena-answer-label">First Buzzer</div>
                <div className="arena-answer-text">
                  {activeResponder.avatar} {activeResponder.playerName}
                </div>
                <div style={{ marginTop: 6, fontWeight: 700, color: '#047857' }}>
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
                  color: '#ffffff',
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
                  <div style={{ marginTop: 4, color: '#047857', fontWeight: 800 }}>{tb.lastBanner}</div>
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
                            <span style={{ color: '#059669' }}>{matched} / 15 Matched</span>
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
              className={`btn btn-lg ${autoCallTambola ? 'btn-amber' : ''}`}
              onClick={() => setAutoCallTambola((v) => !v)}
            >
              {autoCallTambola ? 'Pause Auto-Call' : 'Auto-Call (5s)'}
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
              onClick={() => {
                setAutoCallTambola(false);
                send({ type: 'tambola_reset', ticketsPerPlayer: tambolaTicketsPerPlayer });
              }}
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
            {renderStageTopActions(wr.active ? 'TIMER LIVE' : 'READY')}
          </div>

          <div className="arena-stage-body">
            <div className="scramble-tiles">
              {wr.letters.map((ch, idx) => (
                <span key={idx} className="scramble-tile" style={{ ['--tile-accent' as string]: theme.accent }}>
                  {ch}
                </span>
              ))}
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
                const next = wordRushIndex + 1;
                setWordRushIndex(next);
                send({ type: 'word_rush_start', roundIndex: next });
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
                    ? '#10b981'
                    : rx.phase === 'fakeout'
                      ? '#2563eb'
                      : rx.phase === 'waiting'
                        ? '#f59e0b'
                        : '#f1f5f9',
                color: rx.phase === 'idle' ? '#0f172a' : '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(2rem, 4.5vw, 3.2rem)',
                fontWeight: 700,
                boxShadow: 'var(--shadow-lg)'
              }}
            >
              {rx.phase === 'go'
                ? 'GREEN! TAP NOW!'
                : rx.phase === 'fakeout'
                  ? rx.fakeoutLabel || 'FAKE-OUT! DON’T TAP!'
                  : rx.phase === 'waiting'
                    ? 'WAIT FOR GREEN...'
                    : 'Ready to Test Reflexes?'}
            </div>

            {rx.results.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                {rx.results.slice(0, 6).map((r, idx) => (
                  <span key={r.playerId} className="tag" style={{ fontSize: '0.92rem', padding: '8px 14px' }}>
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
                <span style={{ fontWeight: 800 }}>
                  {p.avatar} {p.name}
                </span>
                <span className="tag">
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
