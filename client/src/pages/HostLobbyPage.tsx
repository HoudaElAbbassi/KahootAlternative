import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { socket } from "../socket/socket";
import { useGameStore } from "../stores/gameStore";

export default function HostLobbyPage() {
  const navigate = useNavigate();
  const pin = useGameStore((s) => s.pin);
  const [players, setPlayers] = useState<{ playerId: string; nickname: string }[]>([]);
  const [playerCount, setPlayerCount] = useState(0);

  useEffect(() => {
    if (!pin) {
      navigate("/");
      return;
    }

    const onPlayerJoined = (data: { playerId: string; nickname: string; playerCount: number }) => {
      setPlayers((prev) => [...prev, { playerId: data.playerId, nickname: data.nickname }]);
      setPlayerCount(data.playerCount);
    };

    const onPlayerLeft = (data: { playerId: string; nickname: string; playerCount: number }) => {
      setPlayers((prev) => prev.filter((p) => p.playerId !== data.playerId));
      setPlayerCount(data.playerCount);
    };

    socket.on("lobby:player-joined", onPlayerJoined);
    socket.on("lobby:player-left", onPlayerLeft);

    return () => {
      socket.off("lobby:player-joined", onPlayerJoined);
      socket.off("lobby:player-left", onPlayerLeft);
    };
  }, [pin, navigate]);

  const handleStart = () => {
    socket.emit("host:start-game");
    navigate("/host/game");
  };

  const playerColors = [
    "bg-kahoot-red", "bg-kahoot-blue", "bg-kahoot-gold", "bg-kahoot-green",
    "bg-kahoot-purple-light", "bg-pink-500", "bg-orange-500", "bg-teal-500",
  ];

  return (
    <div className="flex flex-col items-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <p className="text-kahoot-muted text-lg mb-2">Game PIN:</p>
        <div className="bg-white text-kahoot-purple-dark py-4 px-8 rounded-xl inline-block">
          <span className="text-5xl md:text-7xl font-black tracking-[0.3em]">{pin}</span>
        </div>
        <p className="text-kahoot-muted mt-3">
          Spieler geben den PIN unter der URL ein
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="text-center mb-6"
      >
        <span className="text-2xl font-bold">{playerCount}</span>
        <span className="text-kahoot-muted ml-2">Spieler verbunden</span>
      </motion.div>

      <div className="flex-1 w-full max-w-4xl overflow-y-auto mb-6">
        <div className="flex flex-wrap gap-3 justify-center">
          <AnimatePresence>
            {players.map((player, idx) => (
              <motion.div
                key={player.playerId}
                initial={{ opacity: 0, scale: 0, rotate: -10 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={`${playerColors[idx % playerColors.length]} px-5 py-3 rounded-xl shadow-lg`}
              >
                <span className="font-bold text-white text-lg">{player.nickname}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <motion.button
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleStart}
        disabled={playerCount === 0}
        className="py-4 px-12 bg-kahoot-green text-white text-2xl font-bold rounded-lg shadow-lg disabled:opacity-40 cursor-pointer"
      >
        Spiel starten! ({playerCount} Spieler)
      </motion.button>
    </div>
  );
}
