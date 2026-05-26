import { describe, expect, it } from "vitest";
import { create } from "../api/create";
import { combineSliceMap, combineSlices, createSlice } from "./slices";

const authSlice = createSlice((set) => ({
  auth: {
    userId: null as number | null,
    firstName: "",
    lastName: "",
  },
  setUser: (user: { userId: number; firstName: string; lastName: string }) =>
    set({
      auth: {
        userId: user.userId,
        firstName: user.firstName,
        lastName: user.lastName,
      },
    }),
}));

const cartSlice = createSlice((set, get) => ({
  cart: { items: [] as string[] },
  addItem: (item: string) => {
    const state = get() as CombinedState;
    set({ cart: { items: [...state.cart.items, item] } });
  },
}));

type CombinedState = {
  auth: { userId: number | null; firstName: string; lastName: string };
  setUser: (user: { userId: number; firstName: string; lastName: string }) => void;
  cart: { items: string[] };
  addItem: (item: string) => void;
};

describe("slices", () => {
  it("combines slices with combineSlices", () => {
    const useStore = create<CombinedState>(
      combineSlices(authSlice, cartSlice) as never
    );

    useStore.getState().setUser({
      userId: 1,
      firstName: "Ada",
      lastName: "Lovelace",
    });
    useStore.getState().addItem("apple");

    expect(useStore.getState().auth.firstName).toBe("Ada");
    expect(useStore.getState().cart.items).toEqual(["apple"]);
  });

  it("combines named slices with combineSliceMap", () => {
    const useStore = create<CombinedState>(
      combineSliceMap({
        auth: authSlice,
        cart: cartSlice,
      }) as never
    );

    useStore.getState().addItem("banana");

    expect(useStore.getState().cart.items).toEqual(["banana"]);
  });
});
