import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Gamepad2, KeyRound, Lock, Send, Sparkles, Tv, Volume2, Wifi } from 'lucide-react';
import type {
  AgeGroup,
  AiClientConfig,
  BuzzerSoundId,
  ClubRecordDoc,
  RoomState,
  ScheduledPartyDoc
} from '../types';
import { AGE_GROUPS, BUZZER_SOUNDS, LOCATIONS, THEMES } from '../data/themes';
import { PROFILE_AVATARS } from '../data/profileAvatars';
import { playBuzzerSound, playErrorBuzz, playSuccessChime, unlockAudio, vibratePhone } from '../utils/sound';
import { ArcadeBuzzer3D, type Buzzer3DVariant } from './ArcadeBuzzer3D';
import { RebusRenderer } from './RebusRenderer';
import { BlindHostDrawer, MobileHostRemote } from './MobileHostRemote';
import { WooplioMobileHeader } from './shared/WooplioMobileHeader';
import { PlayerAvatar } from './shared/PlayerAvatar';
import { ProfileAvatarPicker } from './shared/ProfileAvatarPicker';

/** Canonical single-line mobile header title per active game (zero truncation). */
const MOBILE_GAME_TITLES: Record<string, string> = {
  lobby: 'Connected',
  icon_puzzle: 'Icon Puzzles',
  word_scramble: 'Word Scrambles',
  tambola: '90-Ball Bingo',
  gk_math: 'GK & Math',
  buzzer: 'Buzzer',
  memory: 'Memory Clash',
  word_rush: 'Word Rush',
  vault: 'Vault Breakers',
  reflex: 'Reflex Duel',
  treasure: 'Treasure Hunt'
};

interface Props {
  initialRoomCode: string;
  defaultHostRemote?: boolean;
  isHostRemoteClaimed?: boolean;
  roomState: RoomState | null;
  playerId: string | null;
  connected: boolean;
  rttMs: number;
  clockOffsetMs: number;
  earlyLockoutUntil: number;
  lastError: string | null;
  send: (payload: Record<string, unknown>) => void;
  getCorrectedNow: () => number;
  user: User | null;
  savedClubRecords: ClubRecordDoc[];
  savedParties: ScheduledPartyDoc[];
  onSignIn: () => void;
}

