import { describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import { logger } from "./logger";
import { persist } from "./persist";
import { pipeStore } from "./pipeStore";
import { createMemoryStorage } from "./storage";
import type { StoreEnhancer } from "./types";

describe("pipeStore", () => {
  it("applies enhancers left-to-right", () => {
    const order: string[] = [];

    const first: StoreEnhancer<{ count: number }> = (store) => {
      order.push("first");
      return store;
    };

    const second: StoreEnhancer<{ count: number }> = (store) => {
      order.push("second");
      return store;
    };

    pipeStore(create(() => ({ count: 0 })), first, second);

    expect(order).toEqual(["first", "second"]);
  });

  it("matches persist(logger(create())) composition", () => {
    const storage = createMemoryStorage();
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    const manual = persist(
      logger(create(() => ({ count: 0 })), { enabled: true }),
      { name: "manual", storage }
    );

    const piped = pipeStore(
      create(() => ({ count: 0 })),
      (s) => logger(s, { enabled: true }),
      (s) => persist(s, { name: "piped", storage })
    );

    manual.setState({ count: 1 });
    piped.setState({ count: 2 });

    expect(logSpy).toHaveBeenCalled();
    expect(JSON.parse(storage.getItem("manual")!).state.count).toBe(1);
    expect(JSON.parse(storage.getItem("piped")!).state.count).toBe(2);

    logSpy.mockRestore();
  });
});
