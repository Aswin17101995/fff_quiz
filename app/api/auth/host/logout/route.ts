import { NextResponse } from 'next/server';
import { buildClearHostSessionCookieHeader, verifyCsrfRequest } from '@/src/lib/session.ts';

export async function POST(req: Request) {
  if (!verifyCsrfRequest(req)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }
  const res = NextResponse.json({ ok: true });
  res.headers.set('Set-Cookie', buildClearHostSessionCookieHeader(req));
  return res;
}
