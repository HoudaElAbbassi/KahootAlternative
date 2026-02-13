import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { socket } from "../socket/socket";
import { useGameStore } from "../stores/gameStore";

interface QuestionInput {
  text: string;
  options: [string, string, string, string];
  correctIndex: number;
  timeLimit: number;
}

const emptyQuestion = (): QuestionInput => ({
  text: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  timeLimit: 20,
});

export default function HostCreatePage() {
  const navigate = useNavigate();
  const setPin = useGameStore((s) => s.setPin);
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<QuestionInput[]>([emptyQuestion()]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const updateQuestion = (index: number, field: keyof QuestionInput, value: unknown) => {
    setQuestions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    setQuestions((prev) => {
      const updated = [...prev];
      const options = [...updated[qIndex].options] as [string, string, string, string];
      options[oIndex] = value;
      updated[qIndex] = { ...updated[qIndex], options };
      return updated;
    });
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, emptyQuestion()]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreate = () => {
    setError("");

    if (!title.trim()) {
      setError("Bitte gib einen Titel ein.");
      return;
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.text.trim()) {
        setError(`Frage ${i + 1}: Bitte gib eine Frage ein.`);
        return;
      }
      if (q.options.some((o) => !o.trim())) {
        setError(`Frage ${i + 1}: Alle 4 Antworten müssen ausgefüllt sein.`);
        return;
      }
    }

    setLoading(true);

    socket.auth = { role: "host" };
    socket.connect();

    socket.emit(
      "host:create-game",
      { quiz: { title, questions } },
      (response) => {
        setLoading(false);
        if ("error" in response) {
          setError(response.error);
          return;
        }
        setPin(response.pin);
        navigate("/host/lobby");
      }
    );
  };

  const optionColors = [
    "bg-kahoot-red",
    "bg-kahoot-blue",
    "bg-kahoot-gold",
    "bg-kahoot-green",
  ];

  const optionShapes = ["▲", "◆", "●", "■"];

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-3xl md:text-4xl font-black mb-6 text-center"
        >
          Quiz erstellen
        </motion.h1>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <label className="block text-sm font-semibold mb-2 text-kahoot-muted">Quiz-Titel</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="z.B. Geographie-Quiz"
            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-kahoot-muted focus:outline-none focus:ring-2 focus:ring-kahoot-purple-glow text-lg"
          />
        </motion.div>

        <AnimatePresence>
          {questions.map((q, qIdx) => (
            <motion.div
              key={qIdx}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ delay: qIdx * 0.05 }}
              className="mb-6 bg-white/5 rounded-xl p-4 md:p-6 border border-white/10"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-bold">Frage {qIdx + 1}</h3>
                {questions.length > 1 && (
                  <button
                    onClick={() => removeQuestion(qIdx)}
                    className="text-kahoot-red hover:text-red-300 text-sm font-semibold cursor-pointer"
                  >
                    Entfernen
                  </button>
                )}
              </div>

              <input
                type="text"
                value={q.text}
                onChange={(e) => updateQuestion(qIdx, "text", e.target.value)}
                placeholder="Deine Frage..."
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-kahoot-muted focus:outline-none focus:ring-2 focus:ring-kahoot-purple-glow mb-4"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                {q.options.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuestion(qIdx, "correctIndex", oIdx)}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg font-bold shrink-0 cursor-pointer transition-all ${
                        q.correctIndex === oIdx
                          ? `${optionColors[oIdx]} text-white scale-110 ring-2 ring-white`
                          : "bg-white/10 text-kahoot-muted"
                      }`}
                    >
                      {optionShapes[oIdx]}
                    </button>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                      placeholder={`Antwort ${oIdx + 1}`}
                      className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-kahoot-muted focus:outline-none focus:ring-2 focus:ring-kahoot-purple-glow"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <label className="text-sm text-kahoot-muted">Zeitlimit:</label>
                <select
                  value={q.timeLimit}
                  onChange={(e) => updateQuestion(qIdx, "timeLimit", Number(e.target.value))}
                  className="px-3 py-1 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none cursor-pointer"
                >
                  <option value={10}>10s</option>
                  <option value={15}>15s</option>
                  <option value={20}>20s</option>
                  <option value={30}>30s</option>
                  <option value={60}>60s</option>
                </select>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        <div className="flex flex-col gap-3 mb-8">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={addQuestion}
            className="w-full py-3 border-2 border-dashed border-white/30 rounded-lg text-kahoot-muted hover:text-white hover:border-white/50 font-semibold transition-colors cursor-pointer"
          >
            + Frage hinzufügen
          </motion.button>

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
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleCreate}
            disabled={loading}
            className="w-full py-4 bg-kahoot-green text-white text-xl font-bold rounded-lg shadow-lg disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Wird erstellt..." : "Spiel starten!"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
