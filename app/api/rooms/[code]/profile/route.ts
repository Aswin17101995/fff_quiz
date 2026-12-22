import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getRoom, updatePlayerProfileInRoom } from '@/src/lib/room-engine.ts';
import { getPlayerSessionFromCookies, verifyCsrfRequest } from '@/src/lib/session.ts';

const ProfileSchema = z.object({
  language: z.enum(['en', 'ta', 'hi']).optional(),
  avatarConfig: z
    .object({
      presetId: z.string().optional(),
      face: z.enum(['smile', 'cool', 'excited', 'calm', 'wink', 'smart', 'star', 'cheer']),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
      accessory: z.enum(['none', 'crown', 'headphones', 'glasses', 'hat', 'visor', 'tilak', 'bow']),
    })
    .optional(),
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
  if (!session) {
    return NextResponse.json({ error: 'Session required.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = ProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile update.' }, { status: 400 });
  }

  const updated = updatePlayerProfileInRoom({
    room,
    playerId: session.playerId,
    language: parsed.data.language,
    avatarConfig: parsed.data.avatarConfig,
  });

  if (!updated) {
    return NextResponse.json({ error: 'Player not found in room.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, language: updated.language });
}
