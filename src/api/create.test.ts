import { describe, expect, it, vi } from "vitest";
import { create } from "./create";

describe("create", () => {
  it("creates bound store with getState, setState, subscribe", () => {
    const useStore = create(() => ({
      count: 0,
      increment: () => {},
    }));

    expect(useStore.getState().count).toBe(0);
    expect(typeof useStore.subscribe).toBe("function");
    expect(typeof useStore.setState).toBe("function");
  });

  it("updates state via setState", () => {
    const useStore = create(() => ({ count: 0 }));

    useStore.setState({ count: 5 });

    expect(useStore.getState().count).toBe(5);
  });

  it("notifies subscribers", () => {
    const useStore = create(() => ({ count: 0 }));
    const listener = vi.fn();

    const unsubscribe = useStore.subscribe(listener);
    useStore.setState({ count: 1 });

    expect(listener).toHaveBeenCalledWith({ count: 1 }, { count: 0 });
    unsubscribe();
  });

  it("supports curried create form", () => {
    const useStore = create<{ count: number }>()(() => ({ count: 42 }));

    expect(useStore.getState().count).toBe(42);
  });
});
