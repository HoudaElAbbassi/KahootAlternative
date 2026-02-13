import type { Server } from "socket.io";
import type { Quiz, Question } from "@kahoot-alt/shared";
import { GameSession } from "./GameSession.js";
import { generatePin } from "../utils/pinGenerator.js";

export class GameManager {
  private games: Map<string, GameSession> = new Map();
  private socketToGame: Map<string, string> = new Map(); // socketId -> pin
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  createGame(quizData: { title: string; questions: Omit<Question, "id">[] }, hostSocketId: string): GameSession {
    const existingPins = new Set(this.games.keys());
    const pin = generatePin(existingPins);

    const quiz: Quiz = {
      id: pin,
      title: quizData.title,
      createdAt: new Date().toISOString(),
      questions: quizData.questions.map((q, idx) => ({
        ...q,
        id: `${pin}-q${idx}`,
      })),
    };

    const session = new GameSession(pin, quiz, hostSocketId, this.io);
    this.games.set(pin, session);
    this.socketToGame.set(hostSocketId, pin);

    return session;
  }

  getGame(pin: string): GameSession | undefined {
    return this.games.get(pin);
  }

  getGameBySocketId(socketId: string): GameSession | undefined {
    const pin = this.socketToGame.get(socketId);
    if (!pin) return undefined;
    return this.games.get(pin);
  }

  registerSocket(socketId: string, pin: string): void {
    this.socketToGame.set(socketId, pin);
  }

  unregisterSocket(socketId: string): void {
    this.socketToGame.delete(socketId);
  }

  removeGame(pin: string): void {
    const game = this.games.get(pin);
    if (game) {
      game.cleanup();
      // Remove all socket mappings for this game
      for (const [socketId, gamePin] of this.socketToGame) {
        if (gamePin === pin) {
          this.socketToGame.delete(socketId);
        }
      }
      this.games.delete(pin);
    }
  }

  get activeGameCount(): number {
    return this.games.size;
  }

  get totalConnectedPlayers(): number {
    let total = 0;
    for (const game of this.games.values()) {
      total += game.connectedPlayerCount;
    }
    return total;
  }
}