export function PhoneControllerView({
  initialRoomCode,
  defaultHostRemote = false,
  isHostRemoteClaimed,
  roomState,
  playerId,
  connected,
  rttMs,
  clockOffsetMs,
  earlyLockoutUntil,
  lastError,
  send,
  getCorrectedNow,
  user,
  savedClubRecords,
  savedParties,
  onSignIn
}: Props) {
  const [phoneTab, setPhoneTab] = useState<'player' | 'host_remote'>(
    defaultHostRemote ? 'host_remote' : 'player'
  );
  const [isHostClaimed, setIsHostClaimed] = useState(false);
  const effectiveHostClaimed = isHostRemoteClaimed ?? isHostClaimed;
  const [refereeOnly, setRefereeOnly] = useState(false);

  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [isTeam, setIsTeam] = useState(false);
  const [name, setName] = useState('');
  const [membersText, setMembersText] = useState('');
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>(['adults']);
  const [avatar, setAvatar] = useState(PROFILE_AVATARS[0].id);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [buzzerSound, setBuzzerSound] = useState<BuzzerSoundId>('ding');
  const [joined, setJoined] = useState(false);

  // Per-game phone state
  const [puzzleGuess, setPuzzleGuess] = useState('');
  const [autoMarkTambola, setAutoMarkTambola] = useState(false);
  const [memoryPicked, setMemoryPicked] = useState<number[]>([]);
  const [wordDraft, setWordDraft] = useState('');
  const [wordRushSecondsLeft, setWordRushSecondsLeft] = useState(0);
  const [treasureCode, setTreasureCode] = useState('');
  const [useKidsQuiz, setUseKidsQuiz] = useState(false);
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    if (earlyLockoutUntil > Date.now()) {
      playErrorBuzz();
      vibratePhone([80, 50, 80]);
      setNowTs(Date.now());
      const id = setInterval(() => {
        const now = Date.now();
        setNowTs(now);
        if (now >= earlyLockoutUntil) {
          clearInterval(id);
        }
      }, 120);
      return () => clearInterval(id);
    }
  }, [earlyLockoutUntil]);

  useEffect(() => {
    setMemoryPicked([]);
  }, [roomState?.memory.round]);

  useEffect(() => {
    setPuzzleGuess('');
  }, [roomState?.iconPuzzle.index, roomState?.wordScramble.index, roomState?.activeGame]);

  const wordRushActive = roomState?.activeGame === 'word_rush' && Boolean(roomState?.wordRush.active);
  const wordRushEndsAt = roomState?.wordRush.endsAt ?? null;
  const wordRushLettersKey = roomState?.wordRush.letters.join('') || '';

  useEffect(() => {
    setWordDraft('');
  }, [wordRushEndsAt, wordRushLettersKey, roomState?.activeGame]);

  useEffect(() => {
    if (!wordRushActive || !wordRushEndsAt) {
      setWordRushSecondsLeft(0);
      return;
    }
    const update = () => {
      const remaining = Math.max(0, Math.ceil((wordRushEndsAt - getCorrectedNow()) / 1000));
      setWordRushSecondsLeft(remaining);
      return remaining;
    };
    update();
    const id = setInterval(() => {
      if (update() <= 0) {
        clearInterval(id);
      }
    }, 250);
    return () => clearInterval(id);
  }, [wordRushActive, wordRushEndsAt, getCorrectedNow]);

  const me = useMemo(() => {
    if (!roomState || !playerId) return null;
    return roomState.players.find((p) => p.id === playerId) || null;
  }, [roomState, playerId]);

  const initializedKidsPlayerRef = useRef<string | null>(null);
  useEffect(() => {
    if (!playerId) {
      initializedKidsPlayerRef.current = null;
      return;
    }
    if (initializedKidsPlayerRef.current === playerId) return;
    if (!me) return;
    initializedKidsPlayerRef.current = playerId;
    const hasKid = me.ageGroups.includes('kids') || me.ageGroups.includes('little');
    setUseKidsQuiz(hasKid && !me.ageGroups.includes('adults') && !me.ageGroups.includes('teens'));
  }, [playerId, me]);

  const myMemorySub =
    roomState?.activeGame === 'memory' && playerId
      ? roomState.memory.submissions[playerId]
      : undefined;
  const chimedMemoryRoundRef = useRef<number | null>(null);
  useEffect(() => {
    if (!roomState || roomState.activeGame !== 'memory') return;
    if (myMemorySub?.correct && chimedMemoryRoundRef.current !== roomState.memory.round) {
      chimedMemoryRoundRef.current = roomState.memory.round;
      playSuccessChime();
    }
  }, [roomState?.activeGame, roomState?.memory.round, myMemorySub?.correct]);

  const theme = THEMES[roomState?.themeId || 'studio'] || THEMES.studio;
  const location = LOCATIONS[roomState?.locationId || 'us'] || LOCATIONS.us;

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
    const cleanRoom = roomCode.trim();
    const cleanName = name.trim() || (isTeam ? location.teamNames[0] : 'Player 1');
    if (!cleanRoom) return;
    unlockAudio();
    playBuzzerSound(buzzerSound);
    send({
      type: 'player_join',
      code: cleanRoom,
      name: cleanName,
      isTeam,
      members: membersText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ageGroups,
      avatar,
      ...(avatarUrl ? { avatarUrl } : {}),
      buzzerSound,
      rttMs
    });
    setJoined(true);
  };

  const handleBuzz = () => {
    if (!connected) return;
    unlockAudio();
    const correctedTs = getCorrectedNow();
    vibratePhone(55);
    if (roomState?.buzzer.status === 'armed' || roomState?.buzzer.status === 'arbitrating') {
      playBuzzerSound(me?.buzzerSound || buzzerSound);
    }
    send({ type: 'buzz_press', correctedTs });
  };

  const handleClaimRoom = (hostName: string, refOnly: boolean, aiCfg: AiClientConfig | null) => {
    const cleanRoom = roomCode.trim();
    if (!cleanRoom) return;
    send({
      type: 'host_claim_room',
      code: cleanRoom,
      hostName,
      refereeOnly: refOnly,
      aiConfig: aiCfg
    });
    setIsHostClaimed(true);
  };

  const handleReleaseRoom = () => {
    send({ type: 'host_release_remote' });
    setIsHostClaimed(false);
  };

  const modeSwitcher = (
    <div className="phone-mode-switch" role="tablist" aria-label="Phone controller mode">
      <button
        type="button"
        role="tab"
        aria-selected={phoneTab === 'player'}
        className={`phone-mode-btn ${phoneTab === 'player' ? 'is-active' : ''}`}
        onClick={() => setPhoneTab('player')}
      >
        <Gamepad2 size={14} /> Player Pad
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={phoneTab === 'host_remote'}
        className={`phone-mode-btn ${phoneTab === 'host_remote' ? 'is-active' : ''}`}
        onClick={() => setPhoneTab('host_remote')}
      >
        <Tv size={14} /> Host Remote {effectiveHostClaimed ? '●' : ''}
      </button>
    </div>
  );

  // ===================== MOBILE HOST REMOTE SCREEN =====================
  if (phoneTab === 'host_remote') {
    return (
      <div className="phone-shell">
        {modeSwitcher}
        {lastError && (
          <div className="error-banner" role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Lock size={16} style={{ flexShrink: 0 }} />
            <span>{lastError}</span>
          </div>
        )}
        <MobileHostRemote
          roomCode={roomCode}
          onRoomCodeChange={setRoomCode}
          roomState={roomState}
          connected={connected}
          isClaimed={effectiveHostClaimed}
          refereeOnly={refereeOnly}
          onRefereeOnlyChange={setRefereeOnly}
          onClaimRoom={handleClaimRoom}
          onReleaseRoom={handleReleaseRoom}
          onSwitchToPlayerJoin={() => setPhoneTab('player')}
          send={send}
          user={user}
          savedClubRecords={savedClubRecords}
          savedParties={savedParties}
          onSignIn={onSignIn}
        />
        {effectiveHostClaimed && roomState && roomState.activeGame !== 'lobby' && (
          <BlindHostDrawer roomState={roomState} send={send} />
        )}
      </div>
    );
  }

  // ===================== JOIN FORM SCREEN =====================
  if (!joined || !me || !roomState) {
    return (
      <div className="phone-shell">
        {modeSwitcher}
        <WooplioMobileHeader
          title="Wooplio"
          rightSlot={
            <span className="cg-mob-header__tag">
              {roomCode || 'Friday Movie Night'}
            </span>
          }
        />

        <div className="glass-card phone-join-card">
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontFamily: 'var(--cg-font)', fontSize: '1.45rem', margin: '0 0 4px', letterSpacing: '-0.02em' }}>
              Join the Game Room
            </h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--muted)' }}>
              Enter the room name or code shown on your TV
            </p>
          </div>

          {lastError && (
            <div className="error-banner" role="alert" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={16} style={{ flexShrink: 0 }} />
              <span>{lastError}</span>
            </div>
          )}

          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="label">Room Name or Code (shown on TV)</label>
              <input
                className="input"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder="e.g. Friday Movie Night or PLAY-7459"
                maxLength={48}
                required
              />
            </div>

            <div>
              <label className="label">Joining As</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`pill-option ${!isTeam ? 'selected' : ''}`}
                  style={{ justifyContent: 'center' }}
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
                  style={{ justifyContent: 'center' }}
                  onClick={() => setIsTeam(true)}
                >
                  👨‍👩‍👧‍👦 Family / Friends Team
                </button>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="label">{isTeam ? 'Team Name' : 'Your Name / Nickname'}</label>
                {isTeam && (
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 10px', fontSize: '0.74rem', marginBottom: 6 }}
                    onClick={() =>
                      setName(location.teamNames[Math.floor(Math.random() * location.teamNames.length)])
                    }
                  >
                    🎲 Random Name
                  </button>
                )}
              </div>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isTeam ? `e.g. ${location.teamNames[0]}` : 'e.g. Alex, Maya, Sam...'}
                maxLength={36}
                required
              />
            </div>

            {isTeam && (
              <div>
                <label className="label">Team Members (optional, comma-separated)</label>
                <input
                  className="input"
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  placeholder="e.g. Mom, Dad, Leo (9), Mia (14)"
                />
              </div>
            )}

            <div>
              <label className="label">
                {isTeam ? 'Ages on Your Team (multi-select)' : 'Your Age Group'}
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
              <label className="label">Profile Picture</label>
              <ProfileAvatarPicker
                selectedAvatarId={avatar}
                customPhotoUrl={avatarUrl}
                onSelectPreset={(presetId) => {
                  setAvatar(presetId);
                  setAvatarUrl('');
                }}
                onSelectCustomPhoto={(dataUrl) => {
                  setAvatarUrl(dataUrl);
                }}
              />
            </div>

            <div>
              <label className="label">Buzzer Sound</label>
              <div className="pill-select">
                {BUZZER_SOUNDS.map((bs) => (
                  <button
                    key={bs.id}
                    type="button"
                    className={`pill-option ${buzzerSound === bs.id ? 'selected' : ''}`}
                    onClick={() => {
                      setBuzzerSound(bs.id);
                      playBuzzerSound(bs.id);
                    }}
                  >
                    {bs.emoji} {bs.label}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={!connected}>
              <Sparkles size={18} /> {connected ? `Join ${roomCode.trim() || 'Live Party Room'}` : 'Connecting...'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ===================== LIVE CONNECTED CONTROLLER =====================
  const inLockout = earlyLockoutUntil > nowTs;
  const bz = roomState.buzzer;
  const myBuzzIdx = bz.entries.findIndex((e) => e.playerId === me.id);
  const myBuzz = myBuzzIdx >= 0 ? bz.entries[myBuzzIdx] : null;
  const isFirst = bz.status === 'resolved' && myBuzzIdx >= 0 && myBuzzIdx === bz.activeResponderIndex;
  const isPassed = bz.status === 'resolved' && myBuzzIdx >= 0 && myBuzzIdx < bz.activeResponderIndex;
  const isRunnerUp = bz.status === 'resolved' && myBuzzIdx > bz.activeResponderIndex;
  const buzzerDisabled =
    !connected ||
    inLockout ||
    bz.status === 'resolved' ||
    (bz.status === 'arbitrating' && myBuzzIdx >= 0);

  let buzzerVariant: Buzzer3DVariant = 'locked';
  let buzzerHeadline = 'LOCKED';
  let buzzerSublabel = 'Waiting for host to arm';
  if (inLockout) {
    buzzerVariant = 'penalty';
    buzzerHeadline = 'LOCKED OUT!';
    buzzerSublabel = 'Early buzz penalty (1.5s)';
  } else if (isFirst) {
    buzzerVariant = 'winner';
    buzzerHeadline = bz.activeResponderIndex === 0 ? 'YOU’RE #1!' : 'YOUR TURN!';
    buzzerSublabel = 'Speak your answer loud!';
  } else if (isPassed) {
    buzzerVariant = 'locked';
    buzzerHeadline = 'PASSED';
    buzzerSublabel = 'Host passed to next player';
  } else if (isRunnerUp && myBuzz) {
    buzzerVariant = 'runnerup';
    buzzerHeadline = `#${myBuzzIdx + 1} IN QUEUE`;
    buzzerSublabel = `+${myBuzz.deltaMs}ms behind #1`;
  } else if (bz.status === 'arbitrating' && myBuzzIdx >= 0) {
    buzzerVariant = 'runnerup';
    buzzerHeadline = 'BUZZED IN!';
    buzzerSublabel = 'Syncing fastest buzz...';
  } else if (bz.status === 'armed' || bz.status === 'arbitrating') {
    buzzerVariant = 'armed';
    buzzerHeadline = 'BUZZ IN!';
    buzzerSublabel = 'Tap fast to lock your spot';
  }

  const ledReadout = `SYNC ${clockOffsetMs >= 0 ? '+' : ''}${clockOffsetMs}ms · RTT ${rttMs}ms`;

  const activeTitle = MOBILE_GAME_TITLES[roomState.activeGame] || 'Wooplio';
  const activeStatusTag =
    roomState.activeGame === 'icon_puzzle'
      ? `${roomState.iconPuzzle.index + 1}/${Math.max(1, roomState.iconPuzzle.totalItems)}`
      : roomState.activeGame === 'word_scramble'
        ? `${roomState.wordScramble.index + 1}/${Math.max(1, roomState.wordScramble.totalItems)}`
        : roomState.activeGame === 'tambola'
          ? `${roomState.tambola.calledNumbers.length}/90`
          : roomState.activeGame === 'word_rush' && roomState.wordRush.active
            ? `${wordRushSecondsLeft}s`
            : undefined;

  return (
    <div className="phone-shell">
      <WooplioMobileHeader
        title={activeTitle}
        statusTag={activeStatusTag}
        player={{
          name: me.name,
          avatar: me.avatar,
          avatarUrl: me.avatarUrl,
          score: me.score
        }}
      />
      {modeSwitcher}
      {/* Compact Player Status Strip */}
      <div
        className="glass-card"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <PlayerAvatar
            name={me.name}
            avatar={me.avatar}
            avatarUrl={me.avatarUrl}
            size={38}
            highlighted
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.94rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {me.name}
            </div>
            <div
              style={{
                fontSize: '0.74rem',
                color: connected ? 'var(--muted)' : '#FF6B6B',
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <Wifi size={12} color={connected ? '#FFFFFF' : '#FF453A'} />{' '}
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {connected ? `${roomState.roomName || roomState.code} · ${rttMs}ms` : 'Reconnecting…'}
              </span>
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="cg-tabular" style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 700, color: '#FFFFFF' }}>
            {me.score} pts
          </div>
          <button
            type="button"
            className="btn"
            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
            onClick={() => playBuzzerSound(me.buzzerSound)}
          >
            <Volume2 size={11} /> Test Sound
          </button>
        </div>
      </div>

      {/* GAME 0: LOBBY WAITING SCREEN */}
      {roomState.activeGame === 'lobby' && (
        <div className="phone-question-card" style={{ padding: 28 }}>
          <div style={{ fontSize: '2.6rem' }}>{theme.emoji}</div>
          <h2 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>You’re In!</h2>
          <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.92rem' }}>
            Watch the TV screen — the host is selecting the first game and round settings!
          </p>
          <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
            {roomState.players.length} players connected
          </span>
        </div>
      )}

      {/* GAME 1 & 2: ICON & PICTURE PUZZLES / WORD SCRAMBLES (Live Question + 3D Buzzer!) */}
      {(roomState.activeGame === 'icon_puzzle' || roomState.activeGame === 'word_scramble') && (() => {
        const isIcon = roomState.activeGame === 'icon_puzzle';
        const deck = isIcon ? roomState.iconPuzzle : roomState.wordScramble;
        const item = deck.currentItem;
        const guessEvent = isIcon ? 'icon_guess' : 'scramble_guess';

        return (
          <>
            <div className="phone-question-card">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
                  {isIcon ? '🧩 Icon Puzzle' : '🔤 Word Scramble'}
                </span>
                <span className="tag">
                  Card {deck.index + 1} / {Math.max(1, deck.totalItems)}
                </span>
              </div>

              {item && (
                <RebusRenderer item={item} accent={theme.accent} compact showHint={deck.showHint} revealed={deck.revealed} />
              )}

              {deck.revealed && item && (
                <div className="arena-answer-banner" style={{ padding: '10px 18px', width: '100%' }}>
                  <div className="arena-answer-label">Answer</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', color: '#d1fae5' }}>
                    {item.answer}
                  </div>
                </div>
              )}
            </div>

            <ArcadeBuzzer3D
              size="compact"
              variant={buzzerVariant}
              headline={buzzerHeadline}
              sublabel={buzzerSublabel}
              ledReadout={ledReadout}
              disabled={buzzerDisabled}
              onPress={handleBuzz}
            />

            {!deck.revealed && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!puzzleGuess.trim()) return;
                  send({ type: guessEvent, guess: puzzleGuess.trim() });
                  setPuzzleGuess('');
                }}
                style={{ display: 'flex', gap: 8 }}
              >
                <input
                  className="input"
                  value={puzzleGuess}
                  onChange={(e) => setPuzzleGuess(e.target.value)}
                  placeholder="Or type your answer to score +100 pts..."
                />
                <button type="submit" className="btn btn-primary" aria-label="Submit guess">
                  <Send size={16} />
                </button>
              </form>
            )}
          </>
        );
      })()}

      {/* GAME 3: UNIVERSAL 3D BUZZER */}
      {roomState.activeGame === 'buzzer' && (
        <>
          <div className="phone-question-card">
            <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🚨 Live Buzzer Prompt
            </span>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', margin: 0 }}>
              {bz.questionLabel}
            </h3>
          </div>
          <ArcadeBuzzer3D
            variant={buzzerVariant}
            headline={buzzerHeadline}
            sublabel={buzzerSublabel}
            ledReadout={ledReadout}
            disabled={buzzerDisabled}
            onPress={handleBuzz}
          />
        </>
      )}

      {/* GAME 4: AGE-ADAPTIVE GK & MATH */}
      {roomState.activeGame === 'gk_math' && (() => {
        const gk = roomState.gkMath;
        const q = gk.question;
        const myAns = gk.answers[me.id];
        const activeQ = useKidsQuiz && q?.kidsVariant ? q.kidsVariant : q;
        const activeHint = useKidsQuiz ? q?.kidsVariant?.hint || q?.hint : q?.hint;

        return (
          <>
            <div className="phone-question-card">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
                  🌍 {q?.category || 'Trivia'}
                </span>
                {q?.kidsVariant && (
                  <button
                    type="button"
                    disabled={Boolean(myAns)}
                    className={`pill-option ${useKidsQuiz ? 'selected' : ''}`}
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() => setUseKidsQuiz((v) => !v)}
                  >
                    🚀 {useKidsQuiz ? 'Kids Mode ON' : 'Switch to Kids'}
                  </button>
                )}
              </div>

              {activeQ && (
                <>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', margin: '4px 0' }}>
                    {activeQ.question}
                  </h3>
                  {gk.showHint && activeHint && (
                    <div className="arena-hint-banner" style={{ fontSize: '0.9rem', padding: '8px 14px' }}>
                      💡 Hint: {activeHint}
                    </div>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8, width: '100%' }}>
                    {activeQ.options.map((opt, idx) => {
                      const picked = myAns?.optionIndex === idx;
                      const showRight = gk.revealed && idx === activeQ.correctIndex;
                      const showWrong = gk.revealed && picked && !myAns?.correct;
                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={Boolean(myAns) || gk.revealed}
                          className={`btn ${showRight ? 'btn-success' : showWrong ? 'btn-danger' : picked ? 'btn-primary' : ''}`}
                          style={{ justifyContent: 'flex-start', padding: '12px 14px', borderRadius: 14 }}
                          onClick={() => {
                            vibratePhone(35);
                            send({ type: 'gk_answer', optionIndex: idx, usesKidsVariant: useKidsQuiz });
                          }}
                        >
                          <strong>{['A', 'B', 'C', 'D'][idx]}.</strong> {opt}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <ArcadeBuzzer3D
              size="compact"
              variant={buzzerVariant}
              headline={buzzerHeadline}
              sublabel="Or buzz in to answer aloud!"
              ledReadout={ledReadout}
              disabled={buzzerDisabled}
              onPress={handleBuzz}
            />
          </>
        );
      })()}

      {/* GAME 5: 90-BALL BINGO / TAMBOLA */}
      {roomState.activeGame === 'tambola' && (() => {
        const tb = roomState.tambola;
        const calledSet = new Set(tb.calledNumbers);
        const serverMarked = new Set(me.tambolaMarked || []);
        const tickets =
          Array.isArray(me.tambolaTickets) && me.tambolaTickets.length > 0
            ? me.tambolaTickets
            : me.tambolaTicket
              ? [me.tambolaTicket]
              : [];
        const recentNumbers = tb.calledNumbers.slice(-6).reverse();

        const isTicketClaimReady = (ticket: (number | null)[][], claimKey: string) => {
          const allNums = ticket.flat().filter((n): n is number => typeof n === 'number');
          const hitCount = allNums.filter((n) => calledSet.has(n)).length;
          if (claimKey === 'early5') return hitCount >= 5;
          if (claimKey === 'fullHouse') return allNums.length > 0 && hitCount === allNums.length;
          if (claimKey === 'topLine') {
            const row = ticket[0]?.filter((n): n is number => typeof n === 'number') || [];
            return row.length > 0 && row.every((n) => calledSet.has(n));
          }
          if (claimKey === 'middleLine') {
            const row = ticket[1]?.filter((n): n is number => typeof n === 'number') || [];
            return row.length > 0 && row.every((n) => calledSet.has(n));
          }
          if (claimKey === 'bottomLine') {
            const row = ticket[2]?.filter((n): n is number => typeof n === 'number') || [];
            return row.length > 0 && row.every((n) => calledSet.has(n));
          }
          if (claimKey === 'corners') {
            const top = ticket[0]?.filter((n): n is number => typeof n === 'number') || [];
            const bot = ticket[2]?.filter((n): n is number => typeof n === 'number') || [];
            const corners = [top[0], top[top.length - 1], bot[0], bot[bot.length - 1]].filter(
              (n): n is number => typeof n === 'number'
            );
            return corners.length >= 4 && corners.every((n) => calledSet.has(n));
          }
          return false;
        };

        return (
          <div className="phone-question-card" style={{ gap: 14 }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentSecondary})`,
                    color: 'var(--on-accent)',
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.35rem',
                    fontWeight: 700
                  }}
                >
                  {tb.currentNumber ?? '—'}
                </span>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--muted)', textTransform: 'uppercase' }}>
                    Latest Number
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                    {tb.calledNumbers.length} / 90 Called
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={`pill-option ${autoMarkTambola ? 'selected' : ''}`}
                style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                onClick={() => setAutoMarkTambola((v) => !v)}
              >
                {autoMarkTambola ? '✨ Auto-Dab ON' : '👆 Tap to Dab'}
              </button>
            </div>

            {recentNumbers.length > 0 && (
              <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--muted)' }}>Recent:</span>
                {recentNumbers.map((n, i) => (
                  <span
                    key={n}
                    className="tag cg-tabular"
                    style={{
                      padding: '3px 9px',
                      background: i === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.08)',
                      color: i === 0 ? '#0A0B0F' : '#F5F6FA',
                      borderColor: i === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.14)'
                    }}
                  >
                    {n}
                  </span>
                ))}
              </div>
            )}

            {tb.lastBanner && (
              <div
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.84rem'
                }}
              >
                {tb.lastBanner}
              </div>
            )}

            {tickets.length === 0 ? (
              <div style={{ padding: 18, color: 'var(--muted)', fontSize: '0.88rem' }}>
                Generating your 3×9 Tambola ticket...
              </div>
            ) : (
              tickets.map((ticket, tIdx) => {
                const nums = ticket.flat().filter((n): n is number => typeof n === 'number');
                const matchedCount = nums.filter((n) => calledSet.has(n)).length;
                return (
                  <div key={tIdx} className="tambola-ticket-card">
                    <div className="tambola-ticket-header">
                      <span>🎫 Ticket #{tIdx + 1} · 3×9 Grid (15 Numbers)</span>
                      <span className="cg-tabular" style={{ color: '#FFFFFF' }}>{matchedCount} / 15 Called</span>
                    </div>
                    <div className="tambola-ticket" role="grid" aria-label={`Tambola Ticket ${tIdx + 1}`}>
                      {ticket.flatMap((row, rIdx) =>
                        row.map((num, cIdx) => {
                          if (num === null) {
                            return (
                              <div
                                key={`${tIdx}-${rIdx}-${cIdx}`}
                                className="tambola-ticket-cell empty"
                                aria-hidden="true"
                              />
                            );
                          }
                          const isCalled = calledSet.has(num);
                          const isMarked = (autoMarkTambola && isCalled) || serverMarked.has(num);
                          return (
                            <button
                              key={`${tIdx}-${rIdx}-${cIdx}`}
                              type="button"
                              className={`tambola-ticket-cell ${
                                isMarked ? 'marked' : isCalled ? 'called-hint' : ''
                              }`}
                              aria-pressed={isMarked}
                              onClick={() => {
                                vibratePhone(25);
                                send({ type: 'tambola_mark', number: num });
                              }}
                            >
                              {num}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {/* 6 Prize Claim Slots */}
            <div style={{ width: '100%' }}>
              <div className="label" style={{ textAlign: 'left', marginBottom: 6 }}>
                Prize Claim Slots
              </div>
              <div className="pill-select" style={{ justifyContent: 'center' }}>
                {(
                  [
                    ['early5', '⭐ Early 5'],
                    ['corners', '📐 4 Corners'],
                    ['topLine', '1️⃣ Top Line'],
                    ['middleLine', '2️⃣ Middle Line'],
                    ['bottomLine', '3️⃣ Bottom Line'],
                    ['fullHouse', '👑 FULL HOUSE']
                  ] as const
                ).map(([claimKey, label]) => {
                  const winner = tb.claims[claimKey];
                  const ready = !winner && tickets.some((t) => isTicketClaimReady(t, claimKey));
                  return (
                    <button
                      key={claimKey}
                      type="button"
                      disabled={Boolean(winner)}
                      className={`btn ${
                        winner
                          ? ''
                          : ready
                            ? 'btn-success'
                            : claimKey === 'fullHouse'
                              ? 'btn-amber'
                              : ''
                      }`}
                      style={{ padding: '8px 13px', fontSize: '0.8rem' }}
                      onClick={() => send({ type: 'tambola_claim', claimType: claimKey })}
                    >
                      {winner
                        ? `✓ ${label} (${winner})`
                        : ready
                          ? `🎉 CLAIM ${label}!`
                          : `Claim ${label}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* GAME 6: MEMORY CLASH */}
      {roomState.activeGame === 'memory' && (() => {
        const mem = roomState.memory;
        const mySub = mem.submissions[me.id];
        const submitted = Boolean(mySub);
        const targetLen = mem.patternLength || mem.pattern.length || (mem.gridSize === 5 ? 8 : mem.gridSize === 4 ? 6 : 4);
        return (
          <div className="phone-question-card">
            <h3 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>
              {mem.phase === 'memorize'
                ? 'Watch the TV Screen!'
                : submitted
                  ? mySub.correct
                    ? 'Exact Match! 🎉'
                    : 'Pattern Submitted!'
                  : `Tap ${targetLen} tiles you saw! (${memoryPicked.length}/${targetLen})`}
            </h3>
            <div
              className="memory-grid"
              style={{ gridTemplateColumns: `repeat(${mem.gridSize}, minmax(0, 1fr))`, maxWidth: 290 }}
            >
              {Array.from({ length: mem.gridSize * mem.gridSize }, (_, idx) => {
                const isPicked = memoryPicked.includes(idx);
                const row = Math.floor(idx / mem.gridSize) + 1;
                const col = (idx % mem.gridSize) + 1;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={mem.phase !== 'recall' || submitted}
                    aria-label={`Memory tile row ${row} column ${col}`}
                    aria-pressed={isPicked}
                    className={`memory-tile ${isPicked ? 'picked' : ''}`}
                    onClick={() =>
                      setMemoryPicked((prev) => {
                        if (prev.includes(idx)) return prev.filter((x) => x !== idx);
                        if (prev.length >= targetLen) return prev;
                        return [...prev, idx];
                      })
                    }
                  />
                );
              })}
            </div>
            {mem.phase === 'recall' && !submitted && (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  vibratePhone(35);
                  send({ type: 'memory_submit', cells: memoryPicked });
                }}
              >
                <CheckCircle2 size={17} /> Lock In Pattern
              </button>
            )}
          </div>
        );
      })()}

      {/* GAME 7: WORD RUSH */}
      {roomState.activeGame === 'word_rush' && (() => {
        const wr = roomState.wordRush;
        const myWords = wr.submissions[me.id] || [];
        return (
          <div className="phone-question-card">
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
                ⚡ Word Rush 45s
              </span>
              <span
                className="tag"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                  color: wr.active && wordRushSecondsLeft <= 10 ? '#fda4af' : 'var(--ink)',
                  borderColor: wr.active && wordRushSecondsLeft <= 10 ? '#f43f5e' : undefined
                }}
              >
                {wr.active ? `⏱️ ${wordRushSecondsLeft}s` : 'Time’s Up'}
              </span>
            </div>
            <div
              className="rebus-stage is-compact"
              style={{ width: '100%', ['--tile-count' as string]: Math.max(4, wr.letters.length) }}
            >
              <div className="scramble-tiles" style={{ gap: 6 }}>
                {wr.letters.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={!wr.active}
                    className="scramble-tile"
                    style={{ height: 48, fontSize: '1.35rem', cursor: wr.active ? 'pointer' : 'not-allowed' }}
                    onClick={() => setWordDraft((w) => w + ch)}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
            {wr.showHint && (
              <div className="arena-hint-banner" style={{ fontSize: '0.86rem', padding: '8px 12px' }}>
                💡 {wr.themeHint}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!wordDraft.trim()) return;
                send({ type: 'word_rush_submit', word: wordDraft.trim() });
                setWordDraft('');
              }}
              style={{ display: 'flex', gap: 8, width: '100%' }}
            >
              <input
                className="input"
                value={wordDraft}
                onChange={(e) => setWordDraft(e.target.value.toUpperCase())}
                placeholder="Type 3+ letter word..."
                disabled={!wr.active}
              />
              <button type="submit" className="btn btn-primary" disabled={!wr.active} aria-label="Submit word">
                <Send size={16} />
              </button>
            </form>
            <div style={{ display: 'flex', gap: 8, width: '100%', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                disabled={!wr.active || wordDraft.length === 0}
                aria-label="Backspace letter"
                onClick={() => setWordDraft((w) => w.slice(0, -1))}
              >
                ⌫ Backspace
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                disabled={!wr.active || wordDraft.length === 0}
                aria-label="Clear word draft"
                onClick={() => setWordDraft('')}
              >
                Clear
              </button>
            </div>
            {myWords.length > 0 && (
              <div className="pill-select">
                {myWords.map((w) => (
                  <span key={w} className="tag">
                    ✓ {w}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* GAME 8: VAULT BREAKERS */}
      {roomState.activeGame === 'vault' && (() => {
        const v = roomState.vault;
        const myClues =
          v.cluesListByPlayer?.[me.id] && v.cluesListByPlayer[me.id].length > 0
            ? v.cluesListByPlayer[me.id]
            : v.cluesByPlayer[me.id]
              ? [v.cluesByPlayer[me.id]]
              : [];
        return (
          <div className="phone-question-card">
            <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🔐 {myClues.length > 1 ? `Your ${myClues.length} Secret Clues` : 'Your Private Secret Clue'}
            </span>
            {myClues.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', textAlign: 'left' }}>
                {myClues.map((c, idx) => (
                  <p key={`${c.dialIndex}-${idx}`} style={{ fontWeight: 800, fontSize: '1rem', margin: 0 }}>
                    {c.label}: {c.clue}
                  </p>
                ))}
              </div>
            ) : (
              <p style={{ fontWeight: 800, fontSize: '1.05rem', margin: 0 }}>
                Share clues aloud to spin the 4 dials!
              </p>
            )}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, width: '100%' }}>
              {v.dials.map((digit, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={v.unlocked}
                  className="btn btn-lg"
                  style={{ flexDirection: 'column', borderRadius: 16, padding: 12 }}
                  onClick={() => send({ type: 'vault_dial', dialIndex: i, digit: (digit + 1) % 10 })}
                >
                  <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Dial {i + 1}</span>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem' }}>{digit}</span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* GAME 9: REFLEX DUEL */}
      {roomState.activeGame === 'reflex' && (() => {
        const rx = roomState.reflex;
        const myRes = rx.results.find((r) => r.playerId === me.id);
        let variant: Buzzer3DVariant = 'locked';
        let headline = 'GET READY';
        let sub = 'Wait for the WHITE FLASH!';
        if (myRes) {
          variant = myRes.falseStart ? 'penalty' : 'winner';
          headline = myRes.falseStart ? 'FALSE START!' : `${myRes.reactionMs}ms!`;
          sub = myRes.falseStart ? 'Tapped too early' : 'Recorded!';
        } else if (rx.phase === 'go') {
          variant = 'winner';
          headline = 'TAP NOW!';
          sub = 'GO! GO! GO!';
        } else if (rx.phase === 'fakeout') {
          variant = 'fakeout';
          headline = 'DON’T TAP!';
          sub = 'Fake-out flash!';
        } else if (rx.phase === 'waiting') {
          variant = 'runnerup';
          headline = 'WAIT...';
          sub = 'Hold steady for FLASH';
        }
        return (
          <ArcadeBuzzer3D
            variant={variant}
            headline={headline}
            sublabel={sub}
            ledReadout={ledReadout}
            disabled={Boolean(myRes) || rx.phase === 'idle'}
            onPress={() => {
              vibratePhone(50);
              send({ type: 'reflex_tap', correctedTs: getCorrectedNow() });
            }}
          />
        );
      })()}

      {/* GAME 10: TREASURE HUNT */}
      {roomState.activeGame === 'treasure' && (() => {
        const tr = roomState.treasure;
        const step = me.treasureStep || 0;
        const clue = tr.clues[step];
        const isKidsPlayer = me.ageGroups.includes('kids') || me.ageGroups.includes('little');
        const clueText = isKidsPlayer && clue?.kidsHint ? clue.kidsHint : clue?.hint;
        return (
          <div className="phone-question-card">
            <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
              🗺️ {tr.clues.length > 0 ? `Clue ${Math.min(step + 1, tr.clues.length)} / ${tr.clues.length}` : 'Treasure Hunt'}
            </span>
            {tr.clues.length === 0 ? (
              <p style={{ fontSize: '0.96rem', color: 'var(--muted)', margin: 0 }}>
                Waiting for host to start the treasure hunt clues...
              </p>
            ) : clue ? (
              <>
                <p style={{ fontSize: '1.08rem', fontWeight: 700, margin: 0 }}>{clueText}</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!treasureCode.trim()) return;
                    send({ type: 'treasure_unlock', code: treasureCode.trim() });
                    setTreasureCode('');
                  }}
                  style={{ display: 'flex', gap: 8, width: '100%' }}
                >
                  <input
                    className="input"
                    inputMode="numeric"
                    value={treasureCode}
                    onChange={(e) => setTreasureCode(e.target.value)}
                    placeholder="Enter 3-digit hiding spot code..."
                  />
                  <button type="submit" className="btn btn-primary">
                    <KeyRound size={16} /> Unlock
                  </button>
                </form>
              </>
            ) : (
              <h3 style={{ fontFamily: 'var(--font-display)', color: '#FFFFFF' }}>
                🏆 You finished all treasure stops!
              </h3>
            )}
          </div>
        );
      })()}

      {effectiveHostClaimed && roomState.activeGame !== 'lobby' && (
        <BlindHostDrawer
          roomState={roomState}
          send={send}
          onOpenFullRemote={() => setPhoneTab('host_remote')}
        />
      )}
    </div>
  );
}
