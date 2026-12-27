import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import {
  Bell,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crown,
  ExternalLink,
  Lightbulb,
  Lock,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap
} from 'lucide-react';
import type { GameId, RoomState, ThemeId } from '../types';
import { AGE_GROUPS, TAMBOLA_RHYMES, THEMES, THEME_LIST } from '../data/themes';
import { WORD_RUSH_ROUNDS } from '../data/gameContent';
import { RebusRenderer } from './RebusRenderer';
import { ContentModeBar } from './ContentModeBar';
import { ArcadeBuzzer3D } from './ArcadeBuzzer3D';
import { playBuzzerSound, playSuccessChime, speakHostLine } from '../utils/sound';
import type { SocketEvent } from '../hooks/useGameSocket';

const EMOJI_PACK_OPTIONS = [
  { id: 'all', label: 'All-Access Mix', emoji: '🎲' },
  { id: 'new_year', label: "New Year's Eve", emoji: '🎆' },
  { id: 'diwali', label: 'Diwali & India', emoji: '🪔' },
  { id: 'movies', label: 'Movies & Bollywood', emoji: '🎬' },
  { id: 'kids', label: 'Kids & Animals', emoji: '🚀' },
  { id: 'holidays', label: 'Holidays Pack', emoji: '🎄' },
  { id: 'rebus', label: 'Visual Rebus', emoji: '🧠' }
];

const GK_CATEGORY_OPTIONS = [
  { id: 'All Topics', label: 'All Topics', emoji: '🌍' },
  { id: 'Regional India', label: 'Regional India', emoji: '🇮🇳' },
  { id: 'World Geography', label: 'Geography', emoji: '🗺️' },
  { id: 'History', label: 'History', emoji: '🏛️' },
  { id: 'Civics & Politics', label: 'Civics & Politics', emoji: '⚖️' },
  { id: 'Science & Space', label: 'Science & Space', emoji: '🚀' },
  { id: 'Pop Culture & Sports', label: 'Sports & Pop', emoji: '🏏' }
];

interface Props {
  roomState: RoomState;
  lastEvent: SocketEvent | null;
  send: (payload: Record<string, unknown>) => void;
  onOpenScheduler: () => void;
  onOpenTreasurePrep: () => void;
  onOpenClubs: () => void;
}

const PHASE_1A_GAMES: {
  id: GameId;
  emoji: string;
  title: string;
  badge: string;
  desc: string;
}[] = [
  {
    id: 'emoji_word',
    emoji: '🧩',
    title: 'Guess the Word & Emoji!',
    badge: 'Puzzle · All Ages',
    desc: '3-round family challenge: Emoji Clues, Party Word Scrambles & Say What You See Rebus Puzzles.'
  },
  {
    id: 'memory',
    emoji: '🧠',
    title: 'Memory & Pattern Clash',
    badge: 'Puzzle · Zero Typing',
    desc: 'Flash a glowing grid on TV — players recreate it on phones. Fastest exact recall wins!'
  },
  {
    id: 'word_rush',
    emoji: '🔤',
    title: 'Word Rush Arena',
    badge: 'Puzzle · 45s Sprint',
    desc: 'Shared 9-letter rack on TV — race to craft as many words as you can on your phone!'
  },
  {
    id: 'vault',
    emoji: '🔐',
    title: 'Vault Breakers (Co-op)',
    badge: 'Puzzle · Team Escape',
    desc: 'Each phone gets a DIFFERENT private clue. Talk across the living room to crack the 4-digit vault!'
  },
  {
    id: 'buzzer',
    emoji: '🚨',
    title: 'Universal Buzzer Toolkit',
    badge: 'Millisecond Fair',
    desc: 'DIY buzzer room for Antakshari, live trivia & Bollywood games with exact +ms buzz order.'
  },
  {
    id: 'gk_math',
    emoji: '🌍',
    title: 'Age-Adaptive GK & Math',
    badge: 'Regional · Math · Trivia',
    desc: 'Verified History, Geography, India/World Civics & exact Math calibrated for Kids, Teens & Adults.'
  },
  {
    id: 'tambola',
    emoji: '🎱',
    title: 'Tambola / Housie (90-Ball)',
    badge: 'Classic · Up to 100',
    desc: 'Big TV number board + voice caller rhymes + live digital tickets & verified claims on every phone.'
  },
  {
    id: 'reflex',
    emoji: '⚡',
    title: 'Millisecond Reflex Duel',
    badge: 'Reflex · Tie-Breaker',
    desc: 'High-tension WAIT… FAKE-OUT… GO! reaction showdown measured to the exact millisecond.'
  },
  {
    id: 'treasure',
    emoji: '🗺️',
    title: 'AI Treasure Hunt Live',
    badge: 'Real-World Hybrid',
    desc: 'Generate hiding-spot hints for your home/venue & track teams live as they enter unlock codes.'
  }
];

