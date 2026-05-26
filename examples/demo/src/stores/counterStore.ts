import { create } from "../../../../dist/index.mjs";

type CounterStore = {
  count: number;
  name: string;
  increment: () => void;
  decrement: () => void;
};

// Curried form also supported: create<CounterStore>()((set) => ({ ... }))
export const useCounterStore = create<CounterStore>((set) => ({
  count: 0,
  name: "Safepot",
  increment: () =>
    set((state) => ({ count: state.count + 1 })),
  decrement: () =>
    set((state) => ({ count: state.count - 1 })),
}));