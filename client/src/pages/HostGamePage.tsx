import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { socket } from "../socket/socket";
import type { LeaderboardEntry, PodiumEntry, AnswerStats } from "@kahoot-alt/shared";

type Phase = "countdown" | "question" | "results" | "leaderboard" | "podium";

const optionColors = ["bg-kahoot-red", "bg-kahoot-blue", "bg-kahoot-gold", "bg-kahoot-green"];
const optionShapes = ["▲", "◆", "●", "■"];

export default function HostGamePage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("countdown");
  const [countdown, setCountdown] = useState(3);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timeLimit, setTimeLimit] = useState(20);
  const [answerStats, setAnswerStats] = useState<AnswerStats | null>(null);
  const [correctAnswer, setCorrectAnswer] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [podium, setPodium] = useState<{ first: PodiumEntry; second: PodiumEntry | null; third: PodiumEntry | null } | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);

  const handleNextQuestion = useCallback(() => {
    socket.emit("host:next-question");
  }, []);

  const handleShowLeaderboard = useCallback(() => {
    socket.emit("host:show-leaderboard");
  }, []);

  useEffect(() => {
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

    const onQuestion = (data: { questionIndex: number; totalQuestions: number; question: string; options: string[]; timeLimit: number }) => {
      setPhase("question");
      setQuestion(data.question);
      setOptions(data.options);
      setQuestionIndex(data.questionIndex);
      setTotalQuestions(data.totalQuestions);
      setTimeLimit(data.timeLimit);
      setTimeLeft(data.timeLimit);
      setAnswerStats(null);
      setCorrectAnswer(null);
      setAnsweredCount(0);
    };

    const onTimerTick = (data: { remaining: number }) => {
      setTimeLeft(data.remaining);
    };

    const onQuestionClosed = () => {
      setPhase("results");
    };

    const onAnswerStats = (data: AnswerStats) => {
      setAnswerStats(data);
      setAnsweredCount(data.totalAnswers);
    };

    const onAnswerResult = (data: { correctAnswer: number }) => {
      setCorrectAnswer(data.correctAnswer);
    };

    const onLeaderboard = (data: { entries: LeaderboardEntry[] }) => {
      setLeaderboard(data.entries);
      setPhase("leaderboard");
    };

    const onPodium = (data: { first: PodiumEntry; second: PodiumEntry | null; third: PodiumEntry | null }) => {
      setPodium(data);
      setPhase("podium");
    };

    const onEnded = () => {
      // Game over, stay on podium or navigate home
    };

    socket.on("game:starting", onStarting);
    socket.on("game:question", onQuestion);
    socket.on("game:timer-tick", onTimerTick);
    socket.on("game:question-closed", onQuestionClosed);
    socket.on("game:answer-stats", onAnswerStats);
    socket.on("game:answer-result", onAnswerResult);
    socket.on("game:leaderboard", onLeaderboard);
    socket.on("game:podium", onPodium);
    socket.on("game:ended", onEnded);

    return () => {
      socket.off("game:starting", onStarting);
      socket.off("game:question", onQuestion);
      socket.off("game:timer-tick", onTimerTick);
      socket.off("game:question-closed", onQuestionClosed);
      socket.off("game:answer-stats", onAnswerStats);
      socket.off("game:answer-result", onAnswerResult);
      socket.off("game:leaderboard", onLeaderboard);
      socket.off("game:podium", onPodium);
      socket.off("game:ended", onEnded);
    };
  }, []);

  // COUNTDOWN
  if (phase === "countdown") {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light">
        <AnimatePresence mode="wait">
          <motion.div
            key={countdown}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 2, opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="text-9xl font-black text-white"
          >
            {countdown > 0 ? countdown : "Los!"}
          </motion.div>
        </AnimatePresence>
      </div>
    );
  }

  // QUESTION
  if (phase === "question") {
    const timerPercent = (timeLeft / timeLimit) * 100;
    const isUrgent = timeLeft <= 5;

    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <span className="text-kahoot-muted font-semibold">
            Frage {questionIndex + 1} / {totalQuestions}
          </span>
          <span className="text-kahoot-muted text-sm">{answeredCount} Antworten</span>
        </div>

        {/* Timer Bar */}
        <div className="w-full h-2 bg-white/10 rounded-full mb-6 overflow-hidden">
          <motion.div
            className={`h-full rounded-full ${isUrgent ? "bg-kahoot-red" : "bg-kahoot-green"}`}
            initial={{ width: "100%" }}
            animate={{ width: `${timerPercent}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>

        {/* Timer number */}
        <div className="text-center mb-6">
          <motion.span
            animate={isUrgent ? { scale: [1, 1.2, 1] } : {}}
            transition={isUrgent ? { repeat: Infinity, duration: 0.5 } : {}}
            className={`text-5xl font-black ${isUrgent ? "text-kahoot-red" : "text-white"}`}
          >
            {timeLeft}
          </motion.span>
        </div>

        {/* Question */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 md:p-8 mb-6 text-center"
        >
          <h2 className="text-2xl md:text-4xl font-extrabold">{question}</h2>
        </motion.div>

        {/* Answer options */}
        <div className="grid grid-cols-2 gap-3 flex-1">
          {options.map((opt, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className={`${optionColors[idx]} rounded-xl p-4 md:p-6 flex items-center gap-3 shadow-lg`}
            >
              <span className="text-2xl md:text-3xl font-bold opacity-70">{optionShapes[idx]}</span>
              <span className="text-lg md:text-2xl font-bold flex-1">{opt}</span>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // RESULTS (after question closes)
  if (phase === "results") {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-black mb-8"
        >
          Ergebnisse
        </motion.h2>

        {/* Answer distribution */}
        {answerStats && (
          <div className="w-full max-w-2xl mb-8">
            <div className="grid grid-cols-4 gap-3">
              {answerStats.counts.map((count, idx) => {
                const maxCount = Math.max(...answerStats.counts, 1);
                const heightPercent = (count / maxCount) * 100;
                return (
                  <div key={idx} className="flex flex-col items-center">
                    <div className="w-full h-48 flex items-end justify-center">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${heightPercent}%` }}
                        transition={{ delay: idx * 0.15, duration: 0.6, ease: "easeOut" }}
                        className={`${optionColors[idx]} w-full rounded-t-lg flex items-center justify-center ${
                          idx === correctAnswer ? "ring-4 ring-white" : "opacity-60"
                        }`}
                      >
                        <span className="text-2xl font-bold">{count}</span>
                      </motion.div>
                    </div>
                    <div className={`w-full py-2 text-center ${optionColors[idx]} rounded-b-lg ${
                      idx === correctAnswer ? "ring-4 ring-white" : "opacity-60"
                    }`}>
                      <span className="text-xl font-bold">{optionShapes[idx]}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleShowLeaderboard}
          className="py-4 px-12 bg-kahoot-blue text-white text-xl font-bold rounded-lg shadow-lg cursor-pointer"
        >
          Rangliste zeigen
        </motion.button>
      </div>
    );
  }

  // LEADERBOARD
  if (phase === "leaderboard") {
    const isLastQuestion = questionIndex + 1 >= totalQuestions;

    return (
      <div className="flex flex-col items-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-black mb-8"
        >
          Rangliste
        </motion.h2>

        <div className="flex-1 w-full max-w-2xl">
          {leaderboard.map((entry, idx) => {
            const maxScore = leaderboard[0]?.score || 1;
            const barWidth = (entry.score / maxScore) * 100;
            const rankChange = entry.previousRank !== null ? entry.previousRank - entry.rank : 0;

            return (
              <motion.div
                key={entry.playerId}
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.15, type: "spring", stiffness: 200, damping: 20 }}
                className="mb-3"
              >
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-2xl font-black w-8 text-right">{entry.rank}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-lg">{entry.nickname}</span>
                      <div className="flex items-center gap-2">
                        {rankChange > 0 && <span className="text-kahoot-green text-sm">↑{rankChange}</span>}
                        {rankChange < 0 && <span className="text-kahoot-red text-sm">↓{Math.abs(rankChange)}</span>}
                        <span className="font-bold tabular-nums">{entry.score}</span>
                      </div>
                    </div>
                    <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${barWidth}%` }}
                        transition={{ delay: idx * 0.15 + 0.3, duration: 0.8, ease: "easeOut" }}
                        className="h-full bg-gradient-to-r from-kahoot-purple-light to-kahoot-purple-glow rounded-full"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={isLastQuestion ? () => socket.emit("host:end-game") : handleNextQuestion}
          className="py-4 px-12 bg-kahoot-green text-white text-xl font-bold rounded-lg shadow-lg cursor-pointer"
        >
          {isLastQuestion ? "Ergebnisse zeigen" : "Nächste Frage"}
        </motion.button>
      </div>
    );
  }

  // PODIUM
  if (phase === "podium" && podium) {
    const places = [
      { entry: podium.second, place: 2, height: "h-36 md:h-48", color: "bg-gray-400", label: "2." },
      { entry: podium.first, place: 1, height: "h-52 md:h-64", color: "bg-yellow-400", label: "1." },
      { entry: podium.third, place: 3, height: "h-28 md:h-36", color: "bg-amber-700", label: "3." },
    ];

    return (
      <div className="flex flex-col items-center justify-end h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
        <motion.h2
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          className="text-4xl md:text-5xl font-black mb-12"
        >
          Siegerehrung
        </motion.h2>

        {/* Confetti effect via CSS */}
        <div className="flex items-end justify-center gap-3 md:gap-6 mb-8 w-full max-w-2xl">
          {places.map(({ entry, place, height, color, label }, idx) => (
            <motion.div
              key={place}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              transition={{ delay: (2 - idx) * 0.5 + 0.5, duration: 0.8, ease: "easeOut" }}
              className="flex-1 flex flex-col items-center"
            >
              {entry && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: (2 - idx) * 0.5 + 1.2 }}
                  className="text-center mb-3"
                >
                  <p className="font-bold text-lg md:text-xl truncate">{entry.nickname}</p>
                  <p className="text-kahoot-muted tabular-nums">{entry.score} Punkte</p>
                </motion.div>
              )}
              <div className={`${height} ${color} w-full rounded-t-xl flex items-start justify-center pt-4`}>
                <span className="text-3xl md:text-4xl font-black text-white/80">{label}</span>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/")}
          className="py-3 px-8 bg-white/20 text-white text-lg font-bold rounded-lg cursor-pointer mb-8"
        >
          Zurück zur Startseite
        </motion.button>
      </div>
    );
  }

  return null;
}
