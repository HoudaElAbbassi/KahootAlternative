import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { socket } from "../socket/socket";
import { usePlayerStore } from "../stores/playerStore";

export default function PlayerLobbyPage() {
  const navigate = useNavigate();
  const nickname = usePlayerStore((s) => s.nickname);

  useEffect(() => {
    if (!nickname) {
      navigate("/play");
      return;
    }

    const onStarting = () => {
      navigate("/play/game");
    };

    socket.on("game:starting", onStarting);

    return () => {
      socket.off("game:starting", onStarting);
    };
  }, [nickname, navigate]);

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="text-center"
      >
        <div className="w-24 h-24 bg-kahoot-green rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl font-black">
            {nickname?.charAt(0).toUpperCase()}
          </span>
        </div>

        <h2 className="text-3xl font-black mb-2">{nickname}</h2>
        <p className="text-kahoot-muted text-lg mb-8">Du bist drin!</p>

        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-kahoot-muted"
        >
          <p className="text-lg">Warte auf den Host...</p>
          <div className="flex justify-center gap-2 mt-4">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ y: [0, -10, 0] }}
                transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.2 }}
                className="w-3 h-3 bg-kahoot-purple-glow rounded-full"
              />
            ))}
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
