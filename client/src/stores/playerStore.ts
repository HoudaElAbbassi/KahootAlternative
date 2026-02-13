import { create } from "zustand";

interface PlayerStoreState {
  nickname: string;
  score: number;
  rank: number;
  setNickname: (nickname: string) => void;
  setScore: (score: number) => void;
  setRank: (rank: number) => void;
  reset: () => void;
}

export const usePlayerStore = create<PlayerStoreState>((set) => ({
  nickname: "",
  score: 0,
  rank: 0,
  setNickname: (nickname) => set({ nickname }),
  setScore: (score) => set({ score }),
  setRank: (rank) => set({ rank }),
  reset: () => set({ nickname: "", score: 0, rank: 0 }),
}));
