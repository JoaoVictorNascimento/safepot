import { afterEach, describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import { devtools } from "./devtools";

describe("devtools", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("noop when extension is unavailable", () => {
    vi.stubGlobal("window", undefined);

    const store = devtools(create(() => ({ count: 0 })));

    expect(() => store.setState({ count: 1 })).not.toThrow();
    expect(store.getState().count).toBe(1);
  });

  it("connects and sends updates when extension exists", () => {
    const init = vi.fn();
    const send = vi.fn();
    const connect = vi.fn(() => ({ init, send }));

    vi.stubGlobal("window", {
      __REDUX_DEVTOOLS_EXTENSION__: { connect },
    });

    const store = devtools(create(() => ({ count: 0 })), {
      name: "Counter",
      enabled: true,
    });

    store.setState({ count: 1 });

    expect(connect).toHaveBeenCalledWith({ name: "Counter" });
    expect(init).toHaveBeenCalledWith({ count: 0 });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: "Counter/setState" }),
      { count: 1 }
    );
  });
});
