import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, KeyRound, Send, Sparkles, Volume2, Wifi, Zap } from 'lucide-react';
import type { AgeGroup, BuzzerSoundId, RoomState } from '../types';
import { AGE_GROUPS, AVATARS, BUZZER_SOUNDS, FUN_TEAM_NAMES, THEMES } from '../data/themes';
import { playBuzzerSound, playErrorBuzz, playSuccessChime, vibratePhone } from '../utils/sound';

interface Props {
  initialRoomCode: string;
  roomState: RoomState | null;
  playerId: string | null;
  connected: boolean;
  rttMs: number;
  clockOffsetMs: number;
  earlyLockoutUntil: number;
  send: (payload: Record<string, unknown>) => void;
  getCorrectedNow: () => number;
}

export function PhoneControllerView({
  initialRoomCode,
  roomState,
  playerId,
  connected,
  rttMs,
  clockOffsetMs,
  earlyLockoutUntil,
  send,
  getCorrectedNow
}: Props) {
  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [isTeam, setIsTeam] = useState(false);
  const [name, setName] = useState('');
  const [membersText, setMembersText] = useState('');
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>(['adults']);
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [buzzerSound, setBuzzerSound] = useState<BuzzerSoundId>('ding');
  const [joined, setJoined] = useState(false);

  // Per-game interactive phone state
  const [emojiGuess, setEmojiGuess] = useState('');
  const [autoMarkTambola, setAutoMarkTambola] = useState(false);
  const [manualMarked, setManualMarked] = useState<number[]>([]);
  const [memoryPicked, setMemoryPicked] = useState<number[]>([]);
  const [wordDraft, setWordDraft] = useState('');
  const [treasureCode, setTreasureCode] = useState('');
  const [useKidsQuiz, setUseKidsQuiz] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    if (earlyLockoutUntil > Date.now()) {
      playErrorBuzz();
      vibratePhone([80, 50, 80]);
      const id = setInterval(() => setNowTs(Date.now()), 120);
      return () => clearInterval(id);
    }
  }, [earlyLockoutUntil]);

  // Reset per-round phone inputs on round changes
  useEffect(() => {
    setMemoryPicked([]);
  }, [roomState?.memory.round]);

  useEffect(() => {
    setEmojiGuess('');
  }, [roomState?.emojiWord.index]);

  const me = useMemo(() => {
    if (!roomState || !playerId) return null;
    return roomState.players.find((p) => p.id === playerId) || null;
  }, [roomState, playerId]);

  useEffect(() => {
    if (me) {
      const hasKid = me.ageGroups.includes('kids') || me.ageGroups.includes('little');
      setUseKidsQuiz(hasKid && !me.ageGroups.includes('adults') && !me.ageGroups.includes('teens'));
    }
  }, [me]);

  const theme = THEMES[roomState?.themeId || 'new_year'] || THEMES.new_year;

  const toggleAgeGroup = (id: AgeGroup) => {
    if (!isTeam) {
      setAgeGroups([id]);
      return;
    }
    setAgeGroups((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase();
    const cleanName = name.trim() || (isTeam ? FUN_TEAM_NAMES[0] : 'Player 1');
    if (!cleanCode) return;
    playBuzzerSound(buzzerSound);
    send({
      type: 'player_join',
      code: cleanCode,
      name: cleanName,
      isTeam,
      members: membersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ageGroups,
      avatar,
      buzzerSound,
      rttMs
    });
    setJoined(true);
  };

  const handleBuzz = () => {
    const correctedTs = getCorrectedNow();
    vibratePhone(50);
    if (roomState?.buzzer.status === 'armed' || roomState?.buzzer.status === 'arbitrating') {
      playBuzzerSound(me?.buzzerSound || buzzerSound);
    }
    send({ type: 'buzz_press', correctedTs });
  };

  // ===================== JOIN FORM SCREEN =====================
  if (!joined || !me || !roomState) {
    return (
      <div className="phone-shell">
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <span className="tag" style={{ color: theme.accent }}>
              📱 Zero-Install Phone Controller
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', margin: '8px 0 4px' }}>
              Join the Party Room
            </h2>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--muted)' }}>
              Play solo or as a mixed-generation couch team — no account needed!
            </p>
          </div>

          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="label">Room Code</label>
              <input
                className="input"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g. NYE-4821"
                required
              />
            </div>

            <div>
              <label className="label">Joining As</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`pill-option ${!isTeam ? 'selected' : ''}`}
                  onClick={() => {
                    setIsTeam(false);
                    setAgeGroups((prev) => [prev[0] || 'adults']);
                  }}
                >
                  👤 Individual Player
                </button>
                <button
                  type="button"
                  className={`pill-option ${isTeam ? 'selected' : ''}`}
                  onClick={() => setIsTeam(true)}
                >
                  👨‍👩‍👧‍👦 Mixed-Age Team
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label">{isTeam ? 'Team Name' : 'Your Nickname'}</label>
                {isTeam && (
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '2px 8px', fontSize: '0.72rem', marginBottom: 5 }}
                    onClick={() =>
                      setName(FUN_TEAM_NAMES[Math.floor(Math.random() * FUN_TEAM_NAMES.length)])
                    }
                  >
                    <Sparkles size={12} /> Random Name
                  </button>
                )}
              </div>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isTeam ? 'e.g. Samosa Squad' : 'e.g. Maya'}
                maxLength={40}
                required
              />
            </div>

            {isTeam && (
              <div>
                <label className="label">Teammate Names (Optional, comma separated)</label>
                <input
                  className="input"
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  placeholder="e.g. Grandpa, Aarav, Mom"
                />
              </div>
            )}

            <div>
              <label className="label">
                {isTeam
                  ? 'Age Groups on Your Team (Select ALL that apply)'
                  : 'Your Age Group (For Smart Leveling)'}
              </label>
              <div className="pill-select">
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    className={`pill-option ${ageGroups.includes(ag.id) ? 'selected' : ''}`}
                    onClick={() => toggleAgeGroup(ag.id)}
                  >
                    {ag.emoji} {ag.label} ({ag.range})
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Pick Avatar</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    className={`pill-option ${avatar === av ? 'selected' : ''}`}
                    style={{ fontSize: '1.35rem', padding: '6px 10px' }}
                    onClick={() => setAvatar(av)}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Custom Buzzer Sound (Tap to Preview)</label>
              <div className="pill-select">
                {BUZZER_SOUNDS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`pill-option ${buzzerSound === s.id ? 'selected' : ''}`}
                    onClick={() => {
                      setBuzzerSound(s.id);
                      playBuzzerSound(s.id);
                    }}
                  >
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={!connected}>
              <Zap size={18} />
              {connected ? 'Join Game Room!' : 'Connecting...'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ===================== ACTIVE PHONE CONTROLLER =====================
  const isPenalized = earlyLockoutUntil > nowTs;
  const myBuzzIndex = roomState.buzzer.entries.findIndex((e) => e.playerId === me.id);
  const myBuzzEntry = myBuzzIndex >= 0 ? roomState.buzzer.entries[myBuzzIndex] : null;
  const calledSet = new Set(roomState.tambola.calledNumbers);
  const activeMarkedSet = autoMarkTambola
    ? calledSet
    : new Set(manualMarked.filter((n) => calledSet.has(n)));

  const buzzerVisualClass = isPenalized
    ? 'penalty'
    : myBuzzIndex === 0 && roomState.buzzer.status === 'resolved'
      ? 'winner'
      : roomState.buzzer.status === 'armed' || roomState.buzzer.status === 'arbitrating'
        ? 'armed'
        : 'locked';

  return (
    <div className="phone-shell">
      {/* Player Status Bar */}
      <div
        className="glass-card"
        style={{
          padding: '12px 16px',
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderLeft: `6px solid ${me.color}`,
          background: theme.cardBg
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
            {me.avatar} {me.name} {me.isTeam && <span className="age-chip">TEAM</span>}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Wifi size={12} color="#4ade80" />
            Synced · RTT {rttMs}ms · Offset {clockOffsetMs >= 0 ? `+${clockOffsetMs}` : clockOffsetMs}ms
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', color: theme.accent }}>
            {me.score} pts
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>Room {roomState.code}</div>
        </div>
      </div>

      {/* GAME: LOBBY WAITING */}
      {roomState.activeGame === 'lobby' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <div style={{ fontSize: '3.2rem', marginBottom: 8 }}>{theme.emoji}</div>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 8px' }}>You’re In! Watch the TV</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
            Your phone is calibrated to the millisecond clock. As soon as the Host starts a game, your controller switches automatically!
          </p>
          <button
            className="btn"
            style={{ marginTop: 10 }}
            onClick={() => {
              playBuzzerSound(me.buzzerSound);
              vibratePhone(40);
            }}
          >
            <Volume2 size={16} /> Test My Buzzer Sound
          </button>
        </div>
      )}

      {/* GAME: UNIVERSAL MILLISECOND BUZZER */}
      {roomState.activeGame === 'buzzer' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <p style={{ margin: '0 0 14px', fontWeight: 700, color: 'var(--muted)' }}>
            {roomState.buzzer.questionLabel}
          </p>
          <button
            className={`giant-buzzer ${buzzerVisualClass}`}
            disabled={isPenalized}
            onPointerDown={handleBuzz}
          >
            <span style={{ fontSize: '3rem' }}>
              {isPenalized
                ? '⛔'
                : buzzerVisualClass === 'winner'
                  ? '🏆'
                  : buzzerVisualClass === 'armed'
                    ? '🚨'
                    : '🔒'}
            </span>
            <span>
              {isPenalized
                ? 'LOCKED OUT!'
                : buzzerVisualClass === 'winner'
                  ? 'YOU ARE #1!'
                  : myBuzzEntry
                    ? `#${myBuzzIndex + 1} (+${myBuzzEntry.deltaMs} ms)`
                    : buzzerVisualClass === 'armed'
                      ? 'BUZZ NOW!'
                      : 'WAIT FOR GREEN'}
            </span>
          </button>
        </div>
      )}

      {/* GAME: GUESS THE WORD & EMOJI */}
      {roomState.activeGame === 'emoji_word' && roomState.emojiWord.currentItem && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <span className="tag" style={{ color: theme.accent }}>
            {roomState.emojiWord.currentItem.roundTitle}
          </span>
          <p style={{ color: 'var(--muted)', fontSize: '0.88rem', margin: '8px 0 14px' }}>
            Buzz in fast to shout aloud, OR type the answer directly below for +100 pts!
          </p>

          <button
            className={`giant-buzzer ${buzzerVisualClass}`}
            style={{ minHeight: 145, fontSize: '1.6rem', marginBottom: 14 }}
            disabled={isPenalized}
            onPointerDown={handleBuzz}
          >
            <span>
              {buzzerVisualClass === 'winner'
                ? '🏆 YOU BUZZED #1!'
                : myBuzzEntry
                  ? `#${myBuzzIndex + 1} (+${myBuzzEntry.deltaMs} ms)`
                  : '🚨 BUZZ IN TO SHOUT'}
            </span>
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!emojiGuess.trim()) return;
              send({ type: 'emoji_guess', guess: emojiGuess.trim() });
              setEmojiGuess('');
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              className="input"
              value={emojiGuess}
              onChange={(e) => setEmojiGuess(e.target.value)}
              placeholder="Or type the answer here..."
            />
            <button type="submit" className="btn btn-primary">
              <Send size={16} />
            </button>
          </form>

          {roomState.emojiWord.showKidsHint && roomState.emojiWord.currentItem.kidsHint && (
            <div style={{ marginTop: 12, color: '#7dd3fc', fontWeight: 700, fontSize: '0.88rem' }}>
              🚀 Kids Hint: {roomState.emojiWord.currentItem.kidsHint}
            </div>
          )}
        </div>
      )}

      {/* GAME: TAMBOLA / HOUSIE TICKET */}
      {roomState.activeGame === 'tambola' && me.tambolaTicket && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <strong>🎟️ Your Tambola Ticket</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                Current Ball: <strong style={{ color: theme.accent }}>{roomState.tambola.currentNumber ?? '--'}</strong>
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700 }}>
              <input
                type="checkbox"
                checked={autoMarkTambola}
                onChange={(e) => setAutoMarkTambola(e.target.checked)}
              />
              Auto-Mark (Kids/Elders)
            </label>
          </div>

          <div className="ticket-grid">
            {me.tambolaTicket.flat().map((num, idx) => {
              if (num === null) {
                return <div key={idx} className="ticket-cell blank" />;
              }
              const isMarked = activeMarkedSet.has(num);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`ticket-cell ${isMarked ? 'marked' : ''}`}
                  onClick={() => {
                    if (calledSet.has(num)) {
                      vibratePhone(25);
                      setManualMarked((prev) => (prev.includes(num) ? prev : [...prev, num]));
                    } else {
                      playErrorBuzz();
                    }
                  }}
                >
                  {num}
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 14 }}>
            <div className="label">Tap to Claim (Auto-Verified!)</div>
            <div className="pill-select">
              {[
                { key: 'early5', label: 'Early 5' },
                { key: 'corners', label: 'Corners' },
                { key: 'topLine', label: 'Top Line' },
                { key: 'middleLine', label: 'Mid Line' },
                { key: 'bottomLine', label: 'Bottom Line' },
                { key: 'fullHouse', label: '🏆 FULL HOUSE' }
              ].map((c) => {
                const claimedBy =
                  roomState.tambola.claims[c.key as keyof typeof roomState.tambola.claims];
                return (
                  <button
                    key={c.key}
                    className={`btn ${claimedBy ? '' : 'btn-primary'}`}
                    disabled={Boolean(claimedBy)}
                    onClick={() => send({ type: 'tambola_claim', claimType: c.key })}
                  >
                    {claimedBy ? `✅ ${c.label}` : c.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* GAME: AGE-ADAPTIVE GK & MATH QUIZ */}
      {roomState.activeGame === 'gk_math' && roomState.gkMath.question && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          {(() => {
            const q = roomState.gkMath.question;
            const activeQ = useKidsQuiz && q.kidsVariant ? q.kidsVariant : q;
            const myAnswer = roomState.gkMath.answers[me.id];
            return (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span className="tag" style={{ color: theme.accent }}>
                    {useKidsQuiz ? '🚀 Kids Smart Level' : q.category}
                  </span>
                  {q.kidsVariant && (
                    <button
                      className="btn"
                      style={{ padding: '4px 9px', fontSize: '0.75rem' }}
                      onClick={() => setUseKidsQuiz((k) => !k)}
                    >
                      Switch to {useKidsQuiz ? 'Standard' : 'Kids Level'}
                    </button>
                  )}
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', margin: '0 0 12px' }}>
                  {activeQ.question}
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activeQ.options.map((opt, idx) => {
                    const selected = myAnswer?.optionIndex === idx;
                    const showResult = roomState.gkMath.revealed;
                    const isCorrect = idx === activeQ.correctIndex;
                    return (
                      <button
                        key={idx}
                        className={`quiz-option ${
                          showResult
                            ? isCorrect
                              ? 'correct'
                              : selected
                                ? 'wrong'
                                : ''
                            : selected
                              ? 'selected'
                              : ''
                        }`}
                        disabled={Boolean(myAnswer) || showResult}
                        onClick={() => {
                          vibratePhone(30);
                          send({ type: 'gk_answer', optionIndex: idx, usesKidsVariant: useKidsQuiz });
                        }}
                      >
                        <strong style={{ color: theme.accent, marginRight: 8 }}>
                          {['A', 'B', 'C', 'D'][idx]}.
                        </strong>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {myAnswer && !roomState.gkMath.revealed && (
                  <p style={{ textAlign: 'center', color: '#7dd3fc', fontWeight: 700, marginBottom: 0 }}>
                    ✅ Locked in! Watch the TV for the reveal.
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* GAME: MEMORY & PATTERN CLASH */}
      {roomState.activeGame === 'memory' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 6px' }}>🧠 Memory Pattern</h3>
          <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--muted)' }}>
            {roomState.memory.phase === 'memorize'
              ? '👀 Look up at the TV and memorize the glowing tiles!'
              : roomState.memory.submissions[me.id]
                ? '✅ Pattern submitted! Check the TV leaderboard.'
                : `Tap ${roomState.memory.pattern.length} tiles that glowed on TV!`}
          </p>

          <div
            className="memory-grid"
            style={{ gridTemplateColumns: `repeat(${roomState.memory.gridSize}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: roomState.memory.gridSize * roomState.memory.gridSize }, (_, idx) => {
              const isPicked = memoryPicked.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`memory-cell ${isPicked ? 'picked' : ''}`}
                  disabled={roomState.memory.phase !== 'recall' || Boolean(roomState.memory.submissions[me.id])}
                  onClick={() => {
                    vibratePhone(20);
                    setMemoryPicked((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    );
                  }}
                />
              );
            })}
          </div>

          {roomState.memory.phase === 'recall' && !roomState.memory.submissions[me.id] && (
            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={() => {
                playSuccessChime();
                send({ type: 'memory_submit', cells: memoryPicked });
              }}
            >
              <CheckCircle2 size={18} /> Submit Pattern ({memoryPicked.length}/{roomState.memory.pattern.length})
            </button>
          )}
        </div>
      )}

      {/* GAME: WORD RUSH */}
      {roomState.activeGame === 'word_rush' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <h3 style={{ fontFamily: 'var(--font-display)', margin: '0 0 8px', textAlign: 'center' }}>
            🔤 Tap Letters or Type Words!
          </h3>
          <div className="scramble-tiles" style={{ marginBottom: 14 }}>
            {roomState.wordRush.letters.map((l, idx) => (
              <button
                key={`${l}-${idx}`}
                type="button"
                className="scramble-tile"
                style={{ width: 48, height: 54, fontSize: '1.4rem', cursor: 'pointer' }}
                onClick={() => setWordDraft((w) => w + l)}
              >
                {l}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!wordDraft.trim()) return;
              send({ type: 'word_rush_submit', word: wordDraft.trim() });
              setWordDraft('');
            }}
            style={{ display: 'flex', gap: 8 }}
          >
            <input
              className="input"
              value={wordDraft}
              onChange={(e) => setWordDraft(e.target.value.toUpperCase())}
              placeholder="Build 3+ letter words..."
              disabled={!roomState.wordRush.active}
            />
            <button type="submit" className="btn btn-primary" disabled={!roomState.wordRush.active}>
              Submit
            </button>
          </form>
          {!roomState.wordRush.active && (
            <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.84rem' }}>
              Waiting for Host to press Start 45s Word Sprint on TV!
            </p>
          )}
        </div>
      )}

      {/* GAME: VAULT BREAKERS PRIVATE CLUE */}
      {roomState.activeGame === 'vault' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <span className="tag" style={{ color: theme.accent }}>
            🤫 YOUR PRIVATE SECRET CLUE (READ ALOUD!)
          </span>
          <div
            style={{
              margin: '12px 0 18px',
              padding: 16,
              borderRadius: 16,
              background: 'rgba(251, 191, 36, 0.14)',
              border: '2px solid #fbbf24',
              fontSize: '1.05rem',
              fontWeight: 700
            }}
          >
            {roomState.vault.cluesByPlayer[me.id]?.clue ||
              'Talk with your teammates to combine all 4 dial clues!'}
          </div>

          <div className="label" style={{ textAlign: 'center' }}>
            Spin Any Vault Dial Together (Updates Live on TV!)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {roomState.vault.dials.map((d, idx) => (
              <div key={idx} style={{ textAlign: 'center' }}>
                <button
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={() => send({ type: 'vault_dial', dialIndex: idx, digit: (d + 1) % 10 })}
                >
                  ▲
                </button>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', margin: '6px 0', color: theme.accent }}>
                  {d}
                </div>
                <button
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={() => send({ type: 'vault_dial', dialIndex: idx, digit: (d + 9) % 10 })}
                >
                  ▼
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GAME: MILLISECOND REFLEX DUEL */}
      {roomState.activeGame === 'reflex' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <button
            className={`giant-buzzer ${
              roomState.reflex.phase === 'go'
                ? 'armed'
                : roomState.reflex.phase === 'fakeout'
                  ? 'penalty'
                  : 'locked'
            }`}
            onPointerDown={() => {
              vibratePhone(45);
              send({ type: 'reflex_tap', correctedTs: getCorrectedNow() });
            }}
          >
            <span>
              {roomState.reflex.phase === 'go'
                ? '🟢 TAP NOW!!'
                : roomState.reflex.phase === 'fakeout'
                  ? '🔵 FAKE OUT! HOLD!'
                  : roomState.reflex.phase === 'waiting'
                    ? '⏳ WAIT FOR GREEN...'
                    : 'Watch TV to Start'}
            </span>
          </button>
        </div>
      )}

      {/* GAME: AI TREASURE HUNT CLUE CARD */}
      {roomState.activeGame === 'treasure' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          {(() => {
            const step = me.treasureStep || 0;
            const clue = roomState.treasure.clues[step];
            if (!clue) {
              return (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '3rem' }}>🏆</div>
                  <h3 style={{ fontFamily: 'var(--font-display)' }}>All Clues Completed!</h3>
                  <p style={{ color: 'var(--muted)' }}>Run back to the living-room TV to celebrate!</p>
                </div>
              );
            }
            return (
              <div>
                <span className="tag" style={{ color: theme.accent }}>
                  🗺️ Clue #{clue.step} of {roomState.treasure.clues.length} ({clue.hintStyle})
                </span>
                <p style={{ fontSize: '1.15rem', fontWeight: 700, lineHeight: 1.5, margin: '12px 0' }}>
                  “{clue.hint}”
                </p>
                {(me.ageGroups.includes('kids') || me.ageGroups.includes('little')) && (
                  <div style={{ padding: 10, borderRadius: 12, background: 'rgba(56,189,248,0.16)', marginBottom: 14, fontSize: '0.88rem' }}>
                    🚀 Kids Helper: {clue.kidsHint}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!treasureCode.trim()) return;
                    send({ type: 'treasure_unlock', code: treasureCode.trim() });
                    setTreasureCode('');
                  }}
                  style={{ display: 'flex', gap: 8 }}
                >
                  <input
                    className="input"
                    value={treasureCode}
                    onChange={(e) => setTreasureCode(e.target.value)}
                    placeholder="Enter 3-digit secret code..."
                  />
                  <button type="submit" className="btn btn-primary">
                    <KeyRound size={16} /> Unlock
                  </button>
                </form>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}
