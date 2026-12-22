import { NextResponse } from 'next/server';
import { z } from 'zod';
import { findUserByEmail } from '@/src/db/repository.ts';
import { verifyPassword } from '@/src/lib/password.ts';
import { buildHostSessionCookieHeader, verifyCsrfRequest } from '@/src/lib/session.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';

const LoginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const rl = checkRateLimit(`host-login:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400 });
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    if (!user) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }
    if (!user.passwordHash) {
      return NextResponse.json(
        {
          error:
            'No password is set for this email yet. Switch to "Create / Set Password" to configure it.',
          code: 'PASSWORD_NOT_SET',
        },
        { status: 401 }
      );
    }

    const ok = verifyPassword(parsed.data.password, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const publicUser = {
      id: user.id,
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };

    const res = NextResponse.json({ user: publicUser });
    res.headers.set(
      'Set-Cookie',
      buildHostSessionCookieHeader({ userId: user.id, uid: user.uid, email: user.email }, req)
    );
    return res;
  } catch (error) {
    console.error('POST /api/auth/host/login error:', error);
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 });
  }
}
