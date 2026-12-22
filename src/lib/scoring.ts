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
 * Authoritative Fastest Finger First scoring formula:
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
 * Computes tie-broken standings: higher score first, then faster cumulative response time,
 * then more correct answers, then alphabetical nickname.
 */
export function sortStandings<
  T extends { score: number; totalResponseMs: number; correctCount: number; nickname: string }
>(players: T[]): T[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.totalResponseMs !== b.totalResponseMs) return a.totalResponseMs - b.totalResponseMs;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    return a.nickname.localeCompare(b.nickname);
  });
}

export function formatResponseTime(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '0.00s';
  return `${(ms / 1000).toFixed(2)}s`;
}
