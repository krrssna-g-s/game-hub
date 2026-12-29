import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Gamepad2, Play, QrCode, RotateCcw, Sparkles, Trophy, Tv, Volume2, Zap } from 'lucide-react';
import { playEnterHubChime, playWooplioIntroSound, unlockAudio } from '../utils/sound';
import { WooplioAnimatedLogo } from './WooplioAnimatedLogo';

interface Props {
  roomCode: string;
  playerCount: number;
  onEnter: () => void;
}

export function TVSplashScreen({ roomCode, playerCount, onEnter }: Props) {
  const [exiting, setExiting] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [introKey, setIntroKey] = useState(0);
  const [introSoundPlayed, setIntroSoundPlayed] = useState(false);

  const h = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
  const joinBase =
    h === 'wooplio.com' || h === 'www.wooplio.com' || h === 'wooplio.app' || h === 'www.wooplio.app'
      ? 'https://wooplio.app'
      : window.location.origin;
  const joinUrl = `${joinBase}/play?room=${encodeURIComponent(roomCode)}`;

  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#110F0E', light: '#ffffff' }
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [joinUrl]);

  // Attempt synchronized studio intro sound on mount (plays automatically on TVs/browsers allowing autoplay)
  useEffect(() => {
    const played = playWooplioIntroSound();
    if (played) {
      setIntroSoundPlayed(true);
    }
  }, []);

  const handleReplayIntro = () => {
    unlockAudio();
    setIntroKey((k) => k + 1);
    setTimeout(() => {
      const ok = playWooplioIntroSound();
      if (ok) setIntroSoundPlayed(true);
    }, 20);
  };

  const handleEnter = () => {
    if (exiting) return;
    unlockAudio();
    playEnterHubChime();
    setExiting(true);
    setTimeout(() => {
      onEnter();
    }, 340);
  };

  // Allow TV remote OK / Enter / Space to enter immediately, and Escape to hide QR
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQr(false);
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'A') {
          e.preventDefault();
          handleEnter();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exiting]);

  return (
    <main className={`nc-splash ${exiting ? 'is-exiting' : ''}`} aria-label="Wooplio TV Splash Screen">
      {/* Animated Ambient Cinema Orbs */}
      <div className="nc-splash-orb nc-splash-orb-1" aria-hidden="true" />
      <div className="nc-splash-orb nc-splash-orb-2" aria-hidden="true" />
      <div className="nc-splash-grid-glow" aria-hidden="true" />

      {/* Top Status Bar */}
      <header className="nc-splash-top">
        <div className="nc-splash-pill">
          <span className="nc-splash-dot" aria-hidden="true" />
          <Tv size={15} color="var(--secondary)" />
          <span>4K Living-Room Stage Ready</span>
        </div>

        <div className="nc-splash-pill">
          <span style={{ color: 'var(--muted)' }}>Room Code</span>
          <span className="nc-splash-code">{roomCode}</span>
          {playerCount > 0 && (
            <span style={{ color: 'var(--secondary)', fontWeight: 800 }}>
              · {playerCount} Live
            </span>
          )}
        </div>
      </header>

      {/* Center Brand Hero */}
      <section className="nc-splash-center">
        <div className="nc-splash-logo-wrap">
          <div className="nc-splash-logo-ring" aria-hidden="true" />
          <button
            type="button"
            className="nc-splash-logo-frame nc-splash-logo-btn"
            onClick={handleReplayIntro}
            aria-label="Replay Wooplio animated logo intro with sound"
            title="Click to replay logo intro with sound"
          >
            <WooplioAnimatedLogo key={introKey} size={172} />
            <div key={`sheen-${introKey}`} className="nc-splash-sheen" aria-hidden="true" />
          </button>
        </div>

        <div className="nc-splash-copy">
          <h1 className="nc-splash-title">Wooplio</h1>
          <p className="nc-splash-subtitle">
            Family &amp; Friends Game Hub · TV + 3D Phone Buzzers
          </p>
        </div>

        <div className="nc-splash-actions">
          <button
            type="button"
            className="nc-btn-play nc-splash-cta"
            onClick={handleEnter}
            autoFocus
          >
            <Play size={20} fill="currentColor" />
            <span>Enter Game Hub</span>
          </button>

          <button
            type="button"
            className="nc-btn-sec nc-splash-cta-sec"
            onClick={handleReplayIntro}
          >
            {introSoundPlayed ? <RotateCcw size={17} color="var(--accent)" /> : <Volume2 size={18} color="var(--accent)" />}
            <span>{introSoundPlayed ? 'Replay Intro' : 'Play Intro Sound'}</span>
          </button>

          <button
            type="button"
            className="nc-btn-sec nc-splash-cta-sec"
            onClick={() => setShowQr((v) => !v)}
          >
            <QrCode size={18} color="var(--secondary)" />
            <span>{showQr ? 'Hide Quick Pair' : 'Quick Pair Phone'}</span>
          </button>
        </div>

        {showQr && (
          <div className="nc-splash-qr-card" role="region" aria-label="Quick Pair QR Code">
            {qrDataUrl && <img src={qrDataUrl} alt={`QR Code for room ${roomCode}`} />}
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--secondary)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
                Scan With Any Phone
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)', margin: '2px 0 4px' }}>
                {roomCode}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink)', marginBottom: 4 }}>
                wooplio.app/play
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Zero app install · 3D millisecond buzzers ready
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Feature Strip */}
      <footer className="nc-splash-footer">
        <span className="nc-splash-feat">
          <Gamepad2 size={17} color="var(--accent)" />
          <span>10 Party Games</span>
        </span>
        <span className="nc-splash-feat">
          <Zap size={17} color="var(--secondary)" />
          <span>Millisecond 3D Buzzers</span>
        </span>
        <span className="nc-splash-feat">
          <Sparkles size={17} color="var(--tertiary)" />
          <span>AI Dynamic Decks</span>
        </span>
        <span className="nc-splash-feat">
          <Trophy size={17} color="var(--accent)" />
          <span>Live Session Leaderboards</span>
        </span>
      </footer>
    </main>
  );
}
