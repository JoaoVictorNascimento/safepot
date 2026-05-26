import { describe, expectTypeOf, it } from "vitest";
import { createSlice, defineStore } from "./index";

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

describe("enterprise type inference", () => {
  it("defineStore preserves slice shape", () => {
    type AppState = {
      auth: { userId: number | null; firstName: string; lastName: string };
      setUser: (user: {
        userId: number;
        firstName: string;
        lastName: string;
      }) => void;
      _computed: Record<string, unknown>;
      _async: import("./asyncAction").AsyncActionStore["_async"];
    };

    const useStore = defineStore<AppState>({
      slices: { auth: authSlice },
      computed: {
        fullName: {
          deps: (s) => [s.auth.firstName, s.auth.lastName],
          compute: (s) => `${s.auth.firstName} ${s.auth.lastName}`,
        },
      },
    });

    expectTypeOf(useStore.getState().auth.firstName).toBeString();
    type _assertComputed = AppState["_computed"];
    expectTypeOf<_assertComputed>().toMatchTypeOf<Record<string, unknown>>();
  });
});