export function TVHostView({
  roomState,
  lastEvent,
  send,
  onOpenScheduler,
  onOpenTreasurePrep,
  onOpenClubs
}: Props) {
  const theme = THEMES[roomState.themeId] || THEMES.new_year;
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [muted, setMuted] = useState(false);
  const [buzzerQuestionInput, setBuzzerQuestionInput] = useState('Buzz in first to answer!');
  const [wordRushIndex, setWordRushIndex] = useState(0);

  const joinUrl = useMemo(() => {
    return `${window.location.origin}/play?room=${encodeURIComponent(roomState.code)}`;
  }, [roomState.code]);

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 210,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [joinUrl]);

  // Sound, voice & confetti reactions to live room events
  useEffect(() => {
    if (!lastEvent) return;
    if (lastEvent.kind === 'buzzer_resolved' && lastEvent.winnerName) {
      if (!muted) {
        playBuzzerSound((lastEvent.buzzerSound as 'ding') || 'ding');
      }
    } else if (lastEvent.kind === 'tambola_number' && typeof lastEvent.number === 'number') {
      const n = lastEvent.number;
      const line = TAMBOLA_RHYMES[n] || `Number ${n}`;
      speakHostLine(line, muted);
    } else if (
      lastEvent.kind === 'tambola_claim_won' ||
      lastEvent.kind === 'vault_unlocked' ||
      lastEvent.kind === 'emoji_solved' ||
      lastEvent.kind === 'treasure_won'
    ) {
      if (!muted) playSuccessChime();
      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.65 },
        colors: theme.confettiColors
      });
    }
  }, [lastEvent, muted, theme.confettiColors]);

  const sortedPlayers = useMemo(() => {
    return [...roomState.players].sort((a, b) => b.score - a.score);
  }, [roomState.players]);

  const activeResponder =
    roomState.buzzer.entries[roomState.buzzer.activeResponderIndex] || null;

  const startMedley = () => {
    send({ type: 'select_game', gameId: 'emoji_word' });
  };

  return (
    <div className="container">
      {/* Theme Strip */}
      <div className="theme-bar">
        {THEME_LIST.map((t) => (
          <button
            key={t.id}
            className={`theme-pill ${roomState.themeId === t.id ? 'active' : ''}`}
            style={{ ['--accent' as string]: t.accent }}
            onClick={() => send({ type: 'set_theme', themeId: t.id as ThemeId })}
          >
            <span>{t.emoji}</span>
            <span>{t.shortName}</span>
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => setMuted((m) => !m)} title="Toggle TV Audio & Voice">
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            {muted ? 'Muted' : 'Voice On'}
          </button>
          <button className="btn" onClick={onOpenScheduler}>
            <CalendarClock size={16} />
            24–48h Invite Link
          </button>
          <button className="btn" onClick={onOpenTreasurePrep}>
            <Compass size={16} />
            Treasure Prep
          </button>
          <button className="btn" onClick={onOpenClubs}>
            <Trophy size={16} />
            Family Clubs
          </button>
        </div>
      </div>

      <div className="tv-grid">
        {/* MAIN TV STAGE */}
        <div className="glass-card" style={{ background: theme.cardBg }}>
          {roomState.activeGame !== 'lobby' && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 16,
                paddingBottom: 12,
                borderBottom: '1px solid rgba(255,255,255,0.12)'
              }}
            >
              <button className="btn" onClick={() => send({ type: 'select_game', gameId: 'lobby' })}>
                <ChevronLeft size={16} />
                All Games
              </button>
              <div style={{ fontWeight: 800, color: theme.accent, fontSize: '0.95rem' }}>
                {theme.emoji} {theme.name} · Room {roomState.code}
              </div>
              <button className="btn btn-primary" onClick={onOpenClubs}>
                <Trophy size={15} />
                Save Scoreboard
              </button>
            </div>
          )}

          {/* ================= LOBBY / GAME LAUNCHER ================= */}
          {roomState.activeGame === 'lobby' && (
            <div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 18
                }}
              >
                <div>
                  <span className="tag" style={{ background: theme.badgeBg, color: theme.accent }}>
                    {theme.emoji} {theme.name} · {theme.tagline}
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', margin: '8px 0 4px' }}>
                    Pick a Phase 1A Game for the Room
                  </h2>
                  <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
                    Scan the QR on phones or open a simulated phone tab to test live millisecond buzzers, puzzles & Tambola.
                  </p>
                </div>
                <button className="btn btn-primary btn-lg" onClick={startMedley}>
                  <Sparkles size={18} />
                  Start Game Night Medley
                </button>
              </div>

              <div className="game-grid">
                {PHASE_1A_GAMES.map((g) => (
                  <button
                    key={g.id}
                    className="game-tile"
                    onClick={() => {
                      if (g.id === 'treasure' && roomState.treasure.clues.length === 0) {
                        onOpenTreasurePrep();
                      } else {
                        send({ type: 'select_game', gameId: g.id });
                      }
                    }}
                  >
                    <div className="game-tile-head">
                      <span className="game-tile-emoji">{g.emoji}</span>
                      <span className="tag" style={{ color: theme.accent }}>
                        {g.badge}
                      </span>
                    </div>
                    <h3>{g.title}</h3>
                    <p>{g.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ================= 1. UNIVERSAL MILLISECOND BUZZER ================= */}
          {roomState.activeGame === 'buzzer' && (
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '0 0 6px' }}>
                🚨 Universal Millisecond Buzzer Studio
              </h2>
              <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>
                Type any live question (or run Antakshari / Bollywood song rounds) — the prompt & 3D buzzer appear synchronously on every phone!
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                <input
                  className="input"
                  style={{ flex: '1 1 260px' }}
                  value={buzzerQuestionInput}
                  onChange={(e) => setBuzzerQuestionInput(e.target.value)}
                  placeholder="Type a live question or round prompt for TV & phones..."
                />
                <button
                  className="btn btn-success btn-lg"
                  onClick={() => send({ type: 'buzzer_arm', questionLabel: buzzerQuestionInput })}
                >
                  <Zap size={18} />
                  Arm 3D Buzzers
                </button>
                <button className="btn" onClick={() => send({ type: 'buzzer_lock' })}>
                  <Lock size={16} />
                  Lock / Reset
                </button>
              </div>

              <div className="live-question-card" style={{ textAlign: 'center' }}>
                <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
                  <span>Broadcast Prompt · Synced to All Phones</span>
                </div>
                <h3 className="live-question-title" style={{ fontSize: '1.65rem' }}>
                  {roomState.buzzer.questionLabel}
                </h3>
                <div style={{ marginTop: 10 }}>
                  <ArcadeBuzzer3D
                    id="tv-host-3d-buzzer"
                    size="compact"
                    variant={
                      roomState.buzzer.status === 'resolved'
                        ? 'winner'
                        : roomState.buzzer.status === 'armed' || roomState.buzzer.status === 'arbitrating'
                          ? 'armed'
                          : 'locked'
                    }
                    headline={
                      roomState.buzzer.status === 'resolved'
                        ? activeResponder?.playerName.slice(0, 10) || '#1!'
                        : roomState.buzzer.status === 'armed'
                          ? 'LIVE!'
                          : 'ARM'
                    }
                    sublabel={
                      roomState.buzzer.status === 'resolved'
                        ? 'Fastest Buzzer'
                        : roomState.buzzer.status === 'armed'
                          ? 'Waiting for Buzz'
                          : 'Click to Arm'
                    }
                    ledReadout={`STUDIO STATUS · ${roomState.buzzer.status.toUpperCase()}`}
                    onPress={() => {
                      if (roomState.buzzer.status === 'locked' || roomState.buzzer.status === 'resolved') {
                        send({ type: 'buzzer_arm', questionLabel: buzzerQuestionInput });
                      } else {
                        send({ type: 'buzzer_lock' });
                      }
                    }}
                  />
                </div>
              </div>

              {roomState.buzzer.entries.length > 0 && (
                <div className="podium-list">
                  {roomState.buzzer.entries.map((entry, idx) => {
                    const isActive = idx === roomState.buzzer.activeResponderIndex;
                    return (
                      <div
                        key={entry.playerId}
                        className={`podium-item ${isActive ? 'first' : ''}`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            className="player-color-dot"
                            style={{ width: 12, height: 12, background: entry.color }}
                          />
                          <span style={{ fontSize: '1.35rem', fontWeight: 800 }}>#{idx + 1}</span>
                          <span style={{ fontSize: '1.55rem' }}>{entry.avatar}</span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: '1.12rem' }}>
                              {entry.playerName} {isActive && '🎤'}
                            </div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                              Synced RTT: {entry.rttMs} ms
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="ms-badge" style={{ color: idx === 0 ? '#fbbf24' : '#e2e8f0' }}>
                            {idx === 0 ? '0 ms · FIRST!' : `+${entry.deltaMs} ms`}
                          </span>
                          {isActive && (
                            <button
                              className="btn btn-success"
                              onClick={() => send({ type: 'award_points', playerId: entry.playerId, delta: 100 })}
                            >
                              +100 pts
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {roomState.buzzer.entries.length > roomState.buzzer.activeResponderIndex + 1 && (
                    <button className="btn" onClick={() => send({ type: 'buzzer_pass_next' })}>
                      <SkipForward size={16} />
                      Wrong Answer? Pass Turn to #{roomState.buzzer.activeResponderIndex + 2}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ================= 2. GUESS THE WORD & EMOJI (3 ROUNDS) ================= */}
          {roomState.activeGame === 'emoji_word' && roomState.emojiWord.currentItem && (
            <div>
              <ContentModeBar
                gameType="emoji_word"
                activeMode={roomState.emojiWord.sourceMode || 'available'}
                activeLabel={roomState.emojiWord.sourceLabel || 'Available Packs'}
                sourceEngine={roomState.emojiWord.sourceEngine}
                availableOptions={EMOJI_PACK_OPTIONS}
                activeOptionId={roomState.emojiWord.deckId}
                placeholder="e.g. 90s Bollywood movies, Kids Dinosaurs, Diwali sweets, Space..."
                accent={theme.accent}
                onLoad={(p) => send({ type: 'load_content_source', ...p })}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <span className="tag" style={{ background: theme.badgeBg, color: theme.accent }}>
                  {roomState.emojiWord.currentItem.roundTitle}
                </span>
                <span className="tag">
                  Card {roomState.emojiWord.index + 1} / {roomState.emojiWord.totalItems}
                </span>
              </div>

              <RebusRenderer item={roomState.emojiWord.currentItem} accent={theme.accent} />

              {roomState.emojiWord.showKidsHint && roomState.emojiWord.currentItem.kidsHint && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '10px 16px',
                    borderRadius: 14,
                    background: 'rgba(56, 189, 248, 0.16)',
                    border: '1px solid #38bdf8',
                    marginBottom: 14,
                    fontWeight: 700
                  }}
                >
                  🚀 Kids Hint: {roomState.emojiWord.currentItem.kidsHint}
                </div>
              )}

              {roomState.emojiWord.revealed && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '18px 20px',
                    borderRadius: 18,
                    background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.25), rgba(251, 191, 36, 0.2))',
                    border: '2px solid #10b981',
                    marginBottom: 16
                  }}
                >
                  <div style={{ fontSize: '0.85rem', color: '#a7f3d0', fontWeight: 700 }}>
                    {roomState.emojiWord.solvedBy
                      ? `🎉 SOLVED BY ${roomState.emojiWord.solvedBy.toUpperCase()} (+100 PTS)!`
                      : 'ANSWER REVEAL'}
                  </div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', marginTop: 4 }}>
                    {roomState.emojiWord.currentItem.answer}
                  </div>
                </div>
              )}

              {activeResponder && !roomState.emojiWord.revealed && (
                <div
                  className="podium-item first"
                  style={{ marginBottom: 16, borderLeft: `6px solid ${activeResponder.color}` }}
                >
                  <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                    🚨 {activeResponder.avatar} {activeResponder.playerName} buzzed in first!
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      className="btn btn-success"
                      onClick={() => {
                        send({ type: 'award_points', playerId: activeResponder.playerId, delta: 100 });
                        send({ type: 'emoji_reveal' });
                      }}
                    >
                      Correct (+100)
                    </button>
                    <button className="btn" onClick={() => send({ type: 'buzzer_pass_next' })}>
                      Pass Next
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
                <button className="btn" onClick={() => send({ type: 'emoji_prev' })}>
                  <ChevronLeft size={16} /> Prev
                </button>
                <button className="btn" onClick={() => send({ type: 'emoji_kids_hint' })}>
                  <Lightbulb size={16} />
                  {roomState.emojiWord.showKidsHint ? 'Hide Kids Hint' : 'Show Kids Hint'}
                </button>
                <button className="btn btn-primary" onClick={() => send({ type: 'emoji_reveal' })}>
                  {roomState.emojiWord.revealed ? 'Hide Answer' : 'Reveal Answer'}
                </button>
                <button className="btn btn-success" onClick={() => send({ type: 'emoji_next' })}>
                  Next Puzzle <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ================= 3. TAMBOLA / HOUSIE (90-BALL) ================= */}
          {roomState.activeGame === 'tambola' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.65rem', margin: 0 }}>
                    🎱 Tambola / Housie (90-Ball Caller)
                  </h2>
                  <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: '0.88rem' }}>
                    {theme.tambolaGreeting}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary btn-lg" onClick={() => send({ type: 'tambola_draw' })}>
                    <Bell size={18} />
                    Call Next Number ({roomState.tambola.calledNumbers.length}/90)
                  </button>
                  <button className="btn" onClick={() => send({ type: 'tambola_reset' })} title="New Tambola Game">
                    <RotateCcw size={16} />
                  </button>
                </div>
              </div>

              {roomState.tambola.lastBanner && (
                <div
                  style={{
                    marginTop: 14,
                    padding: '12px 16px',
                    borderRadius: 14,
                    background: 'linear-gradient(135deg, rgba(16,185,129,0.28), rgba(251,191,36,0.24))',
                    border: '2px solid #fbbf24',
                    fontWeight: 800,
                    textAlign: 'center',
                    fontSize: '1.1rem'
                  }}
                >
                  {roomState.tambola.lastBanner}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  marginTop: 16,
                  padding: 16,
                  borderRadius: 18,
                  background: 'rgba(2, 6, 23, 0.55)'
                }}
              >
                <div
                  style={{
                    width: 94,
                    height: 94,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentSecondary})`,
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--font-display)',
                    fontSize: '2.8rem',
                    fontWeight: 700,
                    flexShrink: 0,
                    boxShadow: '0 0 30px rgba(251, 191, 36, 0.45)'
                  }}
                >
                  {roomState.tambola.currentNumber ?? '--'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>
                    {roomState.tambola.currentNumber
                      ? TAMBOLA_RHYMES[roomState.tambola.currentNumber] ||
                        `Number ${roomState.tambola.currentNumber}!`
                      : 'Press "Call Next Number" to draw the first ball!'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {Object.entries(roomState.tambola.claims).map(([k, winner]) => (
                      <span
                        key={k}
                        className="tag"
                        style={{
                          background: winner ? 'rgba(16,185,129,0.28)' : 'rgba(255,255,255,0.08)',
                          border: winner ? '1px solid #34d399' : '1px solid transparent'
                        }}
                      >
                        {k}: {winner || 'Open'}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="tambola-board">
                {Array.from({ length: 90 }, (_, i) => i + 1).map((n) => {
                  const isCurrent = roomState.tambola.currentNumber === n;
                  const isCalled = roomState.tambola.calledNumbers.includes(n);
                  return (
                    <div
                      key={n}
                      className={`tambola-cell ${isCurrent ? 'current' : isCalled ? 'called' : ''}`}
                    >
                      {n}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 4. AGE-ADAPTIVE GK & MATH QUIZ ================= */}
          {roomState.activeGame === 'gk_math' && roomState.gkMath.question && (
            <div>
              <ContentModeBar
                gameType="gk_math"
                activeMode={roomState.gkMath.sourceMode || 'available'}
                activeLabel={roomState.gkMath.sourceLabel || 'Verified GK + Infinite Math'}
                sourceEngine={roomState.gkMath.sourceEngine}
                availableOptions={GK_CATEGORY_OPTIONS}
                activeOptionId={roomState.gkMath.category || 'All Topics'}
                placeholder="e.g. South Indian history & temples, US states, Cricket & Algebra..."
                accent={theme.accent}
                onLoad={(p) => send({ type: 'load_content_source', ...p })}
              />

              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['mixed', 'gk', 'math'] as const).map((m) => (
                    <button
                      key={m}
                      className={`pill-option ${roomState.gkMath.mode === m ? 'selected' : ''}`}
                      onClick={() => send({ type: 'gk_mode', mode: m })}
                    >
                      {m === 'mixed' ? '🌟 Mixed GK + Math' : m === 'gk' ? '🌍 Regional & World GK' : '🧮 Infinite Speed Math'}
                    </button>
                  ))}
                </div>
                <span className="tag" style={{ color: theme.accent }}>
                  {roomState.gkMath.question.category} · Smart Age Leveling Active
                </span>
              </div>

              <div className="live-question-card">
                <div className="live-question-eyebrow">
                  <span>🌍 {roomState.gkMath.question.category}</span>
                  <span style={{ color: '#7dd3fc' }}>
                    🚀 Live Question + 3D Buzzer Active on All Phones
                  </span>
                </div>
                <h2 className="live-question-title" style={{ fontSize: '1.7rem' }}>
                  {roomState.gkMath.question.question}
                </h2>

                {activeResponder && !roomState.gkMath.revealed && (
                  <div className="podium-item first" style={{ marginTop: 14 }}>
                    <div style={{ fontWeight: 800 }}>
                      🚨 {activeResponder.avatar} {activeResponder.playerName} slammed the 3D Buzzer #1!
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-success"
                        onClick={() =>
                          send({ type: 'award_points', playerId: activeResponder.playerId, delta: 50 })
                        }
                      >
                        +50 Fast Bonus
                      </button>
                      {roomState.buzzer.entries.length > roomState.buzzer.activeResponderIndex + 1 && (
                        <button className="btn" onClick={() => send({ type: 'buzzer_pass_next' })}>
                          Pass Next
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="quiz-options">
                  {roomState.gkMath.question.options.map((opt, idx) => {
                    const isCorrect = idx === roomState.gkMath.question?.correctIndex;
                    return (
                      <div
                        key={idx}
                        className={`quiz-option ${roomState.gkMath.revealed ? (isCorrect ? 'correct' : '') : ''}`}
                        style={{ cursor: 'default' }}
                      >
                        <span className="quiz-option-letter" style={{ color: theme.accent }}>
                          {['A', 'B', 'C', 'D'][idx]}
                        </span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                {roomState.gkMath.revealed && (
                  <div
                    style={{
                      marginTop: 16,
                      padding: 14,
                      borderRadius: 14,
                      background: 'rgba(251, 191, 36, 0.14)',
                      border: '1px solid rgba(251, 191, 36, 0.4)'
                    }}
                  >
                    <strong>💡 Did You Know?</strong> {roomState.gkMath.question.didYouKnow}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
                <span className="tag">
                  Answered: {Object.keys(roomState.gkMath.answers).length} / {roomState.players.length}
                </span>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-primary" onClick={() => send({ type: 'gk_reveal' })}>
                    Reveal Answer & Fun Fact
                  </button>
                  <button className="btn btn-success" onClick={() => send({ type: 'gk_next' })}>
                    Next Question <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= 5. MEMORY & PATTERN CLASH ================= */}
          {roomState.activeGame === 'memory' && (
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', margin: '0 0 6px' }}>
                🧠 Memory & Pattern Clash (Zero Typing!)
              </h2>
              <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>
                {roomState.memory.phase === 'memorize'
                  ? '👀 MEMORIZE the glowing pattern on TV right now!'
                  : roomState.memory.phase === 'recall'
                    ? '📱 Pattern hidden — recreate it on your phones as fast as you can!'
                    : '🏆 Pattern Revealed! Check who nailed it fastest.'}
              </p>

              <div
                className="memory-grid"
                style={{ gridTemplateColumns: `repeat(${roomState.memory.gridSize}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: roomState.memory.gridSize * roomState.memory.gridSize }, (_, idx) => {
                  const isLit =
                    (roomState.memory.phase === 'memorize' || roomState.memory.phase === 'reveal') &&
                    roomState.memory.pattern.includes(idx);
                  return <div key={idx} className={`memory-cell ${isLit ? 'lit' : ''}`} />;
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => send({ type: 'memory_start', gridSize: 3 })}>
                  <Play size={16} /> 3×3 Kids & Family
                </button>
                <button className="btn btn-success" onClick={() => send({ type: 'memory_start', gridSize: 4 })}>
                  <Play size={16} /> 4×4 Teens & Adults
                </button>
                <button className="btn btn-danger" onClick={() => send({ type: 'memory_start', gridSize: 5 })}>
                  <Play size={16} /> 5×5 Genius Mode
                </button>
                <button className="btn" onClick={() => send({ type: 'memory_reveal' })}>
                  Reveal Pattern
                </button>
              </div>

              {Object.keys(roomState.memory.submissions).length > 0 && (
                <div className="podium-list" style={{ maxWidth: 480, margin: '18px auto 0' }}>
                  {Object.entries(roomState.memory.submissions).map(([pid, sub]) => {
                    const p = roomState.players.find((x) => x.id === pid);
                    return (
                      <div key={pid} className={`podium-item ${sub.correct ? 'first' : ''}`}>
                        <span>
                          {p?.avatar} {p?.name}
                        </span>
                        <span className="ms-badge">
                          {sub.correct ? `✅ Perfect · ${(sub.timeMs / 1000).toFixed(2)}s` : `${sub.matched} tiles`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= 6. WORD RUSH / ANAGRAM ARENA ================= */}
          {roomState.activeGame === 'word_rush' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ textAlign: 'left' }}>
                <ContentModeBar
                  gameType="word_rush"
                  activeMode={roomState.wordRush.sourceMode || 'available'}
                  activeLabel={roomState.wordRush.sourceLabel || 'Curated Theme Rack'}
                  availableOptions={[{ id: 'all', label: 'Curated Racks', emoji: '🔤' }]}
                  activeOptionId="all"
                  placeholder="Optional custom theme for a fresh vowel-balanced letter rack..."
                  accent={theme.accent}
                  onLoad={(p) => send({ type: 'load_content_source', ...p })}
                />
              </div>

              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', margin: '0 0 6px' }}>
                🔤 Word Rush / Anagram Arena
              </h2>
              <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>{roomState.wordRush.themeHint}</p>

              <div className="scramble-tiles" style={{ marginBottom: 18 }}>
                {roomState.wordRush.letters.map((l, idx) => (
                  <span key={`${l}-${idx}`} className="scramble-tile" style={{ borderColor: theme.accent }}>
                    {l}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 18 }}>
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => {
                    const nextIdx = (wordRushIndex + 1) % WORD_RUSH_ROUNDS.length;
                    setWordRushIndex(nextIdx);
                    send({ type: 'word_rush_start', roundIndex: nextIdx });
                  }}
                >
                  <Play size={16} /> Start 45s Word Sprint
                </button>
              </div>

              <div className="podium-list" style={{ maxWidth: 520, margin: '0 auto' }}>
                {roomState.players.map((p) => {
                  const words = roomState.wordRush.submissions[p.id] || [];
                  return (
                    <div key={p.id} className="podium-item" style={{ borderLeft: `5px solid ${p.color}` }}>
                      <div style={{ textAlign: 'left' }}>
                        <strong>
                          {p.avatar} {p.name}
                        </strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                          {words.length > 0 ? words.join(' · ') : 'Waiting for words...'}
                        </div>
                      </div>
                      <span className="ms-badge">{words.length} words</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= 7. VAULT BREAKERS (ASYMMETRIC CO-OP) ================= */}
          {roomState.activeGame === 'vault' && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ textAlign: 'left' }}>
                <ContentModeBar
                  gameType="vault"
                  activeMode={roomState.vault.sourceMode || 'available'}
                  activeLabel="Infinite Procedural Vault Generator"
                  availableOptions={[{ id: 'all', label: 'Theme Vault', emoji: '🔐' }]}
                  activeOptionId="all"
                  placeholder="e.g. Pirate Treasure Chest, Space Station Airlock, Birthday Safe..."
                  accent={theme.accent}
                  onLoad={(p) => send({ type: 'load_content_source', ...p })}
                />
              </div>

              <span className="tag" style={{ background: theme.badgeBg, color: theme.accent }}>
                🔐 Asymmetric Living-Room Co-op Puzzle
              </span>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', margin: '10px 0 6px' }}>
                {roomState.vault.missionTitle}
              </h2>
              <p style={{ margin: '0 auto 14px', maxWidth: 580, color: 'var(--muted)' }}>
                {roomState.vault.story}
              </p>

              <div className="vault-dials">
                {roomState.vault.dials.map((d, idx) => (
                  <div
                    key={idx}
                    className="vault-dial"
                    style={{
                      borderColor: roomState.vault.unlocked ? '#22c55e' : theme.accent,
                      color: roomState.vault.unlocked ? '#4ade80' : theme.accent
                    }}
                  >
                    {d}
                  </div>
                ))}
              </div>

              {roomState.vault.unlocked ? (
                <div
                  style={{
                    padding: 18,
                    borderRadius: 18,
                    background: 'rgba(16,185,129,0.25)',
                    border: '2px solid #22c55e',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.5rem',
                    marginBottom: 14
                  }}
                >
                  🎉 VAULT CRACKED! (+200 pts to everyone in the room!)
                </div>
              ) : (
                <p style={{ color: '#fbbf24', fontWeight: 700 }}>
                  📱 Look at your phones — each player has a different secret clue! Attempts: {roomState.vault.attempts}
                </p>
              )}

              <button className="btn" onClick={() => send({ type: 'vault_reset' })}>
                <RotateCcw size={16} /> Reset Vault
              </button>
            </div>
          )}

          {/* ================= 8. MILLISECOND REFLEX DUEL ================= */}
          {roomState.activeGame === 'reflex' && (
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '0 0 8px' }}>
                ⚡ Millisecond Reflex Duel
              </h2>
              <div
                style={{
                  padding: '44px 20px',
                  borderRadius: 24,
                  margin: '14px 0 18px',
                  background:
                    roomState.reflex.phase === 'go'
                      ? 'linear-gradient(135deg, #16a34a, #22c55e)'
                      : roomState.reflex.phase === 'fakeout'
                        ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
                        : roomState.reflex.phase === 'waiting'
                          ? 'linear-gradient(135deg, #b45309, #92400e)'
                          : 'rgba(2, 6, 23, 0.65)',
                  border: '2px solid rgba(255,255,255,0.25)'
                }}
              >
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 700 }}>
                  {roomState.reflex.phase === 'idle' && 'Press Start Round Below'}
                  {roomState.reflex.phase === 'waiting' && 'STEADY… WAIT FOR GREEN!'}
                  {roomState.reflex.phase === 'fakeout' && (roomState.reflex.fakeoutLabel || 'WAIT! FAKE OUT!')}
                  {roomState.reflex.phase === 'go' && '🟢 TAP NOW!!'}
                </div>
              </div>

              <button className="btn btn-primary btn-lg" onClick={() => send({ type: 'reflex_start' })}>
                <Zap size={18} /> Start Reflex Showdown
              </button>

              {roomState.reflex.results.length > 0 && (
                <div className="podium-list" style={{ maxWidth: 480, margin: '18px auto 0' }}>
                  {roomState.reflex.results.map((r, idx) => (
                    <div
                      key={r.playerId}
                      className={`podium-item ${!r.falseStart && idx === 0 ? 'first' : ''}`}
                      style={{ borderLeft: `5px solid ${r.color}` }}
                    >
                      <strong>
                        {r.falseStart ? '❌' : `#${idx + 1}`} {r.playerName}
                      </strong>
                      <span className="ms-badge">
                        {r.falseStart ? 'FALSE START!' : `${r.reactionMs} ms`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= 9. AI TREASURE HUNT LIVE TRACKER ================= */}
          {roomState.activeGame === 'treasure' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="tag" style={{ color: theme.accent }}>
                    🗺️ Live Real-World Treasure Hunt ({roomState.treasure.venue})
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', margin: '6px 0' }}>
                    {roomState.treasure.title}
                  </h2>
                </div>
                <button className="btn btn-primary" onClick={onOpenTreasurePrep}>
                  <Compass size={16} /> Edit Hints / Print Checklist
                </button>
              </div>

              {roomState.treasure.winnerName && (
                <div
                  style={{
                    margin: '14px 0',
                    padding: 16,
                    borderRadius: 16,
                    background: 'rgba(16,185,129,0.25)',
                    border: '2px solid #22c55e',
                    textAlign: 'center',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.5rem'
                  }}
                >
                  🏆 {roomState.treasure.winnerName} FOUND THE FINAL TREASURE!
                </div>
              )}

              <div className="podium-list">
                {roomState.players.map((p) => {
                  const total = Math.max(1, roomState.treasure.clues.length);
                  const step = p.treasureStep || 0;
                  const pct = Math.min(100, Math.round((step / total) * 100));
                  return (
                    <div key={p.id} className="podium-item" style={{ borderLeft: `5px solid ${p.color}` }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800 }}>
                          {p.avatar} {p.name} — Clue {Math.min(step + 1, total)} / {total}
                        </div>
                        <div
                          style={{
                            height: 10,
                            borderRadius: 999,
                            background: 'rgba(255,255,255,0.1)',
                            marginTop: 8,
                            overflow: 'hidden'
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: `linear-gradient(90deg, ${p.color}, ${theme.accent})`,
                              transition: 'width 0.35s ease'
                            }}
                          />
                        </div>
                      </div>
                      <span className="ms-badge">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: QR JOIN + LIVE ROSTER & SCOREBOARD */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: theme.accent, textTransform: 'uppercase' }}>
              Scan with Any Phone (No App Needed)
            </div>
            <div style={{ margin: '12px 0' }}>
              {qrDataUrl ? (
                <div className="qr-box">
                  <img src={qrDataUrl} alt={`Join Room ${roomState.code} QR Code`} width={180} height={180} />
                </div>
              ) : (
                <div style={{ height: 180, display: 'grid', placeItems: 'center' }}>Generating QR...</div>
              )}
            </div>
            <div className="room-code-big" style={{ color: theme.accent }}>
              {roomState.code}
            </div>
            <div style={{ fontSize: '0.76rem', color: 'var(--muted)', wordBreak: 'break-all', marginBottom: 12 }}>
              {joinUrl}
            </div>
            <a
              href={joinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              style={{ width: '100%' }}
            >
              <ExternalLink size={15} />
              Open Player Phone Tab
            </a>
          </div>

          <div className="glass-card" style={{ background: theme.cardBg }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12
              }}
            >
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Users size={18} /> Players & Teams ({roomState.players.length})
              </h3>
              <Crown size={17} color={theme.accent} />
            </div>

            {sortedPlayers.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)', lineHeight: 1.5 }}>
                Waiting for players! Click <strong>Open Player Phone Tab</strong> above or scan the QR code on your phone to join as a player or mixed-age team.
              </p>
            ) : (
              sortedPlayers.map((p, idx) => (
                <div key={p.id} className="player-row">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span
                        className="player-color-dot"
                        style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }}
                      />
                      <span>{idx === 0 && p.score > 0 ? '👑' : p.avatar}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name}
                      </span>
                      {p.isTeam && <span className="age-chip">TEAM</span>}
                    </div>
                    <div className="age-chips">
                      {p.ageGroups.map((ag) => {
                        const meta = AGE_GROUPS.find((x) => x.id === ag);
                        return (
                          <span key={ag} className="age-chip">
                            {meta?.emoji} {meta?.label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, color: theme.accent, fontSize: '1.05rem' }}>{p.score}</div>
                    <button
                      className="btn"
                      style={{ padding: '2px 7px', fontSize: '0.7rem', marginTop: 2 }}
                      onClick={() => send({ type: 'award_points', playerId: p.id, delta: 50 })}
                      title="Quick +50 pts"
                    >
                      <Plus size={11} /> 50
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
