import { NextResponse } from 'next/server';
import { verifySessionUser } from '@/src/lib/auth-server.ts';
import { countUsersWithPassword } from '@/src/db/repository.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [user, passwordUserCount] = await Promise.all([
      verifySessionUser(),
      countUsersWithPassword(),
    ]);
    return NextResponse.json(
      {
        user,
        needsInitialSetup: passwordUserCount === 0,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('GET /api/auth/host/session error:', error);
    return NextResponse.json({ user: null, needsInitialSetup: false }, { status: 500 });
  }
}
