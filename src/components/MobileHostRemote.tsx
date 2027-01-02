import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  Eye,
  EyeOff,
  Gamepad2,
  History,
  KeyRound,
  Lightbulb,
  Lock,
  LogIn,
  Play,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Tv,
  Unlock,
  Users
} from 'lucide-react';
import type {
  AiClientConfig,
  AiProviderId,
  ClubRecordDoc,
  GameId,
  LocationId,
  RoomState,
  ScheduledPartyDoc
} from '../types';
import { LOCATION_LIST } from '../data/themes';
import { WooplioMobileHeader } from './shared/WooplioMobileHeader';

const AI_STORAGE_KEY = 'wooplio_host_ai_config_v1';

export const AI_PROVIDERS: {
  id: AiProviderId;
  label: string;
  shortLabel: string;
  defaultModel: string;
  keyPlaceholder: string;
  needsBaseUrl?: boolean;
}[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    shortLabel: 'Gemini',
    defaultModel: 'gemini-3-flash-preview',
    keyPlaceholder: 'AIza...'
  },
  {
    id: 'openai',
    label: 'OpenAI (GPT)',
    shortLabel: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    keyPlaceholder: 'sk-...'
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    shortLabel: 'Claude',
    defaultModel: 'claude-3-5-haiku-latest',
    keyPlaceholder: 'sk-ant-...'
  },
  {
    id: 'groq',
    label: 'Groq (Llama Fast)',
    shortLabel: 'Groq',
    defaultModel: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_...'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter (Any Model)',
    shortLabel: 'OpenRouter',
    defaultModel: 'openai/gpt-4o-mini',
    keyPlaceholder: 'sk-or-v1-...'
  },
  {
    id: 'openai_compatible',
    label: 'Custom OpenAI-Compatible',
    shortLabel: 'Custom AI',
    defaultModel: 'gpt-4o-mini',
    keyPlaceholder: 'Bearer API key...',
    needsBaseUrl: true
  }
];

export function loadStoredAiConfig(): AiClientConfig {
  try {
    const raw = localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) return { provider: 'gemini', apiKey: '', model: '', baseUrl: '' };
    const parsed = JSON.parse(raw) as Partial<AiClientConfig>;
    const validProvider = AI_PROVIDERS.some((p) => p.id === parsed.provider)
      ? (parsed.provider as AiProviderId)
      : 'gemini';
    return {
      provider: validProvider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: typeof parsed.model === 'string' ? parsed.model : '',
      baseUrl: typeof parsed.baseUrl === 'string' ? parsed.baseUrl : ''
    };
  } catch {
    return { provider: 'gemini', apiKey: '', model: '', baseUrl: '' };
  }
}

