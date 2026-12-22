import { buildRoomSnapshot, getRoom, markPlayerConnection } from '@/src/lib/room-engine.ts';
import { getPlayerSessionFromCookies } from '@/src/lib/session.ts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const room = getRoom(code);

  if (!room) {
    return new Response(JSON.stringify({ error: 'Room not found.' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const url = new URL(req.url);
  const roleParam = url.searchParams.get('role');
  const session = await getPlayerSessionFromCookies();
  const viewerPlayerId = session?.playerId ?? null;
  const isHost =
    roleParam === 'host' && viewerPlayerId !== null && viewerPlayerId === room.hostSessionId;

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const sendEvent = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };

      // Send full state immediately on connect / reconnect
      sendEvent('state', buildRoomSnapshot(room, viewerPlayerId, isHost));

      if (viewerPlayerId && !isHost) {
        markPlayerConnection(room, viewerPlayerId, true);
      }

      const listener = (eventName: string, payload: unknown) => {
        if (eventName === 'state') {
          sendEvent('state', buildRoomSnapshot(room, viewerPlayerId, isHost));
        } else {
          sendEvent(eventName, payload);
        }
      };

      room.listeners.add(listener);

      // Periodic SSE heartbeat with server clock timestamp for drift correction
      const heartbeat = setInterval(() => {
        sendEvent('heartbeat', { serverNowMs: Date.now(), phase: room.phase });
      }, 15_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        room.listeners.delete(listener);
        if (viewerPlayerId && !isHost) {
          markPlayerConnection(room, viewerPlayerId, false);
        }
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      req.signal.addEventListener('abort', cleanup);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
