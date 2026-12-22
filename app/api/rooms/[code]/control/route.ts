import { NextResponse } from 'next/server';
import { z } from 'zod';
import { buildRoomSnapshot, getRoom, handleHostControl } from '@/src/lib/room-engine.ts';
import { getPlayerSessionFromCookies, verifyCsrfRequest } from '@/src/lib/session.ts';
import { verifyHostRequest } from '@/src/lib/auth-server.ts';

const ControlSchema = z.object({
  action: z.enum(['start', 'lock', 'reveal', 'standings', 'next', 'podium', 'end', 'kick']),
  targetPlayerId: z.string().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const { code } = await context.params;
  const room = getRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const session = await getPlayerSessionFromCookies();
  let authorized = session?.playerId === room.hostSessionId;

  if (!authorized) {
    const hostUser = await verifyHostRequest();
    if (hostUser && room.hostUserId !== null && hostUser.id === room.hostUserId) {
      authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: 'Host access required.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = ControlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid host action.' }, { status: 400 });
  }

  await handleHostControl(room, parsed.data.action, parsed.data.targetPlayerId);
  return NextResponse.json({
    ok: true,
    snapshot: buildRoomSnapshot(room, session?.playerId ?? room.hostSessionId, true),
  });
}