export function saveStoredAiConfig(cfg: AiClientConfig) {
  try {
    if (!cfg.apiKey.trim()) {
      localStorage.removeItem(AI_STORAGE_KEY);
    } else {
      localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(cfg));
    }
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

function getBaseUrlError(cfg: AiClientConfig): string | null {
  if (cfg.provider !== 'openai_compatible') return null;
  const trimmed = (cfg.baseUrl || '').trim();
  if (!trimmed) {
    return cfg.apiKey.trim()
      ? 'Base URL is required for Custom OpenAI-Compatible and must start with https://.'
      : null;
  }
  if (!trimmed.toLowerCase().startsWith('https://')) {
    return 'Base URL must start with https:// (e.g. https://api.together.xyz/v1).';
  }
  return null;
}

export function toWireAiConfig(cfg: AiClientConfig): AiClientConfig | null {
  const key = cfg.apiKey.trim();
  if (!key) return null;
  if (getBaseUrlError(cfg)) return null;
  return {
    provider: cfg.provider,
    apiKey: key,
    model: cfg.model?.trim() || undefined,
    baseUrl: cfg.provider === 'openai_compatible' ? cfg.baseUrl?.trim() || undefined : undefined
  };
}

const HOST_GAMES: { id: GameId; emoji: string; title: string; subtitle: string }[] = [
  { id: 'icon_puzzle', emoji: '🧩', title: 'Icon Puzzles', subtitle: 'Movies · Rebus' },
  { id: 'word_scramble', emoji: '🔤', title: 'Word Scrambles', subtitle: '3D Letter Tiles' },
  { id: 'gk_math', emoji: '🌍', title: 'GK & Math', subtitle: 'Age-Adaptive' },
  { id: 'buzzer', emoji: '🚨', title: '3D Buzzer', subtitle: 'Studio Stage' },
  { id: 'tambola', emoji: '🎱', title: '90-Ball Bingo', subtitle: '1–3 Tickets' },
  { id: 'memory', emoji: '🧠', title: 'Memory Clash', subtitle: 'Pattern Grid' },
  { id: 'word_rush', emoji: '⚡', title: 'Word Rush 45s', subtitle: '9-Letter Sprint' },
  { id: 'vault', emoji: '🔐', title: 'Vault Breakers', subtitle: 'Co-op Heist' },
  { id: 'reflex', emoji: '⏱️', title: 'Reflex Duel', subtitle: 'Millisecond' },
  { id: 'treasure', emoji: '🗺️', title: 'Treasure Hunt', subtitle: 'Clue Trail' }
];

const ICON_PACKS = [
  { id: 'regional', label: 'Regional Favorites' },
  { id: 'hollywood', label: 'Hollywood Movies' },
  { id: 'disney', label: 'Disney & Pixar' },
  { id: 'bollywood', label: 'Bollywood Movies & Stars' },
  { id: 'telugu', label: 'Telugu Movies' },
  { id: 'tamil', label: 'Tamil Movies' },
  { id: 'actors', label: 'Famous Actors & Icons' },
  { id: 'characters', label: 'Superheroes & Cartoons' },
  { id: 'kids', label: 'Kids & Animals' },
  { id: 'holidays', label: 'Holidays & Seasons' },
  { id: 'rebus', label: 'Visual Rebus Wordplay' },
  { id: 'all', label: 'All Mix' }
];

const SCRAMBLE_PACKS = [
  { id: 'regional', label: 'Regional Favorites' },
  { id: 'hollywood', label: 'Hollywood Movies' },
  { id: 'disney', label: 'Disney & Pixar' },
  { id: 'bollywood', label: 'Bollywood Movies' },
  { id: 'telugu', label: 'Telugu Movies' },
  { id: 'tamil', label: 'Tamil Movies' },
  { id: 'actors', label: 'Actors & Stars' },
  { id: 'characters', label: 'Characters & Heroes' },
  { id: 'party', label: 'Party & Food' },
  { id: 'kids', label: 'Kids & Family Mix' },
  { id: 'holidays', label: 'Holidays & Seasons' },
  { id: 'all', label: 'All Mix' }
];

const GK_CATEGORIES = [
  { id: 'Location & World Mix', label: 'Location & World Mix' },
  { id: 'Geography & Landmarks', label: 'Geography & Landmarks' },
  { id: 'History & Pioneers', label: 'History & Pioneers' },
  { id: 'Civics & Government', label: 'Civics & Government' },
  { id: 'Science & Space', label: 'Science & Space' },
  { id: 'Sports & Pop Culture', label: 'Sports & Pop Culture' }
];

const ROUND_PRESETS = [5, 10, 15, 20];

interface MobileHostRemoteProps {
  roomCode: string;
  onRoomCodeChange: (code: string) => void;
  roomState: RoomState | null;
  connected: boolean;
  isClaimed: boolean;
  refereeOnly: boolean;
  onRefereeOnlyChange: (val: boolean) => void;
  onClaimRoom: (hostName: string, refereeOnly: boolean, aiConfig: AiClientConfig | null) => void;
  onReleaseRoom: () => void;
  onSwitchToPlayerJoin: () => void;
  send: (payload: Record<string, unknown>) => void;
  user: User | null;
  savedClubRecords: ClubRecordDoc[];
  savedParties: ScheduledPartyDoc[];
  onSignIn: () => void;
}

export function MobileHostRemote({
  roomCode,
  onRoomCodeChange,
  roomState,
  connected,
  isClaimed,
  refereeOnly,
  onRefereeOnlyChange,
  onClaimRoom,
  onReleaseRoom,
  onSwitchToPlayerJoin,
  send,
  user,
  savedClubRecords,
  savedParties,
  onSignIn
}: MobileHostRemoteProps) {
  const [activeTab, setActiveTab] = useState<'arrange' | 'ai' | 'history'>('arrange');
  const [hostName, setHostName] = useState(() => user?.displayName?.split(' ')[0] || 'Host');
  const [aiConfig, setAiConfig] = useState<AiClientConfig>(() => loadStoredAiConfig());
  const [showKey, setShowKey] = useState(false);
  const [aiSavedNote, setAiSavedNote] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [launching, setLaunching] = useState(false);
  const launchTimerRef = useRef<number | null>(null);

  // Game arrangement state
  const [selectedGame, setSelectedGame] = useState<GameId>('icon_puzzle');
  const [sourceMode, setSourceMode] = useState<'available' | 'dynamic_ai' | 'custom_prompt'>('available');
  const [packOrCategory, setPackOrCategory] = useState('regional');
  const [customPrompt, setCustomPrompt] = useState('');
  const [puzzleCount, setPuzzleCount] = useState(10);
  const [puzzleCountDraft, setPuzzleCountDraft] = useState('10');
  const [ticketsPerPlayer, setTicketsPerPlayer] = useState(1);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (user?.displayName && hostName === 'Host') {
      setHostName(user.displayName.split(' ')[0]);
    }
  }, [user, hostName]);

  useEffect(() => {
    if (selectedGame === 'gk_math') {
      setPackOrCategory('Location & World Mix');
    } else if (selectedGame === 'icon_puzzle' || selectedGame === 'word_scramble') {
      setPackOrCategory('regional');
    }
  }, [selectedGame]);

  const activeProviderMeta = useMemo(
    () => AI_PROVIDERS.find((p) => p.id === aiConfig.provider) || AI_PROVIDERS[0],
    [aiConfig.provider]
  );

  const baseUrlError = getBaseUrlError(aiConfig);
  const wireAi = toWireAiConfig(aiConfig);
  const supportsDeck = selectedGame === 'icon_puzzle' || selectedGame === 'word_scramble' || selectedGame === 'gk_math';
  const packOptions =
    selectedGame === 'icon_puzzle'
      ? ICON_PACKS
      : selectedGame === 'word_scramble'
        ? SCRAMBLE_PACKS
        : selectedGame === 'gk_math'
          ? GK_CATEGORIES
          : [];

  const handleProviderChange = (nextProvider: AiProviderId) => {
    const stored = loadStoredAiConfig();
    const hasStoredForProvider = stored.provider === nextProvider && Boolean(stored.apiKey.trim());
    setAiError(null);
    setAiSavedNote(null);
    setAiConfig({
      provider: nextProvider,
      apiKey: hasStoredForProvider ? stored.apiKey : '',
      model: hasStoredForProvider ? stored.model || '' : '',
      baseUrl: hasStoredForProvider ? stored.baseUrl || '' : ''
    });
  };

  const handleSaveAi = () => {
    if (baseUrlError) {
      setAiError(baseUrlError);
      setAiSavedNote(null);
      return;
    }
    setAiError(null);
    saveStoredAiConfig(aiConfig);
    if (isClaimed) {
      send({ type: 'host_set_ai_config', aiConfig: wireAi });
    }
    setAiSavedNote(
      wireAi
        ? `${activeProviderMeta.shortLabel} saved on this phone${isClaimed ? ' & synced to live room RAM' : ''}.`
        : 'Key cleared — using built-in free Smart Composer.'
    );
    setTimeout(() => setAiSavedNote(null), 3500);
  };

  const handleClearAi = () => {
    const cleared: AiClientConfig = { provider: aiConfig.provider, apiKey: '', model: '', baseUrl: '' };
    setAiConfig(cleared);
    setAiError(null);
    saveStoredAiConfig(cleared);
    if (isClaimed) {
      send({ type: 'host_set_ai_config', aiConfig: null });
    }
    setAiSavedNote('API key removed from phone & room RAM.');
    setTimeout(() => setAiSavedNote(null), 3000);
  };

  const handleClaimClick = () => {
    if (baseUrlError) {
      setAiError(baseUrlError);
      setActiveTab('ai');
      return;
    }
    setAiError(null);
    onClaimRoom(hostName.trim() || 'Host', refereeOnly, wireAi);
  };

  const handleLaunchOnTV = () => {
    if (launching) return;
    if (baseUrlError) {
      setAiError(baseUrlError);
      setActiveTab('ai');
      return;
    }
    setAiError(null);
    setLaunching(true);
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
    }
    launchTimerRef.current = window.setTimeout(() => {
      setLaunching(false);
      launchTimerRef.current = null;
    }, 600);

    const safeRounds = Math.max(3, Math.min(30, Math.round(Number(puzzleCountDraft) || puzzleCount || 10)));
    setPuzzleCount(safeRounds);
    setPuzzleCountDraft(String(safeRounds));

    if (!isClaimed) {
      onClaimRoom(hostName.trim() || 'Host', refereeOnly, wireAi);
    }
    send({
      type: 'start_game',
      gameId: selectedGame,
      sourceMode,
      packOrCategory,
      promptText: customPrompt.trim(),
      puzzleCount: safeRounds,
      ticketsPerPlayer,
      aiConfig: wireAi,
      shuffle: true
    });
  };

  const liveStandings = useMemo(() => {
    if (!roomState) return [];
    return [...roomState.players].sort((a, b) => b.score - a.score);
  }, [roomState]);

  const [roomNameDraft, setRoomNameDraft] = useState(roomState?.roomName || 'Friday Movie Night');
  const [roomNameSaved, setRoomNameSaved] = useState(false);

  useEffect(() => {
    if (roomState?.roomName) {
      setRoomNameDraft(roomState.roomName);
    }
  }, [roomState?.roomName]);

  const handleSaveRoomName = () => {
    const clean = roomNameDraft.trim();
    if (!clean || !isClaimed) return;
    send({ type: 'set_room_name', roomName: clean });
    setRoomNameSaved(true);
    window.setTimeout(() => setRoomNameSaved(false), 1800);
  };

  return (
    <div className="host-remote-stack">
      <WooplioMobileHeader
        title={roomState?.roomName || 'Host Remote'}
        statusTag={isClaimed ? 'LIVE' : undefined}
        rightSlot={
          isClaimed && roomState && roomState.activeGame !== 'lobby' ? (
            <button
              type="button"
              className="cg-mob-action-pill"
              onClick={() => send({ type: 'start_game', gameId: 'lobby' })}
            >
              Lobby
            </button>
          ) : (
            <span className="cg-mob-room-pill">
              {isClaimed ? roomState?.code || 'PAIRED' : 'NOT PAIRED'}
            </span>
          )
        }
      />
      {/* TV Pairing & Role Card */}
      <div className="glass-card host-remote-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tv size={18} color="#FFFFFF" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>TV Remote Control</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
                Control the Smart TV from your phone · Zero TV typing
              </div>
            </div>
          </div>
          {isClaimed ? (
            <span className="host-pill-live">
              <Radio size={11} /> PAIRED
            </span>
          ) : (
            <span className="tag">
              NOT PAIRED
            </span>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          <div>
            <label className="label">Room Name or Code</label>
            <input
              className="input"
              value={roomCode}
              onChange={(e) => onRoomCodeChange(e.target.value)}
              placeholder="Friday Movie Night"
              style={{ fontWeight: 600 }}
            />
          </div>
          <div>
            <label className="label">Host Name</label>
            <input
              className="input"
              value={hostName}
              onChange={(e) => setHostName(e.target.value)}
              placeholder="Host"
              maxLength={32}
            />
          </div>
        </div>

        {/* Dual-Role vs Referee-Only Toggle */}
        <div style={{ marginBottom: 12 }}>
          <label className="label">Host Role</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className={`pill-option ${!refereeOnly ? 'selected' : ''}`}
              style={{ justifyContent: 'center', fontSize: '0.8rem' }}
              onClick={() => onRefereeOnlyChange(false)}
            >
              🎮 Play Along (Blind)
            </button>
            <button
              type="button"
              className={`pill-option ${refereeOnly ? 'selected' : ''}`}
              style={{ justifyContent: 'center', fontSize: '0.8rem' }}
              onClick={() => onRefereeOnlyChange(true)}
            >
              📋 Referee Only
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!isClaimed ? (
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, justifyContent: 'center' }}
              disabled={!connected || !roomCode.trim()}
              onClick={handleClaimClick}
            >
              <Tv size={15} /> {connected ? 'Claim TV Remote' : 'Connecting...'}
            </button>
          ) : (
            <>
              {!refereeOnly && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, justifyContent: 'center' }}
                  onClick={onSwitchToPlayerJoin}
                >
                  <Gamepad2 size={15} /> Join as Player Too
                </button>
              )}
              <button
                type="button"
                className="btn"
                onClick={onReleaseRoom}
                title="Release control and wipe AI key from room RAM"
              >
                Release TV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="host-subtabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'arrange'}
          className={`host-subtab ${activeTab === 'arrange' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('arrange')}
        >
          <Gamepad2 size={14} /> Arrange TV
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ai'}
          className={`host-subtab ${activeTab === 'ai' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          <Cpu size={14} /> AI Keys {wireAi ? '●' : ''}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'history'}
          className={`host-subtab ${activeTab === 'history' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          <History size={14} /> History
        </button>
      </div>

      {/* TAB 1: ARRANGE & LAUNCH ON TV */}
      {activeTab === 'arrange' && (
        <div className="glass-card host-remote-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {roomState && isClaimed && (
            <>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.12)'
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Users size={14} color="#FFFFFF" /> {roomState.players.length} Players on TV
                </span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                    onClick={() => send({ type: 'toggle_room_lock' })}
                  >
                    {roomState.roomLocked ? <Lock size={12} /> : <Unlock size={12} />}
                    {roomState.roomLocked ? 'Locked' : 'Open'}
                  </button>
                  {roomState.activeGame !== 'lobby' && (
                    <button
                      type="button"
                      className="btn"
                      style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                      onClick={() => send({ type: 'start_game', gameId: 'lobby' })}
                    >
                      TV Lobby
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="label">Party Room Name (Shown on TV & Phones)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="input"
                    value={roomNameDraft}
                    onChange={(e) => setRoomNameDraft(e.target.value)}
                    placeholder="Friday Movie Night"
                    maxLength={36}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ whiteSpace: 'nowrap' }}
                    disabled={!roomNameDraft.trim() || roomNameDraft.trim() === (roomState.roomName || '')}
                    onClick={handleSaveRoomName}
                  >
                    {roomNameSaved ? 'Saved' : 'Rename'}
                  </button>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="label">1. Pick Game for TV</label>
            <div className="host-game-grid">
              {HOST_GAMES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`host-game-tile ${selectedGame === g.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedGame(g.id)}
                >
                  <span style={{ fontSize: '1.25rem' }}>{g.emoji}</span>
                  <div style={{ textAlign: 'left', minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {g.title}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--muted)' }}>{g.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Region Selector */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <label className="label" style={{ marginBottom: 6 }}>2. Regional Content Pack</label>
              {!isClaimed && (
                <span style={{ fontSize: '0.72rem', color: 'var(--muted)', fontWeight: 600, marginBottom: 6 }}>
                  Claim TV first
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {LOCATION_LIST.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  disabled={!isClaimed}
                  title={!isClaimed ? 'Claim TV first' : undefined}
                  className={`pill-option ${(roomState?.locationId || 'us') === loc.id ? 'selected' : ''}`}
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.76rem',
                    opacity: !isClaimed ? 0.5 : 1,
                    cursor: !isClaimed ? 'not-allowed' : 'pointer'
                  }}
                  onClick={() => send({ type: 'set_location', locationId: loc.id as LocationId })}
                >
                  {loc.flag} {loc.shortName}
                </button>
              ))}
            </div>
          </div>

          {/* Deck / AI Source */}
          {(supportsDeck || selectedGame === 'word_rush' || selectedGame === 'vault') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <label className="label">3. Puzzle Source</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                  <button
                    type="button"
                    className={`pill-option ${sourceMode === 'available' ? 'selected' : ''}`}
                    style={{ justifyContent: 'center', fontSize: '0.75rem', padding: '7px 6px' }}
                    onClick={() => setSourceMode('available')}
                  >
                    📚 Ready Deck
                  </button>
                  <button
                    type="button"
                    className={`pill-option ${sourceMode === 'dynamic_ai' ? 'selected' : ''}`}
                    style={{ justifyContent: 'center', fontSize: '0.75rem', padding: '7px 6px' }}
                    onClick={() => setSourceMode('dynamic_ai')}
                  >
                    ✨ AI Dynamic
                  </button>
                  <button
                    type="button"
                    className={`pill-option ${sourceMode === 'custom_prompt' ? 'selected' : ''}`}
                    style={{ justifyContent: 'center', fontSize: '0.75rem', padding: '7px 6px' }}
                    onClick={() => setSourceMode('custom_prompt')}
                  >
                    ✍️ Custom
                  </button>
                </div>
              </div>

              {supportsDeck && packOptions.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <label className="label">Pack / Category</label>
                    <select
                      className="input"
                      style={{ maxWidth: '100%' }}
                      value={packOrCategory}
                      onChange={(e) => setPackOrCategory(e.target.value)}
                    >
                      {packOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label className="label">Rounds (3–30)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {ROUND_PRESETS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          className={`pill-option ${puzzleCount === n ? 'selected' : ''}`}
                          style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                          onClick={() => {
                            setPuzzleCount(n);
                            setPuzzleCountDraft(String(n));
                          }}
                        >
                          {n}
                        </button>
                      ))}
                      <input
                        className="input"
                        type="number"
                        inputMode="numeric"
                        min={3}
                        max={30}
                        aria-label="Custom round count (3 to 30)"
                        value={puzzleCountDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setPuzzleCountDraft(raw);
                          const parsed = Number(raw);
                          if (Number.isFinite(parsed) && parsed >= 3 && parsed <= 30) {
                            setPuzzleCount(Math.round(parsed));
                          }
                        }}
                        onBlur={() => {
                          const clamped = Math.max(3, Math.min(30, Math.round(Number(puzzleCountDraft) || puzzleCount || 10)));
                          setPuzzleCount(clamped);
                          setPuzzleCountDraft(String(clamped));
                        }}
                        style={{ width: 76, padding: '6px 10px', fontSize: '0.84rem', textAlign: 'center' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {sourceMode === 'custom_prompt' && (
                <div>
                  <label className="label">Custom Topic / Prompt</label>
                  <input
                    className="input"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="e.g. 90s Pixar & Marvel movies for kids + parents"
                  />
                </div>
              )}

              {sourceMode !== 'available' && (
                <div style={{ fontSize: '0.74rem', color: '#CFC4C2', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={13} color="#FF7F9F" />
                  {wireAi
                    ? `Using your ${activeProviderMeta.shortLabel} key (volatile room RAM).`
                    : 'No API key set — will use free built-in Smart Composer (or add any AI key in AI Keys tab).'}
                </div>
              )}
            </div>
          )}

          {selectedGame === 'tambola' && (
            <div>
              <label className="label">Tickets Per Player</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={`pill-option ${ticketsPerPlayer === n ? 'selected' : ''}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => setTicketsPerPlayer(n)}
                  >
                    {n} Ticket{n > 1 ? 's' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={!connected || !roomCode.trim() || launching}
            onClick={handleLaunchOnTV}
          >
            <Play size={17} /> {launching ? 'Launching on TV...' : `Launch ${HOST_GAMES.find((g) => g.id === selectedGame)?.title} on TV`}
          </button>
        </div>
      )}

      {/* TAB 2: MULTI-PROVIDER AI KEYS (ZERO-KNOWLEDGE BYOK) */}
      {activeTab === 'ai' && (
        <div className="glass-card host-remote-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#34d399" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>Bring Your Own AI (Any Provider)</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--muted)' }}>
                Stored only on your phone · Never saved to Firestore or shown on TV
              </div>
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <label className="label">AI Provider</label>
            <select
              className="input"
              style={{ maxWidth: '100%' }}
              value={aiConfig.provider}
              onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
            >
              {AI_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.defaultModel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">{activeProviderMeta.shortLabel} API Key</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                type={showKey ? 'text' : 'password'}
                value={aiConfig.apiKey}
                onChange={(e) => {
                  setAiError(null);
                  setAiConfig((prev) => ({ ...prev, apiKey: e.target.value }));
                }}
                placeholder={activeProviderMeta.keyPlaceholder}
                autoComplete="off"
              />
              <button
                type="button"
                className="btn"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                onClick={() => setShowKey((v) => !v)}
              >
                {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Model Override (optional)</label>
            <input
              className="input"
              value={aiConfig.model || ''}
              onChange={(e) => setAiConfig((prev) => ({ ...prev, model: e.target.value }))}
              placeholder={`Default: ${activeProviderMeta.defaultModel}`}
            />
          </div>

          {activeProviderMeta.needsBaseUrl && (
            <div>
              <label className="label">HTTPS Base URL (OpenAI-Compatible)</label>
              <input
                className="input"
                value={aiConfig.baseUrl || ''}
                onChange={(e) => {
                  setAiError(null);
                  setAiConfig((prev) => ({ ...prev, baseUrl: e.target.value }));
                }}
                placeholder="https://api.together.xyz/v1"
                aria-invalid={Boolean(baseUrlError)}
              />
              {(baseUrlError || aiError) && (
                <div role="alert" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#fca5a5', marginTop: 6 }}>
                  {aiError || baseUrlError}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, justifyContent: 'center' }}
              disabled={Boolean(baseUrlError)}
              onClick={handleSaveAi}
            >
              <KeyRound size={15} /> Save on Phone{isClaimed ? ' & Sync TV' : ''}
            </button>
            {aiConfig.apiKey && (
              <button type="button" className="btn" onClick={handleClearAi} title="Clear API Key">
                <Trash2 size={15} />
              </button>
            )}
          </div>

          {!activeProviderMeta.needsBaseUrl && aiError && (
            <div role="alert" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#fca5a5' }}>
              {aiError}
            </div>
          )}

          {aiSavedNote && (
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#34d399' }}>{aiSavedNote}</div>
          )}

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid #3A3533',
              fontSize: '0.74rem',
              color: '#CFC4C2',
              lineHeight: 1.45
            }}
          >
            <strong>Zero-Knowledge Security:</strong> When you claim a TV room, your phone passes this key over encrypted
            WebSocket into temporary server RAM for that session only. It is wiped immediately when you release the TV or
            close the room. No key? Wooplio’s built-in curated decks & Smart Composer work 100% free!
          </div>
        </div>
      )}

      {/* TAB 3: MOBILE-FIRST HISTORY & LEADERBOARDS */}
      {activeTab === 'history' && (
        <div className="glass-card host-remote-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Trophy size={15} color="#fbbf24" /> Live Room Standings
            </div>
            {liveStandings.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Pair with a TV room and wait for players to join to see live scores here.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {liveStandings.map((p, idx) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid #3A3533'
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                      #{idx + 1} {p.avatar} {p.name}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#FF7F9F' }}>
                      {p.score} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #3A3533', margin: 0 }} />

          <div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 8 }}>
              Saved Game History & Clubs
            </div>
            {!user ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>
                  Sign in on your phone to keep all your club leaderboards, past winners, and scheduled parties across TVs.
                </p>
                <button type="button" className="btn btn-primary" onClick={onSignIn}>
                  <LogIn size={15} /> Sign in with Google
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {savedClubRecords.length === 0 && savedParties.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                    No saved sessions yet. Save a Hall of Fame snapshot after your next game!
                  </div>
                ) : (
                  <>
                    {savedClubRecords.slice(0, 6).map((rec) => (
                      <div
                        key={rec.id}
                        style={{
                          padding: '9px 11px',
                          borderRadius: 10,
                          background: 'rgba(255,255,255,0.04)',
                          border: '1px solid #3A3533'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.84rem' }}>
                          <span>{rec.clubName}</span>
                          <span style={{ color: '#fbbf24' }}>🏆 {rec.winnerName}</span>
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--muted)', marginTop: 2 }}>
                          {rec.gameName} · {rec.playerCount} players
                        </div>
                      </div>
                    ))}
                    {savedParties.slice(0, 4).map((party) => (
                      <div
                        key={party.id}
                        style={{
                          padding: '9px 11px',
                          borderRadius: 10,
                          background: 'rgba(255, 127, 159, 0.08)',
                          border: '1px solid rgba(255, 127, 159, 0.28)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '0.84rem' }}>
                          <span>📅 {party.title}</span>
                          <span style={{ fontFamily: 'var(--font-mono)', color: '#FFB1C4' }}>{party.inviteCode}</span>
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--muted)', marginTop: 2 }}>
                          {party.games.length} games planned
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// BLIND HOST DRAWER (Never spoils answers early while Host plays along!)
// ============================================================================
interface BlindHostDrawerProps {
  roomState: RoomState;
  send: (payload: Record<string, unknown>) => void;
  onOpenFullRemote?: () => void;
}

export function BlindHostDrawer({ roomState, send, onOpenFullRemote }: BlindHostDrawerProps) {
  const [expanded, setExpanded] = useState(false);
  const game = roomState.activeGame;
  const activeResponder = roomState.buzzer.entries[roomState.buzzer.activeResponderIndex] || null;
  const canPassResponder = roomState.buzzer.activeResponderIndex + 1 < roomState.buzzer.entries.length;

  const isHintShown =
    game === 'icon_puzzle'
      ? roomState.iconPuzzle.showHint
      : game === 'word_scramble'
        ? roomState.wordScramble.showHint
        : game === 'gk_math'
          ? roomState.gkMath.showHint
          : false;

  const isAnswerRevealed =
    game === 'icon_puzzle'
      ? roomState.iconPuzzle.revealed
      : game === 'word_scramble'
        ? roomState.wordScramble.revealed
        : game === 'gk_math'
          ? roomState.gkMath.revealed
          : false;

  return (
    <div className={`blind-host-drawer ${expanded ? 'is-open' : ''}`}>
      <button
        type="button"
        className="blind-drawer-handle"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: '0.82rem' }}>
          <Radio size={13} color="#34d399" />
          Host Remote (Blind Mode — No Spoilers)
        </span>
        {expanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
      </button>

      {expanded && (
        <div className="blind-drawer-body">
          {/* Puzzle / Quiz Blind Navigation */}
          {(game === 'icon_puzzle' || game === 'word_scramble' || game === 'gk_math') && (
            <div className="blind-btn-grid">
              <button
                type="button"
                className="btn"
                onClick={() =>
                  send({
                    type: game === 'icon_puzzle' ? 'icon_prev' : game === 'word_scramble' ? 'scramble_prev' : 'gk_prev'
                  })
                }
              >
                <ChevronLeft size={15} /> Prev
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  send({
                    type:
                      game === 'icon_puzzle'
                        ? 'icon_toggle_hint'
                        : game === 'word_scramble'
                          ? 'scramble_toggle_hint'
                          : 'gk_toggle_hint'
                  })
                }
              >
                <Lightbulb size={15} /> {isHintShown ? 'Hide Hint' : 'Hint'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  send({
                    type:
                      game === 'icon_puzzle' ? 'icon_reveal' : game === 'word_scramble' ? 'scramble_reveal' : 'gk_reveal'
                  })
                }
              >
                {isAnswerRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
                {isAnswerRevealed ? 'Hide Answer' : 'Reveal TV'}
              </button>
              <button
                type="button"
                className="btn"
                onClick={() =>
                  send({
                    type: game === 'icon_puzzle' ? 'icon_next' : game === 'word_scramble' ? 'scramble_next' : 'gk_next'
                  })
                }
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          )}

          {/* Buzzer Stage Controls */}
          {(game === 'buzzer' || game === 'icon_puzzle' || game === 'word_scramble' || game === 'gk_math') && (
            <div className="blind-btn-row">
              <button type="button" className="btn" onClick={() => send({ type: 'buzzer_arm' })}>
                Arm Buzzer
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'buzzer_lock' })}>
                Lock
              </button>
              {activeResponder && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => send({ type: 'award_points', playerId: activeResponder.playerId, delta: 100 })}
                  >
                    +100 {activeResponder.playerName}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    title={`Undo 100 points for ${activeResponder.playerName}`}
                    onClick={() => send({ type: 'award_points', playerId: activeResponder.playerId, delta: -100 })}
                  >
                    -100
                  </button>
                  <button
                    type="button"
                    className="btn"
                    disabled={!canPassResponder}
                    onClick={() => send({ type: 'buzzer_pass_next' })}
                  >
                    Pass
                  </button>
                </>
              )}
            </div>
          )}

          {/* Tambola / 90-Ball Bingo */}
          {game === 'tambola' && (
            <div className="blind-btn-row">
              <button type="button" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => send({ type: 'tambola_draw' })}>
                🎱 Draw Next Ball
              </button>
              <button
                type="button"
                className={`btn ${roomState.tambola.autoCall ? 'btn-amber' : ''}`}
                onClick={() => send({ type: 'tambola_toggle_auto' })}
              >
                {roomState.tambola.autoCall ? 'Pause Auto-Call' : 'Auto-Call'}
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'tambola_reset' })}>
                <RotateCcw size={14} /> Reset
              </button>
            </div>
          )}

          {/* Memory Clash */}
          {game === 'memory' && (
            <div className="blind-btn-row">
              <button type="button" className="btn btn-primary" onClick={() => send({ type: 'memory_start', gridSize: 3 })}>
                3×3 Round
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'memory_start', gridSize: 4 })}>
                4×4 Round
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'memory_start', gridSize: 5 })}>
                5×5 Round
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'memory_reveal' })}>
                Reveal
              </button>
            </div>
          )}

          {/* Word Rush */}
          {game === 'word_rush' && (
            <div className="blind-btn-row">
              <button type="button" className="btn btn-primary" onClick={() => send({ type: 'word_rush_start' })}>
                ⚡ Start 45s Sprint
              </button>
              <button type="button" className="btn" onClick={() => send({ type: 'word_rush_toggle_hint' })}>
                <Lightbulb size={14} /> {roomState.wordRush.showHint ? 'Hide Hint' : 'Hint'}
              </button>
            </div>
          )}

          {/* Vault Breakers */}
          {game === 'vault' && (
            <div className="blind-btn-row">
              <button type="button" className="btn btn-primary" onClick={() => send({ type: 'vault_reset' })}>
                🔐 New Vault Mission
              </button>
            </div>
          )}

          {/* Reflex Duel */}
          {game === 'reflex' && (
            <div className="blind-btn-row">
              <button type="button" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => send({ type: 'reflex_start' })}>
                ⏱️ Start Reflex Duel
              </button>
            </div>
          )}

          {/* Universal Room Controls */}
          <div className="blind-btn-row" style={{ borderTop: '1px solid #3A3533', paddingTop: 8 }}>
            <button type="button" className="btn" onClick={() => send({ type: 'toggle_room_lock' })}>
              {roomState.roomLocked ? <Lock size={13} /> : <Unlock size={13} />}
              {roomState.roomLocked ? 'Unlock' : 'Lock'}
            </button>
            {onOpenFullRemote && (
              <button type="button" className="btn" onClick={onOpenFullRemote}>
                <Tv size={13} /> Switch Game
              </button>
            )}
            <button
              type="button"
              className="btn"
              style={{ marginLeft: 'auto' }}
              onClick={() => send({ type: 'start_game', gameId: 'lobby' })}
            >
              TV Lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
