import { describe, expect, it, vi } from "vitest";
import { batch } from "./batch";
import { createStore } from "./createStore";

describe("batch", () => {
  it("coalesces multiple setState calls into one notification", () => {
    const store = createStore({ count: 0, name: "a" });
    const listener = vi.fn();

    store.subscribe(listener);

    batch(() => {
      store.setState({ count: 1 });
      store.setState({ name: "b" });
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith(
      { count: 1, name: "b" },
      { count: 0, name: "a" }
    );
  });

  it("exposes intermediate state inside batch via getState", () => {
    const store = createStore({ count: 0 });

    batch(() => {
      store.setState({ count: 1 });
      expect(store.getState().count).toBe(1);
      store.setState({ count: 2 });
      expect(store.getState().count).toBe(2);
    });

    expect(store.getState().count).toBe(2);
  });

  it("flattens nested batches into a single notification", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();

    store.subscribe(listener);

    batch(() => {
      store.setState({ count: 1 });
      batch(() => {
        store.setState({ count: 2 });
      });
    });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ count: 2 }, { count: 0 });
  });

  it("notifies immediately when not batching", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();

    store.subscribe(listener);
    store.setState({ count: 1 });

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
