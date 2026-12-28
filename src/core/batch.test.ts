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

  it("starts each batch with the current state of the store", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    store.subscribe(listener);

    for (const count of [1, 2, 3]) {
      batch(() => store.setState({ count }));
    }

    expect(listener.mock.calls).toEqual([
      [{ count: 1 }, { count: 0 }],
      [{ count: 2 }, { count: 1 }],
      [{ count: 3 }, { count: 2 }],
    ]);
  });

  it("flushes the remaining stores before rethrowing a listener error", () => {
    const first = createStore({ count: 0 });
    const second = createStore({ count: 0 });
    const listener = vi.fn();
    const error = new Error("listener failed");
    first.subscribe(() => {
      throw error;
    });
    second.subscribe(listener);

    expect(() => batch(() => {
      first.setState({ count: 1 });
      second.setState({ count: 1 });
    })).toThrow(error);

    expect(listener).toHaveBeenCalledWith({ count: 1 }, { count: 0 });
    batch(() => second.setState({ count: 2 }));
    expect(listener).toHaveBeenLastCalledWith({ count: 2 }, { count: 1 });
  });

  it("lets a listener start a fresh batch during notification", () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    store.subscribe(listener);
    store.subscribe(({ count }) => {
      if (count === 1) batch(() => store.setState({ count: 2 }));
    });

    batch(() => store.setState({ count: 1 }));

    expect(listener.mock.calls).toEqual([
      [{ count: 1 }, { count: 0 }],
      [{ count: 2 }, { count: 1 }],
    ]);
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
