import { describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import { setupEffects } from "./effects";

type State = {
  userId: number | null;
  userName: string;
};

describe("effects", () => {
  it("runs effect when deps change", async () => {
    const run = vi.fn();

    const useStore = create<State>(() => ({
      userId: null,
      userName: "",
    }));

    setupEffects(useStore, {
      fetchUser: {
        deps: (s) => [s.userId],
        fireImmediately: false,
        run: (_get, set) => {
          run();
          set({ userName: "loaded" });
        },
      },
    });

    useStore.setState({ userId: 1 });

    await vi.waitFor(() => {
      expect(run).toHaveBeenCalled();
    });

    expect(useStore.getState().userName).toBe("loaded");
  });

  it("calls teardown before re-run", async () => {
    const teardown = vi.fn();
    const run = vi.fn();

    const useStore = create<State>(() => ({
      userId: 1,
      userName: "",
    }));

    setupEffects(useStore, {
      fetchUser: {
        deps: (s) => [s.userId],
        fireImmediately: true,
        run: () => {
          run();
        },
        teardown,
      },
    });

    await vi.waitFor(() => {
      expect(run).toHaveBeenCalled();
    });

    useStore.setState({ userId: 2 });

    await vi.waitFor(() => {
      expect(teardown).toHaveBeenCalled();
    });
  });
});
