export interface LeaderboardEntry {
  playerId: string;
  nickname: string;
  score: number;
  rank: number;
  previousRank: number | null;
  scoreDelta: number;
}

export interface PodiumEntry {
  playerId: string;
  nickname: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
}

export interface AnswerResult {
  correct: boolean;
  correctAnswer: number;
  pointsEarned: number;
  streak: number;
  totalScore: number;
  rank: number;
}

export interface AnswerStats {
  counts: [number, number, number, number];
  totalAnswers: number;
  totalPlayers: number;
}
