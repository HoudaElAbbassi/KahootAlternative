import type { Socket, Server } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData } from "@kahoot-alt/shared";
import { joinGameSchema, answerSchema } from "@kahoot-alt/shared";
import { GameManager } from "../game/GameManager.js";

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export function registerPlayerHandlers(socket: AppSocket, io: Server, gameManager: GameManager): void {
  socket.on("player:join", (data, callback) => {
    const parsed = joinGameSchema.safeParse(data);
    if (!parsed.success) {
      callback({ success: false, error: "Ungültige Eingabe." });
      return;
    }

    const session = gameManager.getGame(parsed.data.pin);
    if (!session) {
      callback({ success: false, error: "Spiel nicht gefunden. Überprüfe den PIN." });
      return;
    }

    const result = session.addPlayer(socket.id!, parsed.data.nickname);
    if (!result.success) {
      callback({ success: false, error: result.error });
      return;
    }

    socket.join(session.roomName);
    socket.data.gamePin = session.pin;
    socket.data.playerId = socket.id;
    socket.data.nickname = parsed.data.nickname;
    socket.data.role = "player";
    gameManager.registerSocket(socket.id!, session.pin);

    callback({ success: true });
    console.log(`Player joined: ${parsed.data.nickname} -> PIN=${session.pin}`);
  });

  socket.on("player:answer", (data) => {
    const parsed = answerSchema.safeParse(data);
    if (!parsed.success) return;

    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session) return;

    session.submitAnswer(socket.id!, parsed.data.answerIndex, parsed.data.questionIndex);
  });

  socket.on("disconnect", () => {
    const session = gameManager.getGameBySocketId(socket.id!);
    if (!session) return;

    session.removePlayer(socket.id!);
    console.log(`Player disconnected: ${socket.data.nickname} from PIN=${session.pin}`);
  });
}
