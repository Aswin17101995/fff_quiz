import { NextResponse } from 'next/server';
import { verifySessionUser } from '@/src/lib/auth-server.ts';
import { getLeaderboard } from '@/src/db/repository.ts';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawWindow = url.searchParams.get('window');
  const windowKey: 'all' | 'weekly' | 'daily' =
    rawWindow === 'daily' || rawWindow === 'weekly' ? rawWindow : 'all';

  const sessionUser = await verifySessionUser();
  const currentUserId = sessionUser?.id;

  try {
    const data = await getLeaderboard(windowKey, currentUserId);
    return NextResponse.json({
      window: windowKey,
      ...data,
      updatedAtMs: Date.now(),
    });
  } catch (error) {
    console.error('GET /api/leaderboard error:', error);
    return NextResponse.json({ error: 'Unable to load leaderboard.' }, { status: 500 });
  }
}
