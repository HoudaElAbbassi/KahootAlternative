import type { Server } from "socket.io";
import { GameManager } from "../game/GameManager.js";
import { registerHostHandlers } from "./hostHandlers.js";
import { registerPlayerHandlers } from "./playerHandlers.js";

export function initializeSocket(io: Server): GameManager {
  const gameManager = new GameManager(io);

  io.on("connection", (socket) => {
    const role = socket.handshake.auth?.role;
    console.log(`Socket connected: ${socket.id} (role: ${role})`);

    if (role === "host") {
      registerHostHandlers(socket, io, gameManager);
    } else {
      registerPlayerHandlers(socket, io, gameManager);
    }
  });

  return gameManager;
}
