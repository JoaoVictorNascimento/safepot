import { create } from "../../../../dist/index.mjs";

type CounterStore = {
  count: number;
  name: string;
  increment: () => void;
  decrement: () => void;
};

// Curried form: create<CounterStore>()((set) => ({ ... }))
// Middlewares: persist(logger(create<CounterStore>()(...)), { name: "counter" })
export const useCounterStore = create<CounterStore>((set) => ({
  count: 0,
  name: "Safepot",
  increment: () =>
    set((state) => ({ count: state.count + 1 })),
  decrement: () =>
    set((state) => ({ count: state.count - 1 })),
}));