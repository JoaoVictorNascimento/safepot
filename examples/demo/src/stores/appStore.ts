import {
  createSlice,
  defineStore,
} from "../../../../dist/index.mjs";

const authSlice = createSlice((set) => ({
  auth: {
    userId: null as number | null,
    firstName: "Safepot",
    lastName: "Demo",
  },
  setUserId: (userId: number) =>
    set((state) => ({ auth: { ...state.auth, userId } })),
}));

const cartSlice = createSlice((set, get) => ({
  cart: { items: [] as string[] },
  addItem: (item: string) =>
    set({ cart: { items: [...get().cart.items, item] } }),
}));

// Enterprise store: slices + computed + effects
// Middleware example: persist(logger(defineStore({ ... })), { name: "app" })
export const useAppStore = defineStore({
  slices: { auth: authSlice, cart: cartSlice },
  computed: {
    fullName: {
      deps: (s) => [s.auth.firstName, s.auth.lastName],
      compute: (s) => `${s.auth.firstName} ${s.auth.lastName}`,
    },
  },
  effects: {
    onUserId: {
      deps: (s) => [s.auth.userId],
      fireImmediately: false,
      run: (_get, set) => {
        set((state) => ({
          cart: { items: [...state.cart.items, `user-${state.auth.userId}`] },
        }));
      },
    },
  },
});
