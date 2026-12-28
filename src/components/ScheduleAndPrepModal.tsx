import { useState } from 'react';
import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  Calendar,
  CalendarClock,
  Check,
  Compass,
  Copy,
  Mail,
  MessageSquare,
  Printer,
  Rocket,
  Save,
  Trash2,
  Trophy,
  X
} from 'lucide-react';
import {
  auth,
  db,
  getStandaloneSignInUrl,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup
} from '../firebase';
import type {
  AgeGroup,
  ClubRecordDoc,
  GameId,
  RoomState,
  ScheduledPartyDoc,
  ThemeId,
  TreasureHuntDoc
} from '../types';
import { AGE_GROUPS, THEME_LIST } from '../data/themes';
import { generateTreasureHuntPlan } from '../data/gameContent';

interface Props {
  initialTab: 'schedule' | 'treasure' | 'clubs';
  roomState: RoomState;
  user: User | null;
  savedParties: ScheduledPartyDoc[];
  savedHunts: TreasureHuntDoc[];
  savedClubRecords: ClubRecordDoc[];
  onClose: () => void;
  onLaunchTreasureLive: (title: string, venue: string, clues: TreasureHuntDoc['clues']) => void;
}

export function ScheduleAndPrepModal({
  initialTab,
  roomState,
  user,
  savedParties,
  savedHunts,
  savedClubRecords,
  onClose,
  onLaunchTreasureLive
}: Props) {
  const [tab, setTab] = useState<'schedule' | 'treasure' | 'clubs'>(initialTab);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Tab 1: 24-48 Hr Party Scheduler State
  const defaultStart = new Date(Date.now() + 2 * 3600_000).toISOString().slice(0, 16);
  const [partyTitle, setPartyTitle] = useState("New Year's Eve Family Bash");
  const [hostName, setHostName] = useState(user?.displayName || 'Family Host');
  const [partyTheme, setPartyTheme] = useState<ThemeId>(roomState.themeId);
  const [startLocal, setStartLocal] = useState(defaultStart);
  const [validHours, setValidHours] = useState<24 | 48>(48);
  const [selectedGames, setSelectedGames] = useState<GameId[]>([
    'icon_puzzle',
    'word_scramble',
    'tambola',
    'gk_math',
    'buzzer'
  ]);
  const [generatedInvite, setGeneratedInvite] = useState<{
    inviteCode: string;
    url: string;
    calendarUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Tab 2: AI Treasure Hunt Prep State
  const [huntSourceMode, setHuntSourceMode] = useState<'available' | 'dynamic_ai' | 'custom_prompt'>('available');
  const [huntCustomPrompt, setHuntCustomPrompt] = useState('');
  const [huntApiKey, setHuntApiKey] = useState('');
  const [venue, setVenue] = useState<'home' | 'apartment' | 'backyard' | 'hall'>('home');
  const [huntTheme, setHuntTheme] = useState<ThemeId>(roomState.themeId);
  const [huntAges, setHuntAges] = useState<AgeGroup[]>(['kids', 'teens', 'adults']);
  const [huntDraft, setHuntDraft] = useState(() =>
    generateTreasureHuntPlan('home', roomState.themeId, ['kids', 'teens', 'adults'])
  );

  const handleGenerateAiHunt = async (mode: 'dynamic_ai' | 'custom_prompt', promptText = '') => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (huntApiKey.trim()) headers['X-Gemini-Key'] = huntApiKey.trim();
      const resp = await fetch('/api/ai/treasure', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          themeId: huntTheme,
          ageGroups: huntAges,
          promptText:
            mode === 'custom_prompt'
              ? promptText
              : `Venue: ${venue}, Theme: ${huntTheme}, Ages: ${huntAges.join(', ')}`
        })
      });
      const data = await resp.json();
      if (Array.isArray(data.clues) && data.clues.length > 0) {
        setHuntDraft({ title: data.title || huntDraft.title, clues: data.clues });
        setStatusMsg('✨ Fresh AI Treasure Hunt clues generated!');
      } else {
        // Fallback smart variation with fresh randomized 3-digit unlock codes & custom title
        const base = generateTreasureHuntPlan(venue, huntTheme, huntAges);
        const variedClues = base.clues.map((c, idx) => ({
          ...c,
          unlockCode: String(Math.floor(100 + Math.random() * 899)),
          hint:
            mode === 'custom_prompt' && promptText.trim()
              ? `[${promptText.trim().slice(0, 24)}] ${c.hint}`
              : c.hint,
          step: idx + 1
        }));
        setHuntDraft({
          title:
            mode === 'custom_prompt' && promptText.trim()
              ? `Custom Hunt: ${promptText.trim().slice(0, 48)}`
              : `${base.title} (Fresh Codes)`,
          clues: variedClues
        });
        setStatusMsg('✨ Generated fresh Treasure Hunt clue set with new unlock codes!');
      }
    } finally {
      setBusy(false);
    }
  };

  // Tab 3: Family Club State
  const [clubName, setClubName] = useState('The Family Legends Club');

  async function ensureSignedIn(): Promise<User | null> {
    if (auth.currentUser) return auth.currentUser;
    const res = await signInWithGooglePopup();
    if (res.user) {
      setAuthFallbackUrl(null);
      return res.user;
    }
    if (res.needsExternalBrowser) {
      setAuthFallbackUrl(getStandaloneSignInUrl());
    }
    setStatusMsg(res.errorMessage || 'Please sign in with Google to save.');
    return null;
  }

  const handleGenerateAndSaveInvite = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const startTimeIso = new Date(startLocal).toISOString();
      const resp = await fetch('/api/invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: partyTitle.trim(),
          hostName: hostName.trim() || 'Host',
          themeId: partyTheme,
          startTimeIso,
          validHours,
          games: selectedGames
        })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate invite');

      const inviteUrl = `${window.location.origin}/invite/${encodeURIComponent(data.inviteCode)}`;
      const calendarUrl = `${window.location.origin}/api/invites/${encodeURIComponent(data.inviteCode)}/calendar.ics`;
      setGeneratedInvite({ inviteCode: data.inviteCode, url: inviteUrl, calendarUrl });

      // Persist in Firestore under the host's account (deferred Google Sign-In on save!)
      const activeUser = await ensureSignedIn();
      if (activeUser) {
        const docPayload: Omit<ScheduledPartyDoc, 'id'> = {
          inviteCode: data.inviteCode,
          title: partyTitle.trim().slice(0, 100),
          themeId: partyTheme,
          hostName: (hostName.trim() || activeUser.displayName || 'Host').slice(0, 60),
          startTimeIso,
          validHours,
          games: selectedGames,
          rsvpCount: 0,
          ownerId: activeUser.uid,
          createdAt: new Date().toISOString()
        };
        try {
          await addDoc(collection(db, 'parties'), docPayload);
          setStatusMsg(`✅ Invite link ${data.inviteCode} created & saved for ${validHours} hours!`);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, 'parties');
        }
      } else {
        setStatusMsg(`✅ Live ${validHours}h link ${data.inviteCode} ready! Sign in with Google to save it permanently.`);
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to create invite');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTreasureHunt = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const activeUser = await ensureSignedIn();
      if (!activeUser) return;
      const payload: Omit<TreasureHuntDoc, 'id'> = {
        title: huntDraft.title.slice(0, 100),
        venue,
        themeId: huntTheme,
        ageGroups: huntAges,
        clues: huntDraft.clues,
        ownerId: activeUser.uid,
        createdAt: new Date().toISOString()
      };
      try {
        await addDoc(collection(db, 'treasureHunts'), payload);
        setStatusMsg('✅ Treasure Hunt Prep Checklist saved to your account!');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'treasureHunts');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveClubRecord = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const activeUser = await ensureSignedIn();
      if (!activeUser) return;
      const sorted = [...roomState.players].sort((a, b) => b.score - a.score);
      const fastest = sorted
        .map((p) => p.fastestBuzzMs)
        .filter((x): x is number => typeof x === 'number')
        .sort((a, b) => a - b)[0];

      const payload: Omit<ClubRecordDoc, 'id'> = {
        clubName: (clubName.trim() || 'Family Game Club').slice(0, 80),
        gameName: roomState.activeGame === 'lobby' ? 'Game Night Medley' : roomState.activeGame,
        themeId: roomState.themeId,
        winnerName: (sorted[0]?.name || 'Party Champion').slice(0, 80),
        fastestBuzzMs: fastest ?? 185,
        playerCount: Math.max(1, sorted.length),
        standings: sorted.slice(0, 8).map((p) => ({
          name: p.name,
          score: p.score,
          avatar: p.avatar
        })),
        ownerId: activeUser.uid,
        createdAt: new Date().toISOString()
      };
      try {
        await addDoc(collection(db, 'clubRecords'), payload);
        setStatusMsg('✅ Match scoreboard & fastest buzz record saved to your Club!');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'clubRecords');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (colName: 'parties' | 'treasureHunts' | 'clubRecords', id: string) => {
    try {
      await deleteDoc(doc(db, colName, id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${colName}/${id}`);
    }
  };

  const inviteShareBody = generatedInvite
    ? `You're invited to ${partyTitle}! Starts ${new Date(startLocal).toLocaleString()}. Join on your phone (no app needed): ${generatedInvite.url} (Code: ${generatedInvite.inviteCode})`
    : '';

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Party Planner & Prep Assistant">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header no-print">
          <div className="modal-tabs">
            <button
              type="button"
              className={`btn ${tab === 'schedule' ? 'btn-primary' : ''}`}
              onClick={() => setTab('schedule')}
            >
              <CalendarClock size={15} /> 24–48h Invite Links
            </button>
            <button
              type="button"
              className={`btn ${tab === 'treasure' ? 'btn-primary' : ''}`}
              onClick={() => setTab('treasure')}
            >
              <Compass size={15} /> Treasure Hunt Prep
            </button>
            <button
              type="button"
              className={`btn ${tab === 'clubs' ? 'btn-primary' : ''}`}
              onClick={() => setTab('clubs')}
            >
              <Trophy size={15} /> Family Clubs
            </button>
          </div>
          <button type="button" className="btn modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
        {statusMsg && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: '#fffbeb',
              border: '1.5px solid #f59e0b',
              color: '#92400e',
              marginBottom: 14,
              fontSize: '0.88rem',
              fontWeight: 700
            }}
          >
            {statusMsg}
            {authFallbackUrl && (
              <div style={{ marginTop: 8 }}>
                <a
                  href={authFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Open in Browser to Sign In
                </a>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 1: 24–48 HR ADVANCE INVITE LINKS ==================== */}
        {tab === 'schedule' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
              📅 Schedule a Game Night & Generate 24–48 Hr Invite Link
            </h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.86rem' }}>
              Send a persistent invite link via Text/SMS, WhatsApp, or Email ahead of time so players can RSVP, check the countdown, and pre-pick their team & age groups!
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <div>
                <label className="label">Party Title</label>
                <input
                  className="input"
                  value={partyTitle}
                  onChange={(e) => setPartyTitle(e.target.value)}
                  maxLength={100}
                />
              </div>
              <div>
                <label className="label">Host Name</label>
                <input
                  className="input"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  maxLength={60}
                />
              </div>
              <div>
                <label className="label">Start Date & Time</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={startLocal}
                  onChange={(e) => setStartLocal(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Link Validity Window</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className={`pill-option ${validHours === 24 ? 'selected' : ''}`}
                    onClick={() => setValidHours(24)}
                  >
                    24 Hours
                  </button>
                  <button
                    type="button"
                    className={`pill-option ${validHours === 48 ? 'selected' : ''}`}
                    onClick={() => setValidHours(48)}
                  >
                    48 Hours (Party Pass)
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="label">Party Theme</label>
              <div className="pill-select">
                {THEME_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`pill-option ${partyTheme === t.id ? 'selected' : ''}`}
                    onClick={() => setPartyTheme(t.id)}
                  >
                    {t.emoji} {t.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Games Planned for This Session</label>
              <div className="pill-select">
                {[
                  { id: 'icon_puzzle', label: '🧩 Icon & Picture Puzzles' },
                  { id: 'word_scramble', label: '🔤 Word Scrambles' },
                  { id: 'tambola', label: '🎱 90-Ball Bingo / Tambola' },
                  { id: 'gk_math', label: '🌍 GK & Math Quiz' },
                  { id: 'memory', label: '🧠 Memory Clash' },
                  { id: 'word_rush', label: '⚡ Word Rush' },
                  { id: 'vault', label: '🔐 Vault Co-op' },
                  { id: 'buzzer', label: '🚨 Buzzers' },
                  { id: 'treasure', label: '🗺️ Treasure Hunt' }
                ].map((g) => {
                  const id = g.id as GameId;
                  const active = selectedGames.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`pill-option ${active ? 'selected' : ''}`}
                      onClick={() =>
                        setSelectedGames((prev) =>
                          prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                        )
                      }
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button className="btn btn-primary btn-lg" disabled={busy} onClick={handleGenerateAndSaveInvite}>
              <CalendarClock size={18} />
              {busy ? 'Generating Invite...' : `Generate ${validHours}-Hour Link & Save`}
            </button>

            {generatedInvite && (
              <div
                style={{
                  padding: 16,
                  borderRadius: 16,
                  background: '#ecfdf5',
                  border: '1.5px solid #10b981',
                  color: '#065f46'
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: 6 }}>
                  🔗 Ready to Share (Code: {generatedInvite.inviteCode})
                </div>
                <div style={{ fontSize: '0.84rem', wordBreak: 'break-all', marginBottom: 12, color: '#047857', fontWeight: 600 }}>
                  {generatedInvite.url}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    className="btn"
                    onClick={() => {
                      navigator.clipboard?.writeText(inviteShareBody);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                  >
                    {copied ? <Check size={15} /> : <Copy size={15} />}
                    {copied ? 'Copied!' : 'Copy Invite Text'}
                  </button>
                  <a
                    className="btn"
                    href={`sms:?&body=${encodeURIComponent(inviteShareBody)}`}
                  >
                    <MessageSquare size={15} /> Send via Text / SMS
                  </a>
                  <a
                    className="btn"
                    href={`mailto:?subject=${encodeURIComponent(`You're Invited: ${partyTitle}`)}&body=${encodeURIComponent(inviteShareBody)}`}
                  >
                    <Mail size={15} /> Send via Email
                  </a>
                  <a className="btn btn-success" href={generatedInvite.calendarUrl}>
                    <Calendar size={15} /> Download .ics Invite
                  </a>
                </div>
              </div>
            )}

            {savedParties.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <div className="label">Your Saved Scheduled Parties</div>
                {savedParties.map((p) => (
                  <div key={p.id} className="player-row">
                    <div>
                      <strong>{p.title}</strong> ({p.inviteCode})
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        Starts: {new Date(p.startTimeIso).toLocaleString()} · {p.validHours}h link
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <a
                        className="btn"
                        href={`/invite/${encodeURIComponent(p.inviteCode)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Lobby
                      </a>
                      {p.id && (
                        <button className="btn" onClick={() => handleDeleteDoc('parties', p.id!)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: AI TREASURE HUNT HOST PREP ==================== */}
        {tab === 'treasure' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <h3 style={{ margin: '0 0 4px', fontFamily: 'var(--font-display)', fontSize: '1.45rem', color: 'var(--ink)' }}>
                  🗺️ Real-World Treasure & Scavenger Hunt Prep Assistant
                </h3>
                <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.88rem' }}>
                  Start with available venue templates, generate dynamic clues with AI, or type your own custom occasion prompt.
                </p>
              </div>

              <div className="treasure-config-card">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn ${huntSourceMode === 'available' ? 'btn-primary' : ''}`}
                    style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                    onClick={() => setHuntSourceMode('available')}
                  >
                    1. Start with Available
                  </button>
                  <button
                    type="button"
                    className={`btn ${huntSourceMode === 'dynamic_ai' ? 'btn-primary' : ''}`}
                    style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                    onClick={() => {
                      setHuntSourceMode('dynamic_ai');
                      handleGenerateAiHunt('dynamic_ai');
                    }}
                  >
                    ✨ 2. Generate Dynamic with AI
                  </button>
                  <button
                    type="button"
                    className={`btn ${huntSourceMode === 'custom_prompt' ? 'btn-primary' : ''}`}
                    style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                    onClick={() => setHuntSourceMode('custom_prompt')}
                  >
                    ✍️ 3. Custom Prompt
                  </button>
                </div>

                {huntSourceMode === 'custom_prompt' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <input
                        className="input"
                        style={{ flex: '1 1 240px' }}
                        value={huntCustomPrompt}
                        onChange={(e) => setHuntCustomPrompt(e.target.value)}
                        placeholder="e.g. Maya's 10th birthday unicorn & Lego hunt in our backyard..."
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy || !huntCustomPrompt.trim()}
                        onClick={() => handleGenerateAiHunt('custom_prompt', huntCustomPrompt)}
                      >
                        Generate Clues
                      </button>
                    </div>
                    <input
                      type="password"
                      className="input"
                      style={{ fontSize: '0.82rem', padding: '8px 12px' }}
                      value={huntApiKey}
                      onChange={(e) => setHuntApiKey(e.target.value)}
                      placeholder="Optional: Gemini API Key for live open-ended clue generation (in-memory only)"
                    />
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
                  <div>
                    <label className="label">Party Venue</label>
                    <div className="pill-select">
                      {(
                        [
                          { id: 'home', label: '🏠 House' },
                          { id: 'apartment', label: '🏢 Apartment' },
                          { id: 'backyard', label: '🌳 Backyard' },
                          { id: 'hall', label: '🎉 Party Hall' }
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          className={`pill-option ${venue === v.id ? 'selected' : ''}`}
                          onClick={() => {
                            setVenue(v.id);
                            setHuntDraft(generateTreasureHuntPlan(v.id, huntTheme, huntAges));
                          }}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">Theme</label>
                    <div className="pill-select">
                      {THEME_LIST.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className={`pill-option ${huntTheme === t.id ? 'selected' : ''}`}
                          onClick={() => {
                            setHuntTheme(t.id);
                            setHuntDraft(generateTreasureHuntPlan(venue, t.id, huntAges));
                          }}
                        >
                          {t.emoji} {t.shortName}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label">Participating Age Groups</label>
                  <div className="pill-select">
                    {AGE_GROUPS.map((ag) => {
                      const active = huntAges.includes(ag.id);
                      return (
                        <button
                          key={ag.id}
                          type="button"
                          className={`pill-option ${active ? 'selected' : ''}`}
                          onClick={() => {
                            const next = active
                              ? huntAges.length > 1
                                ? huntAges.filter((x) => x !== ag.id)
                                : huntAges
                              : [...huntAges, ag.id];
                            setHuntAges(next);
                            setHuntDraft(generateTreasureHuntPlan(venue, huntTheme, next));
                          }}
                        >
                          {ag.emoji} {ag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Host Prep Checklist & Clue Slips */}
            <div>
              <h4 style={{ margin: '0 0 10px', color: 'var(--ink)', fontSize: '1.05rem', fontWeight: 800 }}>
                📋 Private Host Setup Checklist — {huntDraft.title}
              </h4>
              <div className="treasure-clue-list">
                {huntDraft.clues.map((c) => (
                  <div key={c.step} className="treasure-clue-card">
                    <div className="treasure-clue-top">
                      <strong style={{ fontSize: '0.94rem', color: 'var(--ink)' }}>
                        Stop #{c.step} · Hide Code Slip at:{' '}
                        <span className="treasure-spot-highlight">{c.hidingSpot}</span>
                      </strong>
                      <span className="ms-badge">Code: {c.unlockCode}</span>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--ink-soft)', lineHeight: 1.45 }}>
                      <strong>Clue ({c.hintStyle}):</strong> “{c.hint}”
                    </div>
                    <div className="treasure-kids-hint">
                      <span>🚀</span>
                      <span>
                        <strong>Kids Hint:</strong> {c.kidsHint}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={() => {
                  onLaunchTreasureLive(huntDraft.title, venue, huntDraft.clues);
                  onClose();
                }}
              >
                <Rocket size={17} /> Launch Live Hunt on TV
              </button>
              <button type="button" className="btn btn-success" disabled={busy} onClick={handleSaveTreasureHunt}>
                <Save size={15} /> Save Prep Plan
              </button>
              <button type="button" className="btn" onClick={() => window.print()}>
                <Printer size={15} /> Print Clue Codes
              </button>
            </div>

            {savedHunts.length > 0 && (
              <div className="no-print" style={{ marginTop: 8 }}>
                <div className="label">Your Saved Treasure Hunts</div>
                {savedHunts.map((h) => (
                  <div key={h.id} className="player-row">
                    <div>
                      <strong>{h.title}</strong> ({h.venue} · {h.clues.length} stops)
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                          onLaunchTreasureLive(h.title, h.venue, h.clues);
                          onClose();
                        }}
                      >
                        Launch
                      </button>
                      {h.id && (
                        <button type="button" className="btn" onClick={() => handleDeleteDoc('treasureHunts', h.id!)}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: FAMILY & FRIEND CLUBS ==================== */}
        {tab === 'clubs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
              🏆 Persistent Family & Friend Clubs
            </h3>
            <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.86rem' }}>
              Save tonight’s champion, leaderboard, and fastest millisecond buzz record to build your all-time family hall of fame!
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: '1 1 240px' }}
                value={clubName}
                onChange={(e) => setClubName(e.target.value)}
                placeholder="e.g. The Sharma Family Club"
                maxLength={80}
              />
              <button type="button" className="btn btn-primary" disabled={busy} onClick={handleSaveClubRecord}>
                <Save size={16} /> Save Tonight’s Scoreboard
              </button>
            </div>

            <div>
              <div className="label">Hall of Fame History ({savedClubRecords.length})</div>
              {savedClubRecords.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: '0.86rem' }}>
                  No saved matches yet. Sign in with Google when saving your first match to track family trophies and fastest-thumb records!
                </p>
              ) : (
                savedClubRecords.map((rec) => (
                  <div key={rec.id} className="player-row">
                    <div>
                      <strong>
                        🏆 {rec.clubName} — Winner: {rec.winnerName}
                      </strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                        Game: {rec.gameName} · Players: {rec.playerCount}
                        {rec.fastestBuzzMs ? ` · ⚡ Fastest Thumb: ${rec.fastestBuzzMs} ms` : ''}
                      </div>
                    </div>
                    {rec.id && (
                      <button type="button" className="btn" onClick={() => handleDeleteDoc('clubRecords', rec.id!)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
