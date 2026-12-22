import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildRoomSnapshot,
  getRoom,
  joinOrRejoinRoom,
} from '@/src/lib/room-engine.ts';
import { verifySessionUser } from '@/src/lib/auth-server.ts';
import {
  buildSessionCookieHeader,
  getPlayerSessionFromCookies,
  newPlayerId,
  verifyCsrfRequest,
} from '@/src/lib/session.ts';
import { checkNickname } from '@/src/lib/profanity.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';
import { DEFAULT_AVATAR } from '@/src/lib/avatars.ts';

const AvatarSchema = z.object({
  presetId: z.string().optional(),
  face: z.enum(['smile', 'cool', 'excited', 'calm', 'wink', 'smart', 'star', 'cheer']),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  accessory: z.enum(['none', 'crown', 'headphones', 'glasses', 'hat', 'visor', 'tilak', 'bow']),
});

const JoinSchema = z.object({
  nickname: z.string().min(1).max(40),
  language: z.enum(['en', 'ta', 'hi']).default('en'),
  avatarConfig: AvatarSchema.optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const rl = checkRateLimit(`join:${getClientIp(req)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many join attempts.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  const { code } = await context.params;
  const room = getRoom(code);
  if (!room || room.phase === 'ended') {
    return NextResponse.json({ error: 'Room not found or already closed.', code: 'ROOM_NOT_FOUND' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = JoinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid join details.' }, { status: 400 });
  }

  const nickCheck = checkNickname(parsed.data.nickname);
  if (!nickCheck.valid) {
    return NextResponse.json(
      { error: 'Invalid nickname.', code: `NICKNAME_${(nickCheck.reason ?? 'invalid').toUpperCase()}` },
      { status: 400 }
    );
  }

  const existingSession = await getPlayerSessionFromCookies();
  const playerId = existingSession?.playerId ?? newPlayerId();

  let dbUserId: number | null = null;
  const sessionUser = await verifySessionUser();
  if (sessionUser) {
    dbUserId = sessionUser.id;
  }

  try {
    const { player, rejoined } = joinOrRejoinRoom({
      room,
      playerId,
      userId: dbUserId,
      nickname: nickCheck.sanitized,
      language: parsed.data.language,
      avatarConfig: parsed.data.avatarConfig ?? DEFAULT_AVATAR,
    });

    const isHost = playerId === room.hostSessionId;
    const response = NextResponse.json({
      rejoined,
      playerId: player.playerId,
      snapshot: buildRoomSnapshot(room, player.playerId, isHost),
    });
    response.headers.set(
      'Set-Cookie',
      buildSessionCookieHeader({ playerId, roomCode: room.code, iat: Date.now() }, req)
    );
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === 'ROOM_FULL') {
      return NextResponse.json({ error: 'Room is full.', code: 'ROOM_FULL' }, { status: 409 });
    }
    if (error instanceof Error && error.message === 'NICKNAME_EXISTS') {
      return NextResponse.json(
        { error: 'User already existing', code: 'NICKNAME_EXISTS' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Unable to join room.' }, { status: 500 });
  }
}
