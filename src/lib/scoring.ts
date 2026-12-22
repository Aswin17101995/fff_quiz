export const BASE_SCORE = 500;
export const MAX_SPEED_BONUS = 500;

export interface ScoreResult {
  points: number;
  basePoints: number;
  speedBonus: number;
  elapsedMs: number;
  timeLimitMs: number;
  isCorrect: boolean;
}

/**
 * Authoritative Fastest Finger scoring formula:
 * - Correct answer: 500 base + up to 500 speed bonus scaled linearly by remaining time.
 * - Wrong or missing answer: 0 points.
 * - Timing is computed strictly from server receipt timestamp minus server question start timestamp.
 */
export function calculateScore(
  isCorrect: boolean,
  elapsedMs: number,
  timeLimitSec: number
): ScoreResult {
  const timeLimitMs = Math.max(1000, Math.round(timeLimitSec * 1000));
  const clampedElapsed = Math.max(0, Math.min(elapsedMs, timeLimitMs));

  if (!isCorrect) {
    return {
      points: 0,
      basePoints: 0,
      speedBonus: 0,
      elapsedMs: Math.round(clampedElapsed),
      timeLimitMs,
      isCorrect: false,
    };
  }

  const remainingRatio = Math.max(0, Math.min(1, 1 - clampedElapsed / timeLimitMs));
  const speedBonus = Math.round(MAX_SPEED_BONUS * remainingRatio);
  return {
    points: BASE_SCORE + speedBonus,
    basePoints: BASE_SCORE,
    speedBonus,
    elapsedMs: Math.round(clampedElapsed),
    timeLimitMs,
    isCorrect: true,
  };
}

/**
 * Current-question standings comparator:
 * 1. Submitted answers always rank above unanswered players.
 * 2. Among submitted answers, correct answers always rank above incorrect answers.
 * 3. Within correct (and separately within incorrect), fastest response time wins.
 * 4. Deterministic tie-breaker: nickname ASC, then playerId ASC.
 */
export function sortQuestionStandings<
  T extends {
    status: 'answered' | 'unanswered';
    isCorrect: boolean;
    responseTimeMs: number | null;
    nickname: string;
    playerId?: string;
  }
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const aAnswered = a.status === 'answered' ? 1 : 0;
    const bAnswered = b.status === 'answered' ? 1 : 0;
    if (bAnswered !== aAnswered) return bAnswered - aAnswered;

    if (aAnswered === 1) {
      const aCorrect = a.isCorrect ? 1 : 0;
      const bCorrect = b.isCorrect ? 1 : 0;
      if (bCorrect !== aCorrect) return bCorrect - aCorrect;

      const aTime = a.responseTimeMs ?? Number.POSITIVE_INFINITY;
      const bTime = b.responseTimeMs ?? Number.POSITIVE_INFINITY;
      if (aTime !== bTime) return aTime - bTime;
    }

    const nickCmp = a.nickname.localeCompare(b.nickname);
    if (nickCmp !== 0) return nickCmp;
    return (a.playerId ?? '').localeCompare(b.playerId ?? '');
  });
}

/**
 * Overall game standings comparator:
 * 1. Total points DESC.
 * 2. Total correct answers DESC.
 * 3. Players who have submitted at least one answer rank ahead of 0-answer ties.
 * 4. Cumulative actual response time ASC (lower is better).
 * 5. Deterministic tie-breaker: nickname ASC, then playerId ASC.
 */
export function sortStandings<
  T extends {
    score: number;
    totalResponseMs: number;
    correctCount: number;
    nickname: string;
    answeredCount?: number;
    playerId?: string;
  }
>(players: T[]): T[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;

    const aHasAnswers = (a.answeredCount ?? (a.totalResponseMs > 0 ? 1 : 0)) > 0 ? 1 : 0;
    const bHasAnswers = (b.answeredCount ?? (b.totalResponseMs > 0 ? 1 : 0)) > 0 ? 1 : 0;
    if (bHasAnswers !== aHasAnswers) return bHasAnswers - aHasAnswers;

    if (a.totalResponseMs !== b.totalResponseMs) return a.totalResponseMs - b.totalResponseMs;

    const nickCmp = a.nickname.localeCompare(b.nickname);
    if (nickCmp !== 0) return nickCmp;
    return (a.playerId ?? '').localeCompare(b.playerId ?? '');
  });
}

export function formatResponseTime(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return '—';
  return `${(ms / 1000).toFixed(2)} sec`;
}
