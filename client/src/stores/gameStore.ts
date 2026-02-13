import { create } from "zustand";

interface GameStoreState {
  pin: string;
  setPin: (pin: string) => void;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>((set) => ({
  pin: "",
  setPin: (pin) => set({ pin }),
  reset: () => set({ pin: "" }),
}));
