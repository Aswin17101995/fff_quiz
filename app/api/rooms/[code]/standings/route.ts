import { NextResponse } from 'next/server';
import { getRoomIdByCode, getRoomResponsesForStandings } from '@/src/db/repository.ts';
import { computeRoomStandings, getRoom, type OverallStandingRow, type QuestionStandingRow } from '@/src/lib/room-engine.ts';
import { sortQuestionStandings, sortStandings } from '@/src/lib/scoring.ts';
import { DEFAULT_AVATAR } from '@/src/lib/avatars.ts';
import type { LanguageCode } from '@/src/db/schema.ts';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const url = new URL(req.url);
  const qNumParam = url.searchParams.get('questionNumber');
  const requestedQNum = qNumParam ? Number.parseInt(qNumParam, 10) : NaN;

  const room = getRoom(code);

  if (room) {
    const targetIdx =
      Number.isInteger(requestedQNum) && requestedQNum > 0
        ? room.questions.findIndex((q) => q.questionNumber === requestedQNum)
        : room.currentQuestionIndex;

    const standings = computeRoomStandings(room, targetIdx >= 0 ? targetIdx : room.currentQuestionIndex);
    if (standings) {
      return NextResponse.json({ standings, source: 'live' }, { headers: { 'Cache-Control': 'no-store' } });
    }
  }

  // Fallback / historical read directly from persisted PostgreSQL room_responses
  const dbRoomId = room?.roomId ?? (await getRoomIdByCode(code));
  if (!dbRoomId) {
    return NextResponse.json({ error: 'Room not found.' }, { status: 404 });
  }

  const maxQuestionNumber =
    Number.isInteger(requestedQNum) && requestedQNum > 0 ? requestedQNum : 9999;
  const rows = await getRoomResponsesForStandings(dbRoomId, maxQuestionNumber);
  if (rows.length === 0) {
    return NextResponse.json({ standings: null, source: 'db' }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const targetQNum =
    Number.isInteger(requestedQNum) && requestedQNum > 0
      ? requestedQNum
      : Math.max(...rows.map((r) => r.questionNumber));

  const currentRows = rows.filter((r) => r.questionNumber === targetQNum);
  const sortedCurrent = sortQuestionStandings(
    currentRows.map((r) => ({
      playerId: r.playerId,
      nickname: r.playerNickname,
      status: r.status,
      isCorrect: r.isCorrect,
      responseTimeMs: r.responseTimeMs,
      points: r.points,
    }))
  );

  const submittedCount = currentRows.filter((r) => r.status === 'answered').length;
  const unansweredCount = currentRows.length - submittedCount;

  const currentQuestionTop10: QuestionStandingRow[] = sortedCurrent.slice(0, 10).map((r, idx) => ({
    rank: idx + 1,
    playerId: r.playerId,
    nickname: r.nickname,
    avatarConfig: room?.players.get(r.playerId)?.avatarConfig ?? DEFAULT_AVATAR,
    status: r.status,
    isCorrect: r.isCorrect,
    responseTimeMs: r.responseTimeMs,
    points: r.points,
  }));

  const aggMap = new Map<
    string,
    {
      playerId: string;
      nickname: string;
      correctCount: number;
      incorrectCount: number;
      unansweredCount: number;
      answeredCount: number;
      score: number;
      cumulativeResponseMs: number;
    }
  >();

  for (const r of rows) {
    if (r.questionNumber > targetQNum) continue;
    const prev = aggMap.get(r.playerId) ?? {
      playerId: r.playerId,
      nickname: r.playerNickname,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
      answeredCount: 0,
      score: 0,
      cumulativeResponseMs: 0,
    };
    prev.nickname = r.playerNickname;
    if (r.status === 'answered') {
      prev.answeredCount += 1;
      prev.cumulativeResponseMs += r.responseTimeMs ?? 0;
      if (r.isCorrect) {
        prev.correctCount += 1;
        prev.score += r.points;
      } else {
        prev.incorrectCount += 1;
      }
    } else {
      prev.unansweredCount += 1;
    }
    aggMap.set(r.playerId, prev);
  }

  const sortedOverall = sortStandings(
    Array.from(aggMap.values()).map((a) => ({
      ...a,
      totalResponseMs: a.cumulativeResponseMs,
    }))
  );

  const overallTop10: OverallStandingRow[] = sortedOverall.slice(0, 10).map((r, idx) => ({
    rank: idx + 1,
    previousRank: idx + 1,
    playerId: r.playerId,
    nickname: r.nickname,
    avatarConfig: room?.players.get(r.playerId)?.avatarConfig ?? DEFAULT_AVATAR,
    correctCount: r.correctCount,
    incorrectCount: r.incorrectCount,
    unansweredCount: r.unansweredCount,
    answeredCount: r.answeredCount,
    score: r.score,
    cumulativeResponseMs: r.cumulativeResponseMs,
    avgResponseMs:
      r.answeredCount > 0 ? Math.round(r.cumulativeResponseMs / r.answeredCount) : null,
  }));

  const qMeta = room?.questions.find((q) => q.questionNumber === targetQNum);
  const questionLanguage: LanguageCode = qMeta?.language ?? 'en';
  const questionTitle = qMeta?.prompt[questionLanguage] ?? `Question ${targetQNum}`;

  return NextResponse.json(
    {
      source: 'db',
      standings: {
        questionNumber: targetQNum,
        questionId: currentRows[0]?.questionId ?? qMeta?.id ?? 0,
        questionTitle,
        questionLanguage,
        submittedCount,
        unansweredCount,
        totalPlayers: currentRows.length,
        currentQuestionTop10,
        overallTop10,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

