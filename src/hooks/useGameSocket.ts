import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomState } from '../types';

export interface SocketEvent {
  kind: string;
  [key: string]: unknown;
}

const PLAYER_SESSION_KEY = 'wooplio_player_session';
const SEEN_ANSWERS_KEY = 'wooplio_seen_answers_v1';

function readSeenAnswers(): string[] {
  try {
    const raw = window.localStorage.getItem(SEEN_ANSWERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(-250) : [];
  } catch {
    return [];
  }
}

function appendSeenAnswer(value: string | undefined | null): void {
  const clean = String(value || '').trim();
  if (!clean) return;
  const normalized = clean.startsWith('sk_') ? clean : clean.toUpperCase();
  try {
    const list = readSeenAnswers();
    if (list.includes(normalized)) return;
    const next = [...list, normalized].slice(-250);
    window.localStorage.setItem(SEEN_ANSWERS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota / private mode restrictions
  }
}

interface StoredPlayerSession {
  code?: string;
  playerId?: string;
  playerToken?: string;
}

function readPlayerSession(): StoredPlayerSession | null {
  try {
    const raw = window.sessionStorage.getItem(PLAYER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredPlayerSession;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writePlayerSession(session: StoredPlayerSession): void {
  try {
    window.sessionStorage.setItem(PLAYER_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota / private mode restrictions
  }
}

function withStoredPlayerToken(payload: Record<string, unknown>): Record<string, unknown> {
  const stored = readPlayerSession();
  if (!stored?.playerToken) return payload;
  const payloadCode = typeof payload.code === 'string' ? payload.code.toUpperCase() : '';
  const storedCode = typeof stored.code === 'string' ? stored.code.toUpperCase() : '';
  if (storedCode && payloadCode && storedCode !== payloadCode) {
    return payload;
  }
  return {
    ...payload,
    ...(payload.playerId ? {} : stored.playerId ? { playerId: stored.playerId } : {}),
    ...(payload.playerToken ? {} : { playerToken: stored.playerToken })
  };
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [lastEvent, setLastEvent] = useState<SocketEvent | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [isHostRemoteClaimed, setIsHostRemoteClaimed] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [rttMs, setRttMs] = useState(25);
  const [earlyLockoutUntil, setEarlyLockoutUntil] = useState(0);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const offsetRef = useRef(0);
  const rttRef = useRef(25);
  const samplesRef = useRef<{ offset: number; rtt: number }[]>([]);
  const playerIdRef = useRef<string | null>(null);
  const pendingHostAttachRef = useRef<Record<string, unknown> | null>(null);
  const pendingHostClaimRef = useRef<Record<string, unknown> | null>(null);
  const pendingPlayerJoinRef = useRef<Record<string, unknown> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Record played puzzle answers/questions locally ONLY during active games (never in lobby!)
  // Uses opaque seenKey when unrevealed so skipped puzzles still count toward anti-repeat.
  useEffect(() => {
    if (!roomState || roomState.activeGame === 'lobby') return;
    if (roomState.activeGame === 'icon_puzzle') {
      const token = roomState.iconPuzzle?.currentItem?.answer || roomState.iconPuzzle?.currentItem?.seenKey;
      if (token) appendSeenAnswer(token);
    }
    if (roomState.activeGame === 'word_scramble') {
      const token = roomState.wordScramble?.currentItem?.answer || roomState.wordScramble?.currentItem?.seenKey;
      if (token) appendSeenAnswer(token);
    }
    if (roomState.activeGame === 'gk_math' && roomState.gkMath?.question?.question) {
      appendSeenAnswer(roomState.gkMath.question.question);
    }
  }, [
    roomState?.activeGame,
    roomState?.iconPuzzle?.currentItem?.answer,
    roomState?.iconPuzzle?.currentItem?.seenKey,
    roomState?.wordScramble?.currentItem?.answer,
    roomState?.wordScramble?.currentItem?.seenKey,
    roomState?.gkMath?.question?.question
  ]);

  const showToast = useCallback((text: string, durationMs: number) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setFeedbackToast(text);
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setFeedbackToast(null);
    }, durationMs);
  }, []);

  const send = useCallback((payload: Record<string, unknown>) => {
    let outgoing = payload;
    if (payload.type === 'host_attach') {
      setLastError(null);
      if (!Array.isArray(payload.excludeAnswers)) {
        outgoing = { ...payload, excludeAnswers: readSeenAnswers() };
      }
      pendingHostAttachRef.current = outgoing;
    } else if (payload.type === 'host_claim_room') {
      setLastError(null);
      if (!Array.isArray(payload.excludeAnswers)) {
        outgoing = { ...payload, excludeAnswers: readSeenAnswers() };
      }
      pendingHostClaimRef.current = outgoing;
    } else if (payload.type === 'host_release_remote') {
      pendingHostClaimRef.current = null;
      setIsHostRemoteClaimed(false);
    } else if (payload.type === 'player_join') {
      setLastError(null);
      outgoing = withStoredPlayerToken(payload);
      pendingPlayerJoinRef.current = outgoing;
    } else if (payload.type === 'start_game' || payload.type === 'load_content_source') {
      if (!Array.isArray(payload.excludeAnswers)) {
        outgoing = { ...payload, excludeAnswers: readSeenAnswers() };
      }
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(outgoing));
    }
  }, []);

  const getCorrectedNow = useCallback(() => {
    return Math.round(Date.now() + offsetRef.current);
  }, []);

  useEffect(() => {
    let closed = false;
    let reconnectAttempt = 0;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let burstTimers: ReturnType<typeof setTimeout>[] = [];

    const clearBurstTimers = () => {
      for (const t of burstTimers) clearTimeout(t);
      burstTimers = [];
    };

    const sendClockBurst = (ws: WebSocket, count = 5) => {
      clearBurstTimers();
      for (let i = 0; i < count; i++) {
        const timer = setTimeout(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'clock_ping', t0: Date.now() }));
          }
        }, i * 140);
        burstTimers.push(timer);
      }
    };

    const connect = () => {
      if (closed) return;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttempt = 0;
        samplesRef.current = [];
        setConnected(true);
        sendClockBurst(ws, 5);
        if (pendingHostAttachRef.current) {
          ws.send(JSON.stringify(pendingHostAttachRef.current));
        }
        if (pendingHostClaimRef.current) {
          ws.send(JSON.stringify(pendingHostClaimRef.current));
        }
        if (pendingPlayerJoinRef.current) {
          const replayPayload = withStoredPlayerToken(pendingPlayerJoinRef.current);
          pendingPlayerJoinRef.current = replayPayload;
          ws.send(JSON.stringify(replayPayload));
        }
        if (pingTimer) clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'clock_ping', t0: Date.now() }));
          }
        }, 10_000);
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }

        if (msg.type === 'clock_pong') {
          const t1 = Date.now();
          const t0 = Number(msg.t0) || t1;
          const serverTime = Number(msg.serverTime) || t1;
          const rtt = Math.max(1, t1 - t0);
          const offset = serverTime - (t0 + rtt / 2);
          samplesRef.current = [...samplesRef.current.slice(-7), { offset, rtt }];
          const sorted = [...samplesRef.current].sort((a, b) => a.rtt - b.rtt);
          const best = sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)));
          const avgOffset = best.reduce((s, x) => s + x.offset, 0) / best.length;
          const avgRtt = Math.round(best.reduce((s, x) => s + x.rtt, 0) / best.length);
          offsetRef.current = avgOffset;
          rttRef.current = avgRtt;
          setClockOffsetMs(Math.round(avgOffset));
          setRttMs(avgRtt);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'update_rtt', rttMs: avgRtt }));
          }
          return;
        }

        if (msg.type === 'attached') {
          setLastError(null);
          const nextPlayerId = typeof msg.playerId === 'string' ? msg.playerId : undefined;
          const nextPlayerToken = typeof msg.playerToken === 'string' ? msg.playerToken : undefined;
          const nextCode =
            typeof msg.code === 'string'
              ? msg.code
              : typeof pendingPlayerJoinRef.current?.code === 'string'
                ? pendingPlayerJoinRef.current.code
                : undefined;

          if (nextPlayerId) {
            playerIdRef.current = nextPlayerId;
            setPlayerId(nextPlayerId);
          }
          if (nextPlayerToken) {
            writePlayerSession({
              code: nextCode,
              playerId: nextPlayerId ?? playerIdRef.current ?? undefined,
              playerToken: nextPlayerToken
            });
          }
          if (pendingPlayerJoinRef.current && (nextPlayerId || nextPlayerToken)) {
            pendingPlayerJoinRef.current = {
              ...pendingPlayerJoinRef.current,
              code: nextCode,
              ...(nextPlayerId ? { playerId: nextPlayerId } : {}),
              ...(nextPlayerToken ? { playerToken: nextPlayerToken } : {})
            };
          }
          return;
        }

        if (msg.type === 'host_claimed') {
          setLastError(null);
          setIsHostRemoteClaimed(true);
          if (pendingHostClaimRef.current && msg.code) {
            pendingHostClaimRef.current = { ...pendingHostClaimRef.current, code: String(msg.code) };
          }
          showToast(
            msg.aiProvider
              ? `TV Remote paired · ${String(msg.aiProvider).toUpperCase()} AI active`
              : `TV Remote paired to ${String(msg.code || '')}`,
            3200
          );
          return;
        }

        if (msg.type === 'host_released') {
          pendingHostClaimRef.current = null;
          setIsHostRemoteClaimed(false);
          return;
        }

        if (msg.type === 'tambola_marked' && Array.isArray(msg.marked)) {
          const marked = (msg.marked as unknown[]).map(Number).filter((n) => Number.isFinite(n));
          const targetId = typeof msg.playerId === 'string' ? msg.playerId : playerIdRef.current;
          if (targetId) {
            setRoomState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                players: prev.players.map((p) =>
                  p.id === targetId ? { ...p, tambolaMarked: marked } : p
                )
              };
            });
          }
          return;
        }

        if (msg.type === 'room_state') {
          setRoomState(msg.state as RoomState);
          if (msg.event) {
            const eventObj = msg.event as SocketEvent;
            if (eventObj.kind === 'host_released') {
              pendingHostClaimRef.current = null;
              setIsHostRemoteClaimed(false);
            }
            setLastEvent({ ...eventObj, _ts: Date.now() });
          }
          return;
        }

        if (msg.type === 'early_buzz_penalty') {
          const ms = Number(msg.lockoutMs) || 1500;
          setEarlyLockoutUntil(Date.now() + ms);
          showToast('Too early! 1.5s lockout penalty.', ms);
          return;
        }

        if (msg.type === 'error') {
          const text = String(msg.message || 'Action could not be completed');
          if (msg.code === 'ROOM_LOCKED' || msg.code === 'ROOM_FULL' || msg.code === 'ROOM_NOT_FOUND') {
            pendingPlayerJoinRef.current = null;
          }
          if (msg.code === 'ROOM_NOT_FOUND') {
            pendingHostClaimRef.current = null;
            setIsHostRemoteClaimed(false);
          }
          setLastError(text);
          showToast(text, 4500);
          return;
        }

        if (msg.type === 'claim_result') {
          const text = String(msg.message || 'Claim checked');
          showToast(text, 3200);
          return;
        }

        if (msg.type === 'guess_feedback' && !msg.correct) {
          showToast(`"${String(msg.guess || '')}" wasn't it — try again!`, 2000);
          return;
        }

        if (msg.type === 'word_feedback') {
          showToast(
            msg.valid
              ? `✅ +${String(msg.word || '').length * 15} pts for ${String(msg.word || '')}!`
              : msg.duplicate
                ? `Already submitted ${String(msg.word || '')}!`
                : `Use only the rack letters (3+ letters)!`,
            1800
          );
          return;
        }

        if (msg.type === 'treasure_feedback' && !msg.valid) {
          showToast('Wrong unlock code — check the hiding spot slip!', 2200);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        clearBurstTimers();
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!closed) {
          const delayMs = Math.min(8000, 1000 * Math.pow(2, reconnectAttempt));
          reconnectAttempt = Math.min(reconnectAttempt + 1, 3);
          reconnectTimer = setTimeout(connect, delayMs);
        }
      };
    };

    const handleWake = () => {
      if (closed) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState === WebSocket.CLOSED || ws.readyState === WebSocket.CLOSING) {
        reconnectAttempt = 0;
        connect();
      } else if (ws.readyState === WebSocket.OPEN) {
        samplesRef.current = [];
        sendClockBurst(ws, 3);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleWake();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleWake);

    connect();
    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleWake);
      clearBurstTimers();
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      wsRef.current?.close();
    };
  }, [showToast]);

  return {
    connected,
    roomState,
    lastEvent,
    playerId,
    isHostRemoteClaimed,
    clockOffsetMs,
    rttMs,
    earlyLockoutUntil,
    feedbackToast,
    lastError,
    send,
    getCorrectedNow
  };
}
