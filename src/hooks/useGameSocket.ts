import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomState } from '../types';

export interface SocketEvent {
  kind: string;
  [key: string]: unknown;
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [lastEvent, setLastEvent] = useState<SocketEvent | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [rttMs, setRttMs] = useState(25);
  const [earlyLockoutUntil, setEarlyLockoutUntil] = useState(0);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const offsetRef = useRef(0);
  const rttRef = useRef(25);
  const samplesRef = useRef<{ offset: number; rtt: number }[]>([]);
  const pendingJoinRef = useRef<Record<string, unknown> | null>(null);

  const send = useCallback((payload: Record<string, unknown>) => {
    if (payload.type === 'host_attach' || payload.type === 'player_join') {
      setLastError(null);
      pendingJoinRef.current = payload;
    }
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const getCorrectedNow = useCallback(() => {
    return Math.round(Date.now() + offsetRef.current);
  }, []);

  useEffect(() => {
    let closed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const connect = () => {
      if (closed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        for (let i = 0; i < 5; i++) {
          setTimeout(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'clock_ping', t0: Date.now() }));
            }
          }, i * 140);
        }
        if (pendingJoinRef.current) {
          ws.send(JSON.stringify(pendingJoinRef.current));
        }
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
          if (typeof msg.playerId === 'string') {
            setPlayerId(msg.playerId);
          }
          return;
        }

        if (msg.type === 'host_claimed') {
          setLastError(null);
          setFeedbackToast(
            msg.aiProvider
              ? `TV Remote paired · ${String(msg.aiProvider).toUpperCase()} AI active`
              : `TV Remote paired to ${String(msg.code || '')}`
          );
          setTimeout(() => setFeedbackToast(null), 3200);
          return;
        }

        if (msg.type === 'room_state') {
          setRoomState(msg.state as RoomState);
          if (msg.event) {
            setLastEvent({ ...(msg.event as SocketEvent), _ts: Date.now() });
          }
          return;
        }

        if (msg.type === 'early_buzz_penalty') {
          const ms = Number(msg.lockoutMs) || 1500;
          setEarlyLockoutUntil(Date.now() + ms);
          setFeedbackToast('Too early! 1.5s lockout penalty.');
          setTimeout(() => setFeedbackToast(null), ms);
          return;
        }

        if (msg.type === 'error') {
          const text = String(msg.message || 'Action could not be completed');
          if (msg.code === 'ROOM_LOCKED') {
            pendingJoinRef.current = null;
          }
          setLastError(text);
          setFeedbackToast(text);
          setTimeout(() => setFeedbackToast(null), 4500);
          return;
        }

        if (msg.type === 'claim_result') {
          const text = String(msg.message || 'Claim checked');
          setFeedbackToast(text);
          setTimeout(() => setFeedbackToast(null), 3200);
          return;
        }

        if (msg.type === 'guess_feedback' && !msg.correct) {
          setFeedbackToast(`"${String(msg.guess || '')}" wasn't it — try again!`);
          setTimeout(() => setFeedbackToast(null), 2000);
          return;
        }

        if (msg.type === 'word_feedback') {
          setFeedbackToast(
            msg.valid
              ? `✅ +${String(msg.word || '').length * 15} pts for ${String(msg.word || '')}!`
              : msg.duplicate
                ? `Already submitted ${String(msg.word || '')}!`
                : `Use only the rack letters (3+ letters)!`
          );
          setTimeout(() => setFeedbackToast(null), 1800);
          return;
        }

        if (msg.type === 'treasure_feedback' && !msg.valid) {
          setFeedbackToast('Wrong unlock code — check the hiding spot slip!');
          setTimeout(() => setFeedbackToast(null), 2200);
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (pingTimer) clearInterval(pingTimer);
        if (!closed) {
          reconnectTimer = setTimeout(connect, 1400);
        }
      };
    };

    connect();
    return () => {
      closed = true;
      if (pingTimer) clearInterval(pingTimer);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  return {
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
  };
}
