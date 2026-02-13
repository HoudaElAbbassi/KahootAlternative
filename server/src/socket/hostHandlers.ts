import type { Socket, Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from "@kahoot-alt/shared";
import { createQuizSchema } from "@kahoot-alt/shared";
import { GameManager } from "../game/GameManager.js";

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export function registerHostHandlers(socket: AppSocket, io: Server, gameManager: GameManager): void {
  socket.on("host:create-game", (data, callback) => {
    try {
      const parsed = createQuizSchema.safeParse(data.quiz);
      if (!parsed.success) {
        callback({ error: "Ungültige Quiz-Daten: " + parsed.error.issues[0]?.message });
        return;
      }

      const session = gameManager.createGame(parsed.data, socket.id!);
      socket.join(session.roomName);
      socket.data.gamePin = session.pin;
      socket.data.role = "host";

      callback({ pin: session.pin });
      console.log(`Game created: PIN=${session.pin}, Host=${socket.id}`);
    } catch (err) {
      callback({ error: "Fehler beim Erstellen des Spiels." });
    }
  });

  socket.on("host:start-game", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;
    session.startGame();
    console.log(`Game started: PIN=${session.pin}`);
  });

  socket.on("host:next-question", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;
    session.nextQuestion();
  });

  socket.on("host:show-leaderboard", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;
    session.showLeaderboard();
  });

  socket.on("host:end-game", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;
    session.endGame();
  });

  socket.on("host:kick-player", (data) => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;

    const player = session.players.get(data.playerId);
    if (player) {
      io.to(data.playerId).emit("lobby:kicked");
      session.removePlayer(data.playerId);
    }
  });

  socket.on("disconnect", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session || session.hostSocketId !== socket.id) return;

    console.log(`Host disconnected: PIN=${session.pin}`);
    io.to(session.roomName).emit("game:host-disconnected");

    // Give host 30 seconds to reconnect
    setTimeout(() => {
      if (!session.hostSocketId || session.state === "FINISHED") return;
      // If host didn't reconnect, end the game
      const currentHost = session.hostSocketId;
      const hostSocket = io.sockets.sockets.get(currentHost);
      if (!hostSocket?.connected) {
        session.endGame();
        gameManager.removeGame(session.pin);
        console.log(`Game removed (host timeout): PIN=${session.pin}`);
      }
    }, 30_000);
  });
}
