import { describe, expect, it, vi } from "vitest";
import { createStore } from "./createStore";

describe("createStore", () => {
  it("exposes initial state from object", () => {
    const store = createStore({ count: 0 });

    expect(store.getState()).toEqual({ count: 0 });
  });

  it("creates store from StateCreator return value", () => {
    const store = createStore(() => ({
      count: 0,
      name: "Safepot",
    }));

    expect(store.getState()).toEqual({ count: 0, name: "Safepot" });
  });

  it("merges partial updates via setState", () => {
    const store = createStore({ count: 0, name: "a" });

    store.setState({ name: "b" });

    expect(store.getState()).toEqual({ count: 0, name: "b" });
  });

  it("supports functional updater", () => {
    const store = createStore({ count: 0 });

    store.setState((state) => ({ count: state.count + 1 }));

    expect(store.getState().count).toBe(1);
  });

  it("notifies subscribers on change", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();

    store.subscribe(listener);
    store.setState({ count: 1 });

    expect(listener).toHaveBeenCalledWith({ count: 1 }, { count: 0 });
  });

  it("allows set then get during creator initialization", () => {
    type TestState = { count: number; name?: string };

    const store = createStore<TestState>((set, get) => {
      set({ count: 1 });
      expect(get().count).toBe(1);
      return { count: 2, name: "test" };
    });

    expect(store.getState()).toEqual({ count: 2, name: "test" });
  });

  it("includes actions returned from creator", () => {
    const store = createStore(() => ({
      count: 0,
      increment: () => {},
    }));

    expect(store.getState().count).toBe(0);
    expect(typeof store.getState().increment).toBe("function");
  });
});
