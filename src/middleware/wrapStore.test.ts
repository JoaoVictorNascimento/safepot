import { describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import { wrapStore } from "./wrapStore";

describe("wrapStore", () => {
  it("identity wrap preserves store behavior", () => {
    const store = create(() => ({ count: 0 }));

    const wrapped = wrapStore(store);

    wrapped.setState({ count: 1 });

    expect(wrapped.getState().count).toBe(1);
  });

  it("delegates setState to the underlying store", () => {
    const store = create(() => ({ count: 0 }));
    const setStateSpy = vi.fn(store.setState);

    const wrapped = wrapStore(store, {
      setState: (updater) => {
        setStateSpy(updater);
        store.setState(updater);
      },
    });

    wrapped.setState({ count: 2 });

    expect(setStateSpy).toHaveBeenCalled();
    expect(wrapped.getState().count).toBe(2);
  });

  it("notifies subscribers through wrapped subscribe", () => {
    const store = create(() => ({ count: 0 }));
    const listener = vi.fn();

    const wrapped = wrapStore(store);
    wrapped.subscribe(listener);
    wrapped.setState({ count: 1 });

    expect(listener).toHaveBeenCalledWith({ count: 1 }, { count: 0 });
  });
});
