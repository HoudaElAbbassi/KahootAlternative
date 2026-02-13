import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import HostCreatePage from "./pages/HostCreatePage";
import HostLobbyPage from "./pages/HostLobbyPage";
import HostGamePage from "./pages/HostGamePage";
import PlayerJoinPage from "./pages/PlayerJoinPage";
import PlayerLobbyPage from "./pages/PlayerLobbyPage";
import PlayerGamePage from "./pages/PlayerGamePage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/host/create" element={<HostCreatePage />} />
      <Route path="/host/lobby" element={<HostLobbyPage />} />
      <Route path="/host/game" element={<HostGamePage />} />
      <Route path="/play" element={<PlayerJoinPage />} />
      <Route path="/play/lobby" element={<PlayerLobbyPage />} />
      <Route path="/play/game" element={<PlayerGamePage />} />
    </Routes>
  );
}
