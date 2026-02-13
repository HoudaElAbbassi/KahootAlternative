import type { Server } from "socket.io";
import type { Quiz, Question, GameState as GameStateType, PlayerAnswer, LeaderboardEntry, PodiumEntry, AnswerStats } from "@kahoot-alt/shared";
import { GameState, MAX_PLAYERS, GAME_START_COUNTDOWN } from "@kahoot-alt/shared";
import { Player } from "./Player.js";
import { calculateScore, applyStreakBonus } from "./Scorer.js";

export class GameSession {
  readonly pin: string;
  readonly quiz: Quiz;
  state: GameStateType = GameState.LOBBY;
  currentQuestionIndex: number = -1;
  players: Map<string, Player> = new Map(); // socketId -> Player
  answers: Map<string, { answerIndex: number; responseTimeMs: number }> = new Map(); // socketId -> answer
  questionStartedAt: number = 0;
  timer: ReturnType<typeof setInterval> | null = null;
  questionTimeout: ReturnType<typeof setTimeout> | null = null;
  hostSocketId: string;
  private io: Server;
  private previousRanks: Map<string, number> = new Map();

  constructor(pin: string, quiz: Quiz, hostSocketId: string, io: Server) {
    this.pin = pin;
    this.quiz = quiz;
    this.hostSocketId = hostSocketId;
    this.io = io;
  }

  get roomName(): string {
    return `game:${this.pin}`;
  }

  get currentQuestion(): Question | undefined {
    return this.quiz.questions[this.currentQuestionIndex];
  }

  get playerCount(): number {
    return this.players.size;
  }

  get connectedPlayerCount(): number {
    let count = 0;
    for (const p of this.players.values()) {
      if (p.connected) count++;
    }
    return count;
  }

  addPlayer(socketId: string, nickname: string): { success: boolean; error?: string } {
    if (this.state !== GameState.LOBBY) {
      return { success: false, error: "Das Spiel hat bereits begonnen." };
    }
    if (this.playerCount >= MAX_PLAYERS) {
      return { success: false, error: `Maximale Spieleranzahl (${MAX_PLAYERS}) erreicht.` };
    }
    const nickLower = nickname.toLowerCase().trim();
    for (const p of this.players.values()) {
      if (p.nickname.toLowerCase() === nickLower) {
        return { success: false, error: "Dieser Nickname ist bereits vergeben." };
      }
    }

    const player = new Player(socketId, nickname.trim());
    this.players.set(socketId, player);

    this.io.to(this.roomName).emit("lobby:player-joined", {
      playerId: socketId,
      nickname: player.nickname,
      playerCount: this.playerCount,
    });

    return { success: true };
  }

  removePlayer(socketId: string): void {
    const player = this.players.get(socketId);
    if (!player) return;

    player.disconnect();

    this.io.to(this.roomName).emit("lobby:player-left", {
      playerId: socketId,
      nickname: player.nickname,
      playerCount: this.connectedPlayerCount,
    });
  }

  startGame(): void {
    if (this.state !== GameState.LOBBY || this.playerCount === 0) return;

    this.state = GameState.STARTING;

    this.io.to(this.roomName).emit("game:starting", { countdown: GAME_START_COUNTDOWN });

    setTimeout(() => {
      this.nextQuestion();
    }, GAME_START_COUNTDOWN * 1000);
  }

  nextQuestion(): void {
    this.currentQuestionIndex++;
    const question = this.currentQuestion;
    if (!question) {
      this.endGame();
      return;
    }

    this.state = GameState.QUESTION_ACTIVE;
    this.answers.clear();
    this.questionStartedAt = Date.now();

    this.io.to(this.roomName).emit("game:question", {
      questionIndex: this.currentQuestionIndex,
      totalQuestions: this.quiz.questions.length,
      question: question.text,
      options: [...question.options],
      timeLimit: question.timeLimit,
    });

    // Start timer ticks
    let remaining = question.timeLimit;
    this.timer = setInterval(() => {
      remaining--;
      this.io.to(this.roomName).emit("game:timer-tick", { remaining });
      if (remaining <= 0) {
        this.closeQuestion();
      }
    }, 1000);

    // Safety timeout
    this.questionTimeout = setTimeout(() => {
      if (this.state === GameState.QUESTION_ACTIVE) {
        this.closeQuestion();
      }
    }, (question.timeLimit + 1) * 1000);
  }

  submitAnswer(socketId: string, answerIndex: number, questionIndex: number): void {
    if (this.state !== GameState.QUESTION_ACTIVE) return;
    if (questionIndex !== this.currentQuestionIndex) return;
    if (this.answers.has(socketId)) return; // Already answered

    const responseTimeMs = Date.now() - this.questionStartedAt;
    this.answers.set(socketId, { answerIndex, responseTimeMs });

    // Emit updated answer count to host
    const stats = this.getAnswerStats();
    this.io.to(this.hostSocketId).emit("game:answer-stats", stats);

    // Check if all connected players have answered
    if (this.answers.size >= this.connectedPlayerCount) {
      this.closeQuestion();
    }
  }

