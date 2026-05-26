import { describe, expect, it } from "vitest";
import { create } from "../api/create";
import { logger } from "./logger";
import { persist } from "./persist";
import { createMemoryStorage } from "./storage";

describe("persist", () => {
  it("persists state after setState", () => {
    const storage = createMemoryStorage();
    const store = persist(create(() => ({ count: 0, name: "a" })), {
      name: "test-store",
      storage,
    });

    store.setState({ count: 5, name: "b" });

    const raw = storage.getItem("test-store");
    expect(raw).toContain('"count":5');
    expect(raw).not.toContain("function");
  });

  it("hydrates from storage on creation", () => {
    const storage = createMemoryStorage();
    storage.setItem(
      "hydrate-store",
      JSON.stringify({ state: { count: 42, name: "saved" } })
    );

    const store = persist(create(() => ({ count: 0, name: "" })), {
      name: "hydrate-store",
      storage,
    });

    expect(store.getState()).toEqual({ count: 42, name: "saved" });
  });

  it("excludes functions via default partialize", () => {
    const storage = createMemoryStorage();
    const store = persist(
      create(() => ({
        count: 0,
        increment: () => {},
      })),
      { name: "actions-store", storage }
    );

    store.setState({ count: 1 });

    const raw = storage.getItem("actions-store")!;
    const parsed = JSON.parse(raw);

    expect(parsed.state).toEqual({ count: 1 });
    expect(parsed.state.increment).toBeUndefined();
    expect(typeof store.getState().increment).toBe("function");
  });

  it("composes with logger", () => {
    const storage = createMemoryStorage();
    const store = persist(
      logger(create(() => ({ count: 0 })), { enabled: false }),
      { name: "composed-store", storage }
    );

    store.setState({ count: 3 });

    expect(JSON.parse(storage.getItem("composed-store")!).state).toEqual({
      count: 3,
    });
  });
});
