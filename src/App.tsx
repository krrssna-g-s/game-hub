import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, query, where, type Unsubscribe } from 'firebase/firestore';
import { LogIn, LogOut, Smartphone, Tv } from 'lucide-react';
import {
  auth,
  db,
  getStandaloneSignInUrl,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutHost
} from './firebase';
import { useGameSocket } from './hooks/useGameSocket';
import { THEMES } from './data/themes';
import type { ClubRecordDoc, ScheduledPartyDoc, TreasureHuntDoc } from './types';
import { TVHostView } from './components/TVHostView';
import { PhoneControllerView } from './components/PhoneControllerView';
import { ScheduleAndPrepModal } from './components/ScheduleAndPrepModal';
import { InviteLobbyView } from './components/InviteLobbyView';

function makeInitialRoomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `PLAY-${num}`;
}

export function App() {
  const path = window.location.pathname;
  const searchParams = useMemo(() => new URLSearchParams(window.location.search), []);
  const urlRoom = searchParams.get('room') || '';
  const inviteMatch = path.match(/^\/invite\/([^/]+)/i);
  const inviteCode = inviteMatch ? decodeURIComponent(inviteMatch[1]) : null;
  const isPhoneRoute = path.startsWith('/play');

  const [mode, setMode] = useState<'host' | 'phone'>(isPhoneRoute ? 'phone' : 'host');
  const [hostRoomCode] = useState(() => (urlRoom ? urlRoom.toUpperCase() : makeInitialRoomCode()));
  const [modalTab, setModalTab] = useState<'schedule' | 'treasure' | 'clubs' | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authNotice, setAuthNotice] = useState<{ msg: string; url?: string } | null>(null);

  const [savedParties, setSavedParties] = useState<ScheduledPartyDoc[]>([]);
  const [savedHunts, setSavedHunts] = useState<TreasureHuntDoc[]>([]);
  const [savedClubRecords, setSavedClubRecords] = useState<ClubRecordDoc[]>([]);

  const {
    connected,
    roomState,
    lastEvent,
    playerId,
    clockOffsetMs,
    rttMs,
    earlyLockoutUntil,
    feedbackToast,
    lastError,
    send,
    getCorrectedNow
  } = useGameSocket();

  // Attach host room automatically when in TV Host mode
  useEffect(() => {
    if (!inviteCode && mode === 'host' && connected) {
      send({ type: 'host_attach', code: hostRoomCode, themeId: 'studio', locationId: 'us' });
    }
  }, [inviteCode, mode, connected, hostRoomCode, send]);

  // Scoped Firestore listeners gated strictly inside onAuthStateChanged
  useEffect(() => {
    let unsubParties: Unsubscribe | null = null;
    let unsubHunts: Unsubscribe | null = null;
    let unsubClubs: Unsubscribe | null = null;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      unsubParties?.();
      unsubHunts?.();
      unsubClubs?.();
      unsubParties = null;
      unsubHunts = null;
      unsubClubs = null;

      if (!currentUser) {
        setSavedParties([]);
        setSavedHunts([]);
        setSavedClubRecords([]);
        return;
      }

      const qParties = query(collection(db, 'parties'), where('ownerId', '==', currentUser.uid));
      unsubParties = onSnapshot(
        qParties,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ScheduledPartyDoc, 'id'>) }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setSavedParties(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'parties')
      );

      const qHunts = query(collection(db, 'treasureHunts'), where('ownerId', '==', currentUser.uid));
      unsubHunts = onSnapshot(
        qHunts,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<TreasureHuntDoc, 'id'>) }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setSavedHunts(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'treasureHunts')
      );

      const qClubs = query(collection(db, 'clubRecords'), where('ownerId', '==', currentUser.uid));
      unsubClubs = onSnapshot(
        qClubs,
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<ClubRecordDoc, 'id'>) }))
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setSavedClubRecords(items);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'clubRecords')
      );
    });

    return () => {
      unsubAuth();
      unsubParties?.();
      unsubHunts?.();
      unsubClubs?.();
    };
  }, []);

  const theme = THEMES[roomState?.themeId || 'studio'] || THEMES.studio;
  const isHostInGame = !inviteCode && mode === 'host' && Boolean(roomState && roomState.activeGame !== 'lobby');

  const handleSignIn = async () => {
    const res = await signInWithGooglePopup();
    if (res.user) {
      setAuthNotice(null);
    } else if (res.errorMessage) {
      setAuthNotice({
        msg: res.errorMessage,
        url: res.needsExternalBrowser ? getStandaloneSignInUrl() : undefined
      });
    }
  };

  return (
    <div
      className="app-shell"
      style={{
        ['--accent' as string]: theme.accent,
        ['--accent-dark' as string]: theme.accentDark
      }}
    >
      {/* Minimalist White Prism Background Wallpaper */}
      <div
        className="app-bg-wallpaper"
        style={{ backgroundImage: `url(${theme.bgImage})` }}
        aria-hidden="true"
      />
      <div className="app-bg-scrim" style={{ background: theme.scrimGradient }} aria-hidden="true" />

      {/* Subtle Ambient Floating Accents */}
      <div className="ambient-particles" aria-hidden="true">
        {theme.particles.map((glyph, idx) => (
          <span
            key={idx}
            className="ambient-particle"
            style={{
              left: `${14 + idx * 24}%`,
              animationDuration: `${18 + idx * 4}s`,
              animationDelay: `${idx * 2.2}s`
            }}
          >
            {glyph}
          </span>
        ))}
      </div>

      <div className="main-layer">
        {/* Hide Top Header Completely During Active TV Gameplay for Pure Full-Screen Arena! */}
        {!isHostInGame && (
          <header className="topbar no-print">
            <div className="brand">
              <div
                className="brand-icon"
                style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accentSecondary})` }}
              >
                {theme.emoji}
              </div>
              <div>
                <h1>PartyPulse</h1>
                <small>Family & Friends Game Hub · TV + 3D Phone Buzzers</small>
              </div>
            </div>

            <div className="topbar-actions">
              {!inviteCode && (
                <>
                  <button
                    className={`btn ${mode === 'host' ? 'btn-primary' : ''}`}
                    onClick={() => setMode('host')}
                  >
                    <Tv size={15} /> TV Host Screen
                  </button>
                  <button
                    className={`btn ${mode === 'phone' ? 'btn-primary' : ''}`}
                    onClick={() => setMode('phone')}
                  >
                    <Smartphone size={15} /> Phone Controller
                  </button>
                </>
              )}

              {user ? (
                <button className="btn" onClick={() => signOutHost()}>
                  <LogOut size={15} />
                  {user.displayName?.split(' ')[0] || 'Host'} · Sign Out
                </button>
              ) : (
                <button className="btn" onClick={handleSignIn}>
                  <LogIn size={15} /> Sign in with Google
                </button>
              )}
            </div>
          </header>
        )}

        {authNotice && !isHostInGame && (
          <div
            style={{
              maxWidth: 720,
              margin: '14px auto 0',
              padding: '12px 16px',
              borderRadius: 14,
              background: '#fffbeb',
              border: '1.5px solid #f59e0b',
              color: '#92400e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap'
            }}
          >
            <span style={{ fontSize: '0.88rem', fontWeight: 700 }}>{authNotice.msg}</span>
            {authNotice.url && (
              <a
                href={authNotice.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Open in Browser to Sign In
              </a>
            )}
          </div>
        )}

        {inviteCode ? (
          <InviteLobbyView code={inviteCode} />
        ) : mode === 'host' ? (
          roomState ? (
            <TVHostView
              roomState={roomState}
              lastEvent={lastEvent}
              send={send}
              onOpenScheduler={() => setModalTab('schedule')}
              onOpenTreasurePrep={() => setModalTab('treasure')}
              onOpenClubs={() => setModalTab('clubs')}
            />
          ) : (
            <div className="container" style={{ textAlign: 'center', paddingTop: 96 }}>
              <div className="glass-card" style={{ maxWidth: 480, margin: '0 auto' }}>
                <div style={{ fontSize: '2.4rem', marginBottom: 8 }}>✨</div>
                <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 6px' }}>
                  Preparing Your Game Stage...
                </h2>
                <p style={{ margin: 0, color: 'var(--muted)' }}>
                  Connecting live room {hostRoomCode}
                </p>
              </div>
            </div>
          )
        ) : (
          <PhoneControllerView
            initialRoomCode={urlRoom || hostRoomCode}
            roomState={roomState}
            playerId={playerId}
            connected={connected}
            rttMs={rttMs}
            clockOffsetMs={clockOffsetMs}
            earlyLockoutUntil={earlyLockoutUntil}
            lastError={lastError}
            send={send}
            getCorrectedNow={getCorrectedNow}
          />
        )}

        {modalTab && roomState && (
          <ScheduleAndPrepModal
            initialTab={modalTab}
            roomState={roomState}
            user={user}
            savedParties={savedParties}
            savedHunts={savedHunts}
            savedClubRecords={savedClubRecords}
            onClose={() => setModalTab(null)}
            onLaunchTreasureLive={(title, venue, clues) =>
              send({ type: 'treasure_launch', title, venue, clues })
            }
          />
        )}

        {feedbackToast && (
          <div className="toast-banner" role="status" aria-live="polite">
            {feedbackToast}
          </div>
        )}
      </div>
    </div>
  );
}
