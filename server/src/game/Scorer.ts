import { MAX_SCORE_PER_QUESTION, STREAK_BONUS_PER_CORRECT, MAX_STREAK_BONUS } from "@kahoot-alt/shared";

export function calculateScore(responseTimeMs: number, timeLimitMs: number, isCorrect: boolean): number {
  if (!isCorrect) return 0;
  const timeFraction = responseTimeMs / timeLimitMs;
  const rawScore = Math.round((1 - timeFraction) * MAX_SCORE_PER_QUESTION);
  return Math.max(0, Math.min(MAX_SCORE_PER_QUESTION, rawScore));
}

export function applyStreakBonus(baseScore: number, streak: number): number {
  if (streak <= 1 || baseScore === 0) return baseScore;
  const bonus = Math.min(streak * STREAK_BONUS_PER_CORRECT, MAX_STREAK_BONUS);
  return baseScore + bonus;
}
