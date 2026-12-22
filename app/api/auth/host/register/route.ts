import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  claimInitialHostPassword,
  countUsersWithPassword,
  createHostUser,
  findUserByEmail,
} from '@/src/db/repository.ts';
import { hashPassword } from '@/src/lib/password.ts';
import { buildHostSessionCookieHeader, verifyCsrfRequest } from '@/src/lib/session.ts';
import { checkRateLimit, getClientIp } from '@/src/lib/rate-limit.ts';

const RegisterSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(200),
  displayName: z.string().min(2, 'Enter a name (at least 2 characters).').max(60).optional(),
});

export async function POST(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const rl = checkRateLimit(`host-register:${getClientIp(req)}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a minute.' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Check your email, name, and password.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  try {
    const existing = await findUserByEmail(parsed.data.email);
    const passwordHash = hashPassword(parsed.data.password);

    if (existing) {
      if (existing.passwordHash) {
        return NextResponse.json(
          { error: 'An account with this email already exists. Please sign in.' },
          { status: 409 }
        );
      }

      // One-time setup claim for pre-existing passwordless rows in `users`
      const passwordUserCount = await countUsersWithPassword();
      if (passwordUserCount > 0) {
        return NextResponse.json(
          {
            error:
              'This email already exists without a password. Please register with a new email or set password_hash in the database.',
          },
          { status: 409 }
        );
      }

      const claimed = await claimInitialHostPassword({
        userId: existing.id,
        displayName: parsed.data.displayName,
        passwordHash,
      });
      if (!claimed) {
        return NextResponse.json(
          { error: 'Account was already configured. Please sign in.' },
          { status: 409 }
        );
      }

      const res = NextResponse.json({ user: claimed }, { status: 201 });
      res.headers.set(
        'Set-Cookie',
        buildHostSessionCookieHeader(
          { userId: claimed.id, uid: claimed.uid, email: claimed.email },
          req
        )
      );
      return res;
    }

    const created = await createHostUser({
      email: parsed.data.email,
      displayName: parsed.data.displayName || parsed.data.email.split('@')[0] || 'Host',
      passwordHash,
    });

    const res = NextResponse.json({ user: created }, { status: 201 });
    res.headers.set(
      'Set-Cookie',
      buildHostSessionCookieHeader(
        { userId: created.id, uid: created.uid, email: created.email },
        req
      )
    );
    return res;
  } catch (error) {
    console.error('POST /api/auth/host/register error:', error);
    return NextResponse.json({ error: 'Unable to create account right now.' }, { status: 500 });
  }
}
