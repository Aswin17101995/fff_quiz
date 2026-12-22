import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getRoom, submitAnswer } from '@/src/lib/room-engine.ts';
import { getPlayerSessionFromCookies, verifyCsrfRequest } from '@/src/lib/session.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';

const AnswerSchema = z.object({
  optionIndex: z.number().int().min(0).max(3),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const rl = checkRateLimit(`answer:${getClientIp(req)}`, 40, 10_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Slow down.' }, { status: 429 });
  }

  const { code } = await context.params;
  const room = getRoom(code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const session = await getPlayerSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: 'Join the room first.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const parsed = AnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid option index.' }, { status: 400 });
  }

  const result = submitAnswer({
    room,
    playerId: session.playerId,
    optionIndex: parsed.data.optionIndex,
  });

  if (!result.ok) {
    const status = result.error === 'ALREADY_ANSWERED' ? 409 : result.error === 'LATE_ANSWER' ? 422 : 400;
    return NextResponse.json({ error: result.error, code: result.error }, { status });
  }

  return NextResponse.json({
    ok: true,
    optionIndex: parsed.data.optionIndex,
    receivedAtMs: Date.now(),
  });
}
