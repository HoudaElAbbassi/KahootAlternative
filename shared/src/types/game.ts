export interface Quiz {
  id: string;
  title: string;
  questions: Question[];
  createdAt: string;
}

export interface Question {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  timeLimit: number; // seconds
}

export interface Player {
  id: string;
  nickname: string;
  score: number;
  streak: number;
  connected: boolean;
  joinedAt: number;
}

export interface PlayerAnswer {
  playerId: string;
  questionIndex: number;
  answerIndex: number;
  responseTimeMs: number;
  timestamp: number;
}

export enum GameState {
  LOBBY = "LOBBY",
  STARTING = "STARTING",
  QUESTION_ACTIVE = "QUESTION_ACTIVE",
  QUESTION_CLOSED = "QUESTION_CLOSED",
  LEADERBOARD = "LEADERBOARD",
  FINISHED = "FINISHED",
}
