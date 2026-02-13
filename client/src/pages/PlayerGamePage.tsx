import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { socket } from "../socket/socket";
import { usePlayerStore } from "../stores/playerStore";
import type { AnswerResult } from "@kahoot-alt/shared";

type Phase = "countdown" | "answering" | "feedback" | "waiting" | "podium";

const optionColors = [
  "bg-kahoot-red hover:bg-red-600 active:bg-red-700",
  "bg-kahoot-blue hover:bg-blue-600 active:bg-blue-700",
  "bg-kahoot-gold hover:bg-yellow-600 active:bg-yellow-700",
  "bg-kahoot-green hover:bg-green-600 active:bg-green-700",
];
const optionShapes = ["▲", "◆", "●", "■"];

export default function PlayerGamePage() {
  const navigate = useNavigate();
  const nickname = usePlayerStore((s) => s.nickname);
  const [phase, setPhase] = useState<Phase>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [options, setOptions] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [podiumData, setPodiumData] = useState<any>(null);

  const handleAnswer = useCallback((answerIndex: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(answerIndex);
    socket.emit("player:answer", { questionIndex, answerIndex });
  }, [questionIndex, selectedAnswer]);

  useEffect(() => {
    if (!nickname) {
      navigate("/play");
      return;
    }

    const onStarting = (data: { countdown: number }) => {
      setPhase("countdown");
      setCountdown(data.countdown);
      let c = data.countdown;
      const interval = setInterval(() => {
        c--;
        setCountdown(c);
        if (c <= 0) clearInterval(interval);
      }, 1000);
    };

    const onQuestion = (data: { questionIndex: number; options: string[]; timeLimit: number }) => {
      setPhase("answering");
      setOptions(data.options);
      setQuestionIndex(data.questionIndex);
      setSelectedAnswer(null);
      setResult(null);
      setTimeLeft(data.timeLimit);
    };

    const onTimerTick = (data: { remaining: number }) => {
      setTimeLeft(data.remaining);
    };

    const onAnswerResult = (data: AnswerResult) => {
      setResult(data);
      setPhase("feedback");
    };

    const onLeaderboard = () => {
      setPhase("waiting");
    };

    const onPodium = (data: any) => {
      setPodiumData(data);
      setPhase("podium");
    };

    const onEnded = () => {
      // Stay on current view
    };

    socket.on("game:starting", onStarting);
    socket.on("game:question", onQuestion);
    socket.on("game:timer-tick", onTimerTick);
    socket.on("game:answer-result", onAnswerResult);
    socket.on("game:leaderboard", onLeaderboard);
    socket.on("game:podium", onPodium);
    socket.on("game:ended", onEnded);

    return () => {
      socket.off("game:starting", onStarting);
      socket.off("game:question", onQuestion);
      socket.off("game:timer-tick", onTimerTick);
      socket.off("game:answer-result", onAnswerResult);
      socket.off("game:leaderboard", onLeaderboard);
      socket.off("game:podium", onPodium);
      socket.off("game:ended", onEnded);
    };
  }, [nickname, navigate]);

  // COUNTDOWN
  if (phase === "countdown") {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light">
        <AnimatePresence mode="wait">
          <motion.div
            key={countdown}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 3, opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="text-8xl font-black"
          >
            {countdown > 0 ? countdown : "Los!"}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // ANSWERING
  if (phase === "answering") {
    return (
      <div className="flex flex-col h-full bg-kahoot-surface">
        {/* Timer bar */}
        <div className="w-full h-1 bg-white/10">
          <div
            className="h-full bg-white transition-all duration-1000 ease-linear"
            style={{ width: `${(timeLeft / 20) * 100}%` }}
          />
        </div>

        {/* Answer grid */}
        <div className="flex-1 grid grid-cols-2 grid-rows-2 gap-2 p-2">
          {options.map((opt, idx) => (
            <motion.button
              key={idx}
              whileTap={{ scale: 0.9 }}
              onClick={() => handleAnswer(idx)}
              disabled={selectedAnswer !== null}
              className={`${optionColors[idx]} rounded-xl flex flex-col items-center justify-center text-white font-bold shadow-lg cursor-pointer transition-all ${
                selectedAnswer !== null && selectedAnswer !== idx ? "opacity-30" : ""
              } ${selectedAnswer === idx ? "ring-4 ring-white" : ""}`}
            >
              <span className="text-3xl md:text-4xl mb-1">{optionShapes[idx]}</span>
              <span className="text-sm md:text-lg px-2 text-center leading-tight">{opt}</span>
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  // FEEDBACK
  if (phase === "feedback" && result) {
    return (
      <div className={`flex flex-col items-center justify-center h-full ${result.correct ? "bg-kahoot-green" : "bg-kahoot-red"}`}>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 15 }}
          className="text-center"
        >
          <div className="text-6xl mb-4">
            {result.correct ? "✓" : "✗"}
          </div>
          <h2 className="text-3xl font-black mb-4">
            {result.correct ? "Richtig!" : "Falsch!"}
          </h2>

          {result.correct && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <p className="text-5xl font-black mb-2">+{result.pointsEarned}</p>
              {result.streak > 1 && (
                <p className="text-lg font-semibold opacity-80">
                  🔥 {result.streak}er Serie!
                </p>
              )}
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-6 bg-white/20 rounded-xl px-6 py-3"
          >
            <p className="text-lg">Platz <span className="font-black text-2xl">{result.rank}</span></p>
            <p className="text-sm opacity-80">Gesamt: {result.totalScore} Punkte</p>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // WAITING (between questions)
  if (phase === "waiting") {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light">
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <p className="text-2xl font-bold text-kahoot-muted">Nächste Frage kommt...</p>
          <div className="flex justify-center gap-2 mt-4">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{ y: [0, -12, 0] }}
                transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.2 }}
                className="w-3 h-3 bg-kahoot-purple-glow rounded-full"
              />
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  // PODIUM
  if (phase === "podium") {
    const myRank = podiumData?.first?.nickname === nickname ? 1
      : podiumData?.second?.nickname === nickname ? 2
      : podiumData?.third?.nickname === nickname ? 3
      : null;

    return (
      <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="text-center"
        >
          {myRank ? (
            <>
              <p className="text-6xl mb-4">{myRank === 1 ? "🏆" : myRank === 2 ? "🥈" : "🥉"}</p>
              <h2 className="text-4xl font-black mb-2">Platz {myRank}!</h2>
              <p className="text-kahoot-muted text-lg">Glückwunsch, {nickname}!</p>
            </>
          ) : (
            <>
              <h2 className="text-3xl font-black mb-2">Spiel beendet!</h2>
              <p className="text-kahoot-muted text-lg">Gut gespielt, {nickname}!</p>
            </>
          )}
        </motion.div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            socket.disconnect();
            navigate("/");
          }}
          className="mt-8 py-3 px-8 bg-white/20 text-white font-bold rounded-lg cursor-pointer"
        >
          Zurück zur Startseite
        </motion.button>
      </div>
    );
  }

  return null;
}
