import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Play, Sparkles } from 'lucide-react';
import type { AgeGroup, ThemeId } from '../types';
import { AGE_GROUPS, AVATARS, THEMES } from '../data/themes';

interface InviteData {
  inviteCode: string;
  title: string;
  hostName: string;
  themeId: ThemeId;
  startTimeIso: string;
  validHours: number;
  games: string[];
  rsvps: { name: string; isTeam: boolean; ageGroups: AgeGroup[]; avatar: string }[];
  isLive?: boolean;
}

export function InviteLobbyView({ code }: { code: string }) {
  const [invite, setInvite] = useState<InviteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [isTeam, setIsTeam] = useState(false);
  const [ageGroups, setAgeGroups] = useState<AgeGroup[]>(['adults']);
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [rsvped, setRsvped] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState('');

  useEffect(() => {
    fetch(`/api/invites/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Invite link not found or expired.'))))
      .then((data) => setInvite(data))
      .catch((err) => setError(err.message));
  }, [code]);

  useEffect(() => {
    if (!invite) return;
    const tick = () => {
      const diff = new Date(invite.startTimeIso).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('Party Time — Live Now!');
        return;
      }
      const hrs = Math.floor(diff / 3600_000);
      const mins = Math.floor((diff % 3600_000) / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setCountdown(`${hrs}h ${mins}m ${secs}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [invite]);

  if (error) {
    return (
      <div className="phone-shell">
        <div className="glass-card" style={{ textAlign: 'center' }}>
          <h2>Invite Not Found</h2>
          <p style={{ color: 'var(--muted)' }}>{error}</p>
          <a href={`/play?room=${encodeURIComponent(code)}`} className="btn btn-primary">
            Try Joining Room {code} Directly
          </a>
        </div>
      </div>
    );
  }

  if (!invite) {
    return (
      <div className="phone-shell">
        <div className="glass-card" style={{ textAlign: 'center' }}>
          Loading party invitation...
        </div>
      </div>
    );
  }

  const theme = THEMES[invite.themeId] || THEMES.studio;

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    setRsvpError(null);
    try {
      const resp = await fetch(`/api/invites/${encodeURIComponent(invite.inviteCode)}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), isTeam, ageGroups, avatar })
      });
      if (!resp.ok) {
        let message = 'Could not save your RSVP. Please try again.';
        try {
          const errData = (await resp.json()) as { error?: string; message?: string };
          if (errData?.error || errData?.message) {
            message = errData.error || errData.message || message;
          }
        } catch {
          // keep fallback message when response body is not JSON
        }
        setRsvpError(message);
        return;
      }
      const updated = await resp.json();
      setInvite({ ...invite, rsvps: updated.rsvps });
      setRsvped(true);
    } catch {
      setRsvpError('Network error while submitting your RSVP. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="phone-shell" style={{ maxWidth: 560 }}>
      <div className="glass-card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '3rem' }}>{theme.emoji}</div>
        <span className="tag" style={{ background: theme.badgeBg, color: theme.badgeText }}>
          Hosted by {invite.hostName} · {invite.validHours}h Party Link
        </span>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', margin: '10px 0 4px' }}>
          {invite.title}
        </h2>
        <p style={{ color: 'var(--muted)', margin: '0 0 14px' }}>
          Starts {new Date(invite.startTimeIso).toLocaleString()}
        </p>

        <div
          style={{
            padding: 16,
            borderRadius: 18,
            background: 'var(--surface-subtle)',
            border: '1px solid var(--border)',
            color: 'var(--ink)',
            marginBottom: 16
          }}
        >
          <div
            style={{
              fontSize: '0.78rem',
              color: 'var(--ink-soft)',
              textTransform: 'uppercase',
              fontWeight: 800,
              letterSpacing: '0.04em'
            }}
          >
            Countdown to Kickoff
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', color: 'var(--accent)' }}>
            {countdown}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginBottom: 18 }}>
          <a href={`/play?room=${encodeURIComponent(invite.inviteCode)}`} className="btn btn-primary btn-lg">
            <Play size={17} /> Enter Live Game Room
          </a>
          <a
            href={`/api/invites/${encodeURIComponent(invite.inviteCode)}/calendar.ics`}
            className="btn"
          >
            <Calendar size={16} /> Add to Calendar (.ics)
          </a>
        </div>

        {!rsvped ? (
          <form onSubmit={submitRsvp} style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color={theme.accent} /> RSVP & Claim Your Seat Ahead of Time
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className={`pill-option ${!isTeam ? 'selected' : ''}`}
                onClick={() => setIsTeam(false)}
              >
                👤 Individual
              </button>
              <button
                type="button"
                className={`pill-option ${isTeam ? 'selected' : ''}`}
                onClick={() => setIsTeam(true)}
              >
                👨‍👩‍👧‍👦 Mixed-Age Team
              </button>
            </div>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isTeam ? 'Team Name (e.g. Golden Eagles)' : 'Your Nickname'}
              required
            />
            <div className="pill-select">
              {AGE_GROUPS.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  className={`pill-option ${ageGroups.includes(ag.id) ? 'selected' : ''}`}
                  onClick={() =>
                    setAgeGroups((prev) =>
                      isTeam
                        ? prev.includes(ag.id)
                          ? prev.length > 1
                            ? prev.filter((x) => x !== ag.id)
                            : prev
                          : [...prev, ag.id]
                        : [ag.id]
                    )
                  }
                >
                  {ag.emoji} {ag.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {AVATARS.slice(0, 8).map((av) => (
                <button
                  key={av}
                  type="button"
                  className={`pill-option ${avatar === av ? 'selected' : ''}`}
                  onClick={() => setAvatar(av)}
                >
                  {av}
                </button>
              ))}
            </div>
            {rsvpError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'rgba(185, 28, 28, 0.16)',
                  border: '1px solid rgba(248, 113, 113, 0.45)',
                  color: '#fecaca',
                  fontSize: '0.86rem',
                  fontWeight: 700
                }}
              >
                {rsvpError}
              </div>
            )}
            <button type="submit" className="btn btn-success" disabled={submitting}>
              <CheckCircle2 size={16} /> {submitting ? 'Saving RSVP…' : 'Confirm RSVP'}
            </button>
          </form>
        ) : (
          <div style={{ padding: 14, borderRadius: 14, background: '#ecfdf5', color: '#065f46', fontWeight: 700 }}>
            ✅ You’re on the RSVP list! Tap “Enter Live Game Room” when the host goes live.
          </div>
        )}

        {invite.rsvps.length > 0 && (
          <div style={{ marginTop: 18, textAlign: 'left' }}>
            <div className="label">Who’s Coming ({invite.rsvps.length})</div>
            <div className="pill-select">
              {invite.rsvps.map((r, i) => (
                <span key={i} className="tag">
                  {r.avatar} {r.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