  private closeQuestion(): void {
    if (this.state !== GameState.QUESTION_ACTIVE) return;

    this.state = GameState.QUESTION_CLOSED;

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.questionTimeout) {
      clearTimeout(this.questionTimeout);
      this.questionTimeout = null;
    }

    const question = this.currentQuestion!;

    // Store current ranks before updating scores
    this.previousRanks = this.getCurrentRanks();

    // Calculate scores and send individual results
    for (const [socketId, player] of this.players) {
      const answer = this.answers.get(socketId);
      if (!answer) {
        // Player didn't answer
        player.resetStreak();
        this.io.to(socketId).emit("game:answer-result", {
          correct: false,
          correctAnswer: question.correctIndex,
          pointsEarned: 0,
          streak: 0,
          totalScore: player.score,
          rank: this.getRankForPlayer(socketId),
        });
        continue;
      }

      const isCorrect = answer.answerIndex === question.correctIndex;
      const timeLimitMs = question.timeLimit * 1000;

      if (isCorrect) {
        player.incrementStreak();
        player.correctAnswers++;
        const baseScore = calculateScore(answer.responseTimeMs, timeLimitMs, true);
        const finalScore = applyStreakBonus(baseScore, player.streak);
        player.addScore(finalScore);

        this.io.to(socketId).emit("game:answer-result", {
          correct: true,
          correctAnswer: question.correctIndex,
          pointsEarned: finalScore,
          streak: player.streak,
          totalScore: player.score,
          rank: this.getRankForPlayer(socketId),
        });
      } else {
        player.resetStreak();
        this.io.to(socketId).emit("game:answer-result", {
          correct: false,
          correctAnswer: question.correctIndex,
          pointsEarned: 0,
          streak: 0,
          totalScore: player.score,
          rank: this.getRankForPlayer(socketId),
        });
      }
    }

    // Send stats to host
    const stats = this.getAnswerStats();
    this.io.to(this.hostSocketId).emit("game:answer-stats", stats);
    this.io.to(this.hostSocketId).emit("game:answer-result", {
      correct: false,
      correctAnswer: question.correctIndex,
      pointsEarned: 0,
      streak: 0,
      totalScore: 0,
      rank: 0,
    });

    this.io.to(this.roomName).emit("game:question-closed");
  }

  showLeaderboard(): void {
    this.state = GameState.LEADERBOARD;
    const entries = this.getLeaderboard();
    this.io.to(this.roomName).emit("game:leaderboard", {
      entries,
      questionIndex: this.currentQuestionIndex,
    });
  }

  getLeaderboard(): LeaderboardEntry[] {
    const sorted = [...this.players.values()]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return sorted.map((player, idx) => {
      const rank = idx + 1;
      const previousRank = this.previousRanks.get(player.id) ?? null;
      return {
        playerId: player.id,
        nickname: player.nickname,
        score: player.score,
        rank,
        previousRank,
        scoreDelta: previousRank !== null ? previousRank - rank : 0,
      };
    });
  }

  endGame(): void {
    this.state = GameState.FINISHED;

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.questionTimeout) {
      clearTimeout(this.questionTimeout);
      this.questionTimeout = null;
    }

    const sorted = [...this.players.values()].sort((a, b) => b.score - a.score);

    const toPodiumEntry = (player: Player): PodiumEntry => ({
      playerId: player.id,
      nickname: player.nickname,
      score: player.score,
      correctAnswers: player.correctAnswers,
      totalQuestions: this.quiz.questions.length,
    });

    this.io.to(this.roomName).emit("game:podium", {
      first: sorted[0] ? toPodiumEntry(sorted[0]) : toPodiumEntry(new Player("", "—")),
      second: sorted[1] ? toPodiumEntry(sorted[1]) : null,
      third: sorted[2] ? toPodiumEntry(sorted[2]) : null,
    });

    setTimeout(() => {
      this.io.to(this.roomName).emit("game:ended");
    }, 1000);
  }

  private getCurrentRanks(): Map<string, number> {
    const ranks = new Map<string, number>();
    const sorted = [...this.players.values()].sort((a, b) => b.score - a.score);
    sorted.forEach((player, idx) => {
      ranks.set(player.id, idx + 1);
    });
    return ranks;
  }

  private getRankForPlayer(socketId: string): number {
    const sorted = [...this.players.values()].sort((a, b) => b.score - a.score);
    const index = sorted.findIndex((p) => p.id === socketId);
    return index + 1;
  }

  private getAnswerStats(): AnswerStats {
    const counts: [number, number, number, number] = [0, 0, 0, 0];
    for (const answer of this.answers.values()) {
      if (answer.answerIndex >= 0 && answer.answerIndex <= 3) {
        counts[answer.answerIndex]++;
      }
    }
    return {
      counts,
      totalAnswers: this.answers.size,
      totalPlayers: this.connectedPlayerCount,
    };
  }

  cleanup(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.questionTimeout) clearTimeout(this.questionTimeout);
  }
}
