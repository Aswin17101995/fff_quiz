'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RoomSnapshot } from '@/src/lib/room-engine';

export function useRoomStream(code: string, role: 'player' | 'host') {
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [kicked, setKicked] = useState(false);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [liveAnsweredCount, setLiveAnsweredCount] = useState<number | null>(null);
  const [streamVersion, setStreamVersion] = useState(0);
  const sourceRef = useRef<EventSource | null>(null);

  const reconnect = useCallback(() => {
    setStreamVersion((v) => v + 1);
  }, []);

  const applySnapshot = useCallback((next: RoomSnapshot) => {
    setServerOffsetMs(next.serverNowMs - Date.now());
    setSnapshot(next);
    setLiveAnsweredCount(next.answeredCount);
    setNotFound(false);
  }, []);

  useEffect(() => {
    if (!code) return;
    const upper = code.toUpperCase();
    const url = `/api/rooms/${encodeURIComponent(upper)}/events?role=${role}&v=${streamVersion}`;
    const es = new EventSource(url, { withCredentials: true });
    sourceRef.current = es;

    es.onopen = () => {
      setConnected(true);
      setNotFound(false);
    };

    es.addEventListener('state', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as RoomSnapshot;
        setServerOffsetMs(data.serverNowMs - Date.now());
        setSnapshot(data);
        setLiveAnsweredCount(data.answeredCount);
        setConnected(true);
      } catch {
        // ignore malformed frame
      }
    });

    es.addEventListener('heartbeat', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as { serverNowMs: number };
        setServerOffsetMs(data.serverNowMs - Date.now());
        setConnected(true);
      } catch {
        // ignore
      }
    });

    es.addEventListener('answer_progress', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as { answeredCount: number };
        setLiveAnsweredCount(data.answeredCount);
      } catch {
        // ignore
      }
    });

    es.addEventListener('kicked', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as { playerId: string };
        setSnapshot((prev) => {
          if (prev?.me && prev.me.playerId === data.playerId) {
            setKicked(true);
          }
          return prev;
        });
      } catch {
        // ignore
      }
    });

    es.onerror = () => {
      setConnected(false);
      // Verify whether room still exists (404 stops retries cleanly)
      fetch(`/api/rooms`)
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as { rooms?: Array<{ code: string }> };
          const exists = (data.rooms ?? []).some((r) => r.code === upper);
          if (!exists) {
            setNotFound(true);
            es.close();
          }
        })
        .catch(() => {});
    };

    return () => {
      es.close();
      sourceRef.current = null;
    };
  }, [code, role, streamVersion]);

  // Recover quickly when mobile browsers wake from background or regain Wi-Fi
  useEffect(() => {
    const onRecover = () => {
      if (document.visibilityState === 'visible') {
        reconnect();
      }
    };
    const onOnline = () => reconnect();
    document.addEventListener('visibilitychange', onRecover);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onRecover);
      window.removeEventListener('online', onOnline);
    };
  }, [reconnect]);

  return {
    snapshot,
    connected,
    notFound,
    kicked,
    serverOffsetMs,
    answeredCount: liveAnsweredCount ?? snapshot?.answeredCount ?? 0,
    reconnect,
    applySnapshot,
  };
}
