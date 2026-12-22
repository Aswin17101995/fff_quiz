import { NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyHostRequest } from '@/src/lib/auth-server.ts';
import { createLiveRoom, getActiveRoomsSummary } from '@/src/lib/room-engine.ts';
import {
  buildSessionCookieHeader,
  getPlayerSessionFromCookies,
  newPlayerId,
  verifyCsrfRequest,
} from '@/src/lib/session.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';

const CreateRoomSchema = z.object({
  quizId: z.number().int().positive(),
  isRanked: z.boolean().default(false),
});

export async function GET() {
  return NextResponse.json({ rooms: getActiveRoomsSummary() });
}

export async function POST(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const rl = checkRateLimit(`room-create:${getClientIp(req)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many room requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const hostUser = await verifyHostRequest();
  if (!hostUser) {
    return NextResponse.json(
      { error: 'Sign in with your email and password to host a live room.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = CreateRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid room configuration.' }, { status: 400 });
  }

  try {
    const existingSession = await getPlayerSessionFromCookies();
    const hostSessionId = existingSession?.playerId ?? newPlayerId();

    const room = await createLiveRoom({
      quizId: parsed.data.quizId,
      hostUserId: hostUser.id,
      hostSessionId,
      isRanked: parsed.data.isRanked,
    });

    const response = NextResponse.json({
      code: room.code,
      quizId: room.quizId,
      isRanked: room.isRanked,
      missingTranslations: room.missingTranslations,
    });
    response.headers.set('Set-Cookie', buildSessionCookieHeader({ playerId: hostSessionId, roomCode: room.code, iat: Date.now() }, req));
    return response;
  } catch (error) {
    console.error('Failed to create live room:', error);
    const message = error instanceof Error ? error.message : 'Unable to create room.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
