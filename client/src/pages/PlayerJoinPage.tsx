import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { socket } from "../socket/socket";
import { useGameStore } from "../stores/gameStore";
import { usePlayerStore } from "../stores/playerStore";

export default function PlayerJoinPage() {
  const navigate = useNavigate();
  const setPin = useGameStore((s) => s.setPin);
  const setNickname = usePlayerStore((s) => s.setNickname);
  const [pinInput, setPinInput] = useState("");
  const [nicknameInput, setNicknameInput] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleJoin = () => {
    setError("");
    if (pinInput.length !== 6 || !/^\d+$/.test(pinInput)) {
      setError("PIN muss 6 Ziffern haben.");
      return;
    }
    if (!nicknameInput.trim() || nicknameInput.trim().length > 15) {
      setError("Nickname: 1-15 Zeichen.");
      return;
    }

    setLoading(true);

    socket.auth = { role: "player" };
    socket.connect();

    socket.emit(
      "player:join",
      { pin: pinInput, nickname: nicknameInput.trim() },
      (response) => {
        setLoading(false);
        if (!response.success) {
          setError(response.error || "Fehler beim Beitreten.");
          socket.disconnect();
          return;
        }
        setPin(pinInput);
        setNickname(nicknameInput.trim());
        navigate("/play/lobby");
      }
    );
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-4xl md:text-5xl font-black mb-8"
      >
        Spiel beitreten
      </motion.h1>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="w-full max-w-sm flex flex-col gap-4"
      >
        <div>
          <label className="block text-sm font-semibold mb-2 text-kahoot-muted">Game PIN</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
            placeholder="123456"
            className="w-full px-4 py-4 bg-white text-kahoot-purple-dark text-center text-3xl font-black tracking-[0.2em] rounded-lg focus:outline-none focus:ring-4 focus:ring-kahoot-purple-glow"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2 text-kahoot-muted">Nickname</label>
          <input
            type="text"
            maxLength={15}
            value={nicknameInput}
            onChange={(e) => setNicknameInput(e.target.value)}
            placeholder="Dein Name"
            className="w-full px-4 py-3 bg-white text-kahoot-purple-dark text-center text-xl font-bold rounded-lg focus:outline-none focus:ring-4 focus:ring-kahoot-purple-glow"
          />
        </div>

        {error && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-kahoot-red text-center font-semibold"
          >
            {error}
          </motion.p>
        )}

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleJoin}
          disabled={loading}
          className="w-full py-4 bg-kahoot-green text-white text-xl font-bold rounded-lg shadow-lg disabled:opacity-50 cursor-pointer mt-2"
        >
          {loading ? "Verbinde..." : "Beitreten!"}
        </motion.button>
      </motion.div>
    </div>
  );
}
