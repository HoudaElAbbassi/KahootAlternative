import type { LeaderboardEntry, PodiumEntry, AnswerResult, AnswerStats } from "./scoring.js";
import type { Question } from "./game.js";

export interface ServerToClientEvents {
  // Lobby
  "lobby:player-joined": (data: { playerId: string; nickname: string; playerCount: number }) => void;
  "lobby:player-left": (data: { playerId: string; nickname: string; playerCount: number }) => void;
  "lobby:kicked": () => void;

  // Game flow
  "game:starting": (data: { countdown: number }) => void;
  "game:question": (data: {
    questionIndex: number;
    totalQuestions: number;
    question: string;
    options: string[];
    timeLimit: number;
  }) => void;
  "game:timer-tick": (data: { remaining: number }) => void;
  "game:question-closed": () => void;

  // Results
  "game:answer-result": (data: AnswerResult) => void;
  "game:answer-stats": (data: AnswerStats) => void;

  // Leaderboard
  "game:leaderboard": (data: { entries: LeaderboardEntry[]; questionIndex: number }) => void;
  "game:podium": (data: { first: PodiumEntry; second: PodiumEntry | null; third: PodiumEntry | null }) => void;

  // State
  "game:ended": () => void;
  "game:error": (data: { message: string }) => void;
  "game:host-disconnected": () => void;
  "game:host-reconnected": () => void;
}

export interface ClientToServerEvents {
  // Host
  "host:create-game": (data: { quiz: { title: string; questions: Omit<Question, "id">[] } }, callback: (response: { pin: string } | { error: string }) => void) => void;
  "host:start-game": () => void;
  "host:next-question": () => void;
  "host:show-leaderboard": () => void;
  "host:end-game": () => void;
  "host:kick-player": (data: { playerId: string }) => void;

  // Player
  "player:join": (data: { pin: string; nickname: string }, callback: (response: { success: boolean; error?: string }) => void) => void;
  "player:answer": (data: { questionIndex: number; answerIndex: number }) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  role: "host" | "player";
  gamePin?: string;
  playerId?: string;
  nickname?: string;
}
