import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";

export default function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gradient-to-br from-kahoot-purple-dark via-kahoot-purple to-kahoot-purple-light p-6">
      <motion.div
        initial={{ scale: 0, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="mb-12 text-center"
      >
        <h1 className="text-6xl md:text-8xl font-black tracking-tight">
          Quiz<span className="text-kahoot-purple-glow">Battle</span>
        </h1>
        <p className="text-kahoot-muted text-lg mt-2">Echtzeit-Quiz für alle!</p>
      </motion.div>

      <div className="flex flex-col gap-4 w-full max-w-sm">
        <motion.button
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/host/create")}
          className="w-full py-5 px-8 bg-kahoot-green text-white text-xl font-bold rounded-lg shadow-lg cursor-pointer"
        >
          Quiz erstellen
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate("/play")}
          className="w-full py-5 px-8 bg-kahoot-blue text-white text-xl font-bold rounded-lg shadow-lg cursor-pointer"
        >
          Spiel beitreten
        </motion.button>
      </div>
    </div>
  );
}
