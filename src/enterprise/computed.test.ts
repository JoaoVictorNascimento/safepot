import { describe, expect, it } from "vitest";
import { create } from "../api/create";
import { setupComputed } from "./computed";

type State = {
  firstName: string;
  lastName: string;
  _computed: Record<string, unknown>;
};

describe("computed", () => {
  it("updates derived state when deps change", () => {
    const useStore = create<State>(() => ({
      firstName: "Ada",
      lastName: "Lovelace",
      _computed: {},
    }));

    setupComputed(useStore, {
      fullName: {
        deps: (s) => [s.firstName, s.lastName],
        compute: (s) => `${s.firstName} ${s.lastName}`,
      },
    });

    expect(useStore.getState()._computed.fullName).toBe("Ada Lovelace");

    useStore.setState({ lastName: "Byron" });

    expect(useStore.getState()._computed.fullName).toBe("Ada Byron");
  });
});
