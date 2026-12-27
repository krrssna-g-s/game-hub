import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, KeyRound, Send, Sparkles, Volume2, Wifi, Zap } from 'lucide-react';
import type { AgeGroup, BuzzerSoundId, RoomState } from '../types';
import { AGE_GROUPS, AVATARS, BUZZER_SOUNDS, FUN_TEAM_NAMES, THEMES } from '../data/themes';
import { playBuzzerSound, playErrorBuzz, playSuccessChime, vibratePhone } from '../utils/sound';
import { ArcadeBuzzer3D, type Buzzer3DVariant } from './ArcadeBuzzer3D';
import { RebusRenderer } from './RebusRenderer';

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
    vibratePhone(55);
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
          <div style={{ textAlign: 'center', marginBottom: 18 }}>
            <div style={{ fontSize: '2.2rem', marginBottom: 4 }}>{theme.emoji}</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', margin: '0 0 6px' }}>
              Join the Party Room
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--muted)' }}>
              Zero install · Play solo or as a mixed-generation couch team
            </p>
          </div>

          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div>
              <label className="label" htmlFor="join-room-code">Room Code</label>
              <input
                id="join-room-code"
                className="input"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="e.g. NYE-4821"
                required
              />
            </div>

            <div>
              <span className="label">Joining As</span>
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
                <label className="label" htmlFor="join-player-name">
                  {isTeam ? 'Team Name' : 'Your Nickname'}
                </label>
                {isTeam && (
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '3px 9px', fontSize: '0.73rem', marginBottom: 6 }}
                    onClick={() =>
                      setName(FUN_TEAM_NAMES[Math.floor(Math.random() * FUN_TEAM_NAMES.length)])
                    }
                  >
                    <Sparkles size={12} /> Random Name
                  </button>
                )}
              </div>
              <input
                id="join-player-name"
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
                <label className="label" htmlFor="join-teammates">
                  Teammate Names (Optional, comma separated)
                </label>
                <input
                  id="join-teammates"
                  className="input"
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  placeholder="e.g. Grandpa, Aarav, Mom"
                />
              </div>
            )}

            <div>
              <span className="label">
                {isTeam
                  ? 'Age Groups on Your Team (Select ALL that apply)'
                  : 'Your Age Group (For Smart Leveling)'}
              </span>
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
              <span className="label">Pick Avatar</span>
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
              <span className="label">Custom Buzzer Sound (Tap to Preview)</span>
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

            <button
              id="join-room-submit"
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={!connected}
            >
              <Zap size={18} />
              {connected ? 'Enter Live Game Room' : 'Connecting...'}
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
  const isMyTurnResponder =
    myBuzzIndex >= 0 && myBuzzIndex === roomState.buzzer.activeResponderIndex;

  const calledSet = new Set(roomState.tambola.calledNumbers);
  const activeMarkedSet = autoMarkTambola
    ? calledSet
    : new Set(manualMarked.filter((n) => calledSet.has(n)));

  const buzzerVariant: Buzzer3DVariant = isPenalized
    ? 'penalty'
    : (myBuzzIndex === 0 && roomState.buzzer.status === 'resolved') || isMyTurnResponder
      ? 'winner'
      : myBuzzIndex > 0
        ? 'runnerup'
        : roomState.buzzer.status === 'armed' || roomState.buzzer.status === 'arbitrating'
          ? 'armed'
          : 'locked';

  const buzzerHeadline = isPenalized
    ? 'LOCKED!'
    : buzzerVariant === 'winner'
      ? isMyTurnResponder && myBuzzIndex > 0
        ? 'YOUR TURN!'
        : 'YOU’RE #1!'
      : myBuzzEntry
        ? `RANK #${myBuzzIndex + 1}`
        : buzzerVariant === 'armed'
          ? 'BUZZ!'
          : 'HOLD';

  const buzzerSublabel = isPenalized
    ? 'Early Tap Penalty'
    : buzzerVariant === 'winner'
      ? '0 ms · Speak Up!'
      : myBuzzEntry
        ? `+${myBuzzEntry.deltaMs} ms behind #1`
        : buzzerVariant === 'armed'
          ? 'Tap Dome Fast'
          : 'Waiting for Host';

  const buzzerLedText = isPenalized
    ? 'PENALTY · 1.5S LOCKOUT'
    : buzzerVariant === 'winner'
      ? 'FASTEST THUMB · #1 ON TV'
      : myBuzzEntry
        ? `BUZZED #${myBuzzIndex + 1} · +${myBuzzEntry.deltaMs} MS`
        : buzzerVariant === 'armed'
          ? `LIVE · SYNCED ${rttMs}MS RTT`
          : `STANDBY · ROOM ${roomState.code}`;

  return (
    <div className="phone-shell">
      {/* Player Identity & Millisecond Sync Header */}
      <div
        className="glass-card"
        style={{
          padding: '13px 16px',
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: theme.cardBg
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            className="player-color-dot"
            style={{ width: 12, height: 12, background: me.color, boxShadow: `0 0 10px ${me.color}` }}
          />
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>{me.avatar}</span>
              <span>{me.name}</span>
              {me.isTeam && <span className="age-chip">TEAM</span>}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Wifi size={11} color="#4ade80" />
              <span>
                RTT {rttMs}ms · Offset {clockOffsetMs >= 0 ? `+${clockOffsetMs}` : clockOffsetMs}ms
              </span>
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', color: theme.accent }}>
            {me.score} pts
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>{roomState.code}</div>
        </div>
      </div>

      {/* GAME: LOBBY WAITING (WITH INTERACTIVE 3D TEST BUZZER!) */}
      {roomState.activeGame === 'lobby' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <div className="live-question-card" style={{ marginBottom: 14 }}>
            <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
              <span>{theme.emoji} Connected to {roomState.code}</span>
            </div>
            <h2 className="live-question-title">Warm Up Your 3D Buzzer!</h2>
            <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: '0.86rem' }}>
              Your phone is synced to the millisecond clock. Test your buzzer below while the Host picks a game!
            </p>
          </div>

          <ArcadeBuzzer3D
            id="lobby-warmup-buzzer"
            variant="armed"
            headline="TEST"
            sublabel="Tap for Sound"
            ledReadout={`READY · ${me.buzzerSound.toUpperCase()} SFX`}
            size="compact"
            onPress={() => {
              playBuzzerSound(me.buzzerSound);
              vibratePhone(45);
            }}
          />

          <button
            type="button"
            className="btn"
            onClick={() => {
              playBuzzerSound(me.buzzerSound);
              vibratePhone(40);
            }}
          >
            <Volume2 size={15} /> Preview My Buzzer Audio
          </button>
        </div>
      )}

      {/* GAME 1: UNIVERSAL MILLISECOND BUZZER + LIVE QUESTION ON PHONE */}
      {roomState.activeGame === 'buzzer' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div className="live-question-card" style={{ textAlign: 'center' }}>
            <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
              <span>🚨 Live Round Prompt</span>
            </div>
            <h2 className="live-question-title">{roomState.buzzer.questionLabel}</h2>
          </div>

          <ArcadeBuzzer3D
            id="universal-3d-buzzer"
            variant={buzzerVariant}
            headline={buzzerHeadline}
            sublabel={buzzerSublabel}
            ledReadout={buzzerLedText}
            disabled={isPenalized}
            onPress={handleBuzz}
          />

          {roomState.buzzer.entries.length > 0 && (
            <div className="podium-list">
              {roomState.buzzer.entries.slice(0, 4).map((entry, idx) => (
                <div
                  key={entry.playerId}
                  className={`podium-item ${idx === roomState.buzzer.activeResponderIndex ? 'first' : ''}`}
                  style={{ padding: '10px 14px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800 }}>
                    <span className="player-color-dot" style={{ background: entry.color }} />
                    <span>
                      #{idx + 1} {entry.avatar} {entry.playerName}
                    </span>
                  </div>
                  <span className="ms-badge" style={{ fontSize: '0.8rem' }}>
                    {idx === 0 ? '0 ms · 1ST' : `+${entry.deltaMs} ms`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* GAME 2: GUESS THE WORD & EMOJI — LIVE PUZZLE ON PHONE + 3D BUZZER! */}
      {roomState.activeGame === 'emoji_word' && roomState.emojiWord.currentItem && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div className="live-question-card">
            <div className="live-question-eyebrow">
              <span>{roomState.emojiWord.currentItem.roundTitle}</span>
              <span>
                #{roomState.emojiWord.index + 1}/{roomState.emojiWord.totalItems}
              </span>
            </div>

            {/* Renders the exact Emoji Clue, Scrambled Tiles, or Visual Rebus right on the phone! */}
            <RebusRenderer
              item={roomState.emojiWord.currentItem}
              accent={theme.accent}
              compact
            />

            {roomState.emojiWord.showKidsHint && roomState.emojiWord.currentItem.kidsHint && (
              <div
                style={{
                  marginTop: 10,
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: 'rgba(56, 189, 248, 0.16)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#bae6fd',
                  fontWeight: 700,
                  fontSize: '0.84rem',
                  textAlign: 'center'
                }}
              >
                🚀 Kids Hint: {roomState.emojiWord.currentItem.kidsHint}
              </div>
            )}

            {roomState.emojiWord.revealed && (
              <div
                style={{
                  marginTop: 12,
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, rgba(34, 197, 94, 0.28), rgba(251, 191, 36, 0.2))',
                  border: '1px solid rgba(74, 222, 128, 0.6)',
                  textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#bbf7d0' }}>
                  {roomState.emojiWord.solvedBy
                    ? `🎉 SOLVED BY ${roomState.emojiWord.solvedBy.toUpperCase()}!`
                    : 'ANSWER REVEALED'}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', marginTop: 2 }}>
                  {roomState.emojiWord.currentItem.answer}
                </div>
              </div>
            )}
          </div>

          <ArcadeBuzzer3D
            id="emoji-3d-buzzer"
            variant={buzzerVariant}
            headline={buzzerHeadline}
            sublabel={buzzerSublabel}
            ledReadout={buzzerLedText}
            size="compact"
            disabled={isPenalized || roomState.emojiWord.revealed}
            onPress={handleBuzz}
          />

          {!roomState.emojiWord.revealed && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!emojiGuess.trim()) return;
                send({ type: 'emoji_guess', guess: emojiGuess.trim() });
                setEmojiGuess('');
              }}
              style={{ display: 'flex', gap: 8, marginTop: 4 }}
            >
              <input
                className="input"
                value={emojiGuess}
                onChange={(e) => setEmojiGuess(e.target.value)}
                placeholder="Or type exact answer for instant +100 pts..."
              />
              <button type="submit" className="btn btn-primary" aria-label="Submit Answer">
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      )}

      {/* GAME 3: TAMBOLA / HOUSIE TICKET + LIVE CALL CARD */}
      {roomState.activeGame === 'tambola' && me.tambolaTicket && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div
            className="live-question-card"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '14px 16px'
            }}
          >
            <div>
              <div className="live-question-eyebrow" style={{ marginBottom: 4 }}>
                <span>🎱 Live Caller Ball ({roomState.tambola.calledNumbers.length}/90)</span>
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                Last 5:{' '}
                <strong style={{ color: '#fff' }}>
                  {roomState.tambola.calledNumbers.slice(-5).reverse().join(' · ') || 'Waiting'}
                </strong>
              </div>
            </div>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: `linear-gradient(145deg, ${theme.accent}, ${theme.accentSecondary})`,
                color: '#0f172a',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: '1.65rem',
                fontWeight: 800,
                boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
                flexShrink: 0
              }}
            >
              {roomState.tambola.currentNumber ?? '--'}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: '0.92rem' }}>🎟️ Your Tambola Ticket</strong>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}>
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
            <span className="label">Tap to Claim Prize (Server Verified)</span>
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
                    type="button"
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

      {/* GAME 4: AGE-ADAPTIVE GK & MATH — LIVE QUESTION + 3D BUZZER + OPTIONS! */}
      {roomState.activeGame === 'gk_math' && roomState.gkMath.question && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          {(() => {
            const q = roomState.gkMath.question;
            const activeQ = useKidsQuiz && q.kidsVariant ? q.kidsVariant : q;
            const myAnswer = roomState.gkMath.answers[me.id];
            return (
              <div>
                <div className="live-question-card">
                  <div className="live-question-eyebrow">
                    <span>{useKidsQuiz ? '🚀 Kids Smart Level' : q.category}</span>
                    {q.kidsVariant && (
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '3px 9px', fontSize: '0.72rem' }}
                        onClick={() => setUseKidsQuiz((k) => !k)}
                      >
                        Switch to {useKidsQuiz ? 'Standard' : 'Kids Level'}
                      </button>
                    )}
                  </div>
                  <h2 className="live-question-title">{activeQ.question}</h2>
                </div>

                {/* Compact 3D Buzzer right under the question for fastest-finger buzz-in! */}
                <ArcadeBuzzer3D
                  id="gk-3d-buzzer"
                  variant={buzzerVariant}
                  headline={buzzerHeadline}
                  sublabel={buzzerSublabel}
                  ledReadout={buzzerLedText}
                  size="compact"
                  disabled={isPenalized || roomState.gkMath.revealed}
                  onPress={handleBuzz}
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 6 }}>
                  {activeQ.options.map((opt, idx) => {
                    const selected = myAnswer?.optionIndex === idx;
                    const showResult = roomState.gkMath.revealed;
                    const isCorrect = idx === activeQ.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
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
                        <span className="quiz-option-letter" style={{ color: theme.accent }}>
                          {['A', 'B', 'C', 'D'][idx]}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {myAnswer && !roomState.gkMath.revealed && (
                  <p style={{ textAlign: 'center', color: '#7dd3fc', fontWeight: 700, margin: '12px 0 0' }}>
                    ✅ Answer locked in! Waiting for reveal...
                  </p>
                )}

                {roomState.gkMath.revealed && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: '12px 14px',
                      borderRadius: 14,
                      background: 'rgba(251, 191, 36, 0.14)',
                      border: '1px solid rgba(251, 191, 36, 0.4)',
                      fontSize: '0.86rem',
                      lineHeight: 1.45
                    }}
                  >
                    <strong>💡 Did You Know?</strong> {q.didYouKnow}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* GAME 5: MEMORY & PATTERN CLASH */}
      {roomState.activeGame === 'memory' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          <div className="live-question-card">
            <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
              <span>🧠 Round #{roomState.memory.round} · {roomState.memory.gridSize}×{roomState.memory.gridSize} Grid</span>
            </div>
            <h2 className="live-question-title">
              {roomState.memory.phase === 'memorize'
                ? '👀 Watch TV & Memorize Tiles!'
                : roomState.memory.submissions[me.id]
                  ? '✅ Pattern Locked In!'
                  : `Tap the ${roomState.memory.pattern.length} Glowing Tiles!`}
            </h2>
          </div>

          <div
            className="memory-grid"
            style={{ gridTemplateColumns: `repeat(${roomState.memory.gridSize}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: roomState.memory.gridSize * roomState.memory.gridSize }, (_, idx) => {
              const isPicked = memoryPicked.includes(idx);
              const isRevealedLit =
                roomState.memory.phase === 'reveal' && roomState.memory.pattern.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`memory-cell ${isRevealedLit ? 'lit' : isPicked ? 'picked' : ''}`}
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
              type="button"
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

      {/* GAME 6: WORD RUSH */}
      {roomState.activeGame === 'word_rush' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div className="live-question-card" style={{ textAlign: 'center' }}>
            <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
              <span>🔤 45-Second Word Sprint</span>
            </div>
            <h2 className="live-question-title" style={{ fontSize: '1.15rem' }}>
              {roomState.wordRush.themeHint}
            </h2>
          </div>

          <div className="scramble-tiles" style={{ marginBottom: 14 }}>
            {roomState.wordRush.letters.map((l, idx) => (
              <button
                key={`${l}-${idx}`}
                type="button"
                className="scramble-tile"
                style={{ width: 46, height: 52, fontSize: '1.35rem', cursor: 'pointer' }}
                onClick={() => {
                  vibratePhone(15);
                  setWordDraft((w) => w + l);
                }}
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
              placeholder="Tap tiles or type 3+ letter words..."
              disabled={!roomState.wordRush.active}
            />
            <button type="submit" className="btn btn-primary" disabled={!roomState.wordRush.active}>
              Submit
            </button>
          </form>
          {(roomState.wordRush.submissions[me.id] || []).length > 0 && (
            <div style={{ marginTop: 12, fontSize: '0.82rem', color: '#a7f3d0' }}>
              Your words: <strong>{(roomState.wordRush.submissions[me.id] || []).join(' · ')}</strong>
            </div>
          )}
          {!roomState.wordRush.active && (
            <p style={{ textAlign: 'center', color: 'var(--muted)', fontSize: '0.84rem', marginBottom: 0 }}>
              Waiting for Host to press Start 45s Word Sprint!
            </p>
          )}
        </div>
      )}

      {/* GAME 7: VAULT BREAKERS PRIVATE CLUE */}
      {roomState.activeGame === 'vault' && (
        <div className="glass-card" style={{ background: theme.cardBg }}>
          <div className="live-question-card">
            <div className="live-question-eyebrow">
              <span>🔐 {roomState.vault.missionTitle}</span>
            </div>
            <h2 className="live-question-title" style={{ fontSize: '1.15rem' }}>
              {roomState.vault.cluesByPlayer[me.id]?.clue ||
                'Talk with your teammates to combine all 4 dial clues!'}
            </h2>
          </div>

          <span className="label" style={{ textAlign: 'center' }}>
            Spin Any Vault Dial Together (Updates Live on TV)
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {roomState.vault.dials.map((d, idx) => (
              <div key={idx} style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  className="btn"
                  style={{ width: '100%' }}
                  onClick={() => send({ type: 'vault_dial', dialIndex: idx, digit: (d + 1) % 10 })}
                >
                  ▲
                </button>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', margin: '8px 0', color: theme.accent }}>
                  {d}
                </div>
                <button
                  type="button"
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

      {/* GAME 8: MILLISECOND REFLEX DUEL WITH 3D ARCADE BUZZER! */}
      {roomState.activeGame === 'reflex' && (
        <div className="glass-card" style={{ textAlign: 'center', background: theme.cardBg }}>
          {(() => {
            const myResult = roomState.reflex.results.find((r) => r.playerId === me.id);
            const reflexVariant: Buzzer3DVariant = myResult
              ? myResult.falseStart
                ? 'penalty'
                : 'winner'
              : roomState.reflex.phase === 'go'
                ? 'armed'
                : roomState.reflex.phase === 'fakeout'
                  ? 'fakeout'
                  : 'locked';

            return (
              <>
                <div className="live-question-card">
                  <div className="live-question-eyebrow" style={{ justifyContent: 'center' }}>
                    <span>⚡ Millisecond Reflex Showdown</span>
                  </div>
                  <h2 className="live-question-title">
                    {roomState.reflex.phase === 'go'
                      ? '🟢 GREEN LIGHT — SLAM THE BUZZER!'
                      : roomState.reflex.phase === 'fakeout'
                        ? '🔵 FAKE-OUT! DO NOT PRESS!'
                        : roomState.reflex.phase === 'waiting'
                          ? '⏳ HANDS READY… WAIT FOR GREEN!'
                          : 'Watch Host Screen for Next Round'}
                  </h2>
                </div>

                <ArcadeBuzzer3D
                  id="reflex-3d-buzzer"
                  variant={reflexVariant}
                  headline={
                    myResult
                      ? myResult.falseStart
                        ? 'TOO EARLY!'
                        : `${myResult.reactionMs} MS`
                      : roomState.reflex.phase === 'go'
                        ? 'TAP NOW!'
                        : roomState.reflex.phase === 'fakeout'
                          ? 'HOLD!'
                          : 'WAIT'
                  }
                  sublabel={
                    myResult
                      ? myResult.falseStart
                        ? 'False Start Penalty'
                        : 'Exact Reaction Time'
                      : 'Millisecond Calibrated'
                  }
                  ledReadout={
                    myResult
                      ? myResult.falseStart
                        ? 'FALSE START RECORDED'
                        : `REACTION · ${myResult.reactionMs} MS`
                      : `ARMED · ${rttMs}MS RTT`
                  }
                  disabled={Boolean(myResult) || roomState.reflex.phase === 'idle'}
                  onPress={() => {
                    vibratePhone(55);
                    if (roomState.reflex.phase === 'go') {
                      playBuzzerSound(me.buzzerSound);
                    } else {
                      playErrorBuzz();
                    }
                    send({ type: 'reflex_tap', correctedTs: getCorrectedNow() });
                  }}
                />
              </>
            );
          })()}
        </div>
      )}

      {/* GAME 9: AI TREASURE HUNT CLUE CARD */}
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
                <div className="live-question-card">
                  <div className="live-question-eyebrow">
                    <span>
                      🗺️ Clue #{clue.step} of {roomState.treasure.clues.length} ({clue.hintStyle})
                    </span>
                  </div>
                  <h2 className="live-question-title" style={{ fontSize: '1.22rem' }}>
                    “{clue.hint}”
                  </h2>
                  {(me.ageGroups.includes('kids') || me.ageGroups.includes('little')) && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: '8px 12px',
                        borderRadius: 10,
                        background: 'rgba(56,189,248,0.16)',
                        fontSize: '0.85rem',
                        color: '#bae6fd',
                        fontWeight: 700
                      }}
                    >
                      🚀 Kids Helper: {clue.kidsHint}
                    </div>
                  )}
                </div>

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
                    placeholder="Enter 3-digit secret slip code..."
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
