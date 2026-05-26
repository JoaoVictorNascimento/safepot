import { describe, expect, it } from "vitest";
import { createSlice } from "./slices";
import { defineStore } from "./defineStore";

type AppState = {
  auth: { userId: number | null; firstName: string; lastName: string };
  cart: { items: string[] };
  setUserId: (userId: number) => void;
  addItem: (item: string) => void;
  _computed: Record<string, unknown>;
  _async: import("./asyncAction").AsyncActionStore["_async"];
};

const authSlice = createSlice((set, get) => {
  void get;
  return {
  auth: {
    userId: null as number | null,
    firstName: "Ada",
    lastName: "Lovelace",
  },
  setUserId: (userId: number) =>
    set((state: { auth: AppState["auth"] }) => ({
      auth: { ...state.auth, userId },
    })),
  };
});

const cartSlice = createSlice((set, get) => ({
  cart: { items: [] as string[] },
  addItem: (item: string) => {
    const state = get() as AppState;
    set({ cart: { items: [...state.cart.items, item] } });
  },
}));

describe("defineStore", () => {
  it("combines slices, computed, and effects", async () => {
    const useStore = defineStore<AppState>({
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
              cart: {
                items: [...state.cart.items, `user-${state.auth.userId}`],
              },
            }));
          },
        },
      },
    });

    expect(useStore.getState()._computed.fullName).toBe("Ada Lovelace");

    useStore.getState().setUserId(42);

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(useStore.getState().cart.items).toContain("user-42");
  });
});
