import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import { logger } from "./logger";

describe("logger", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("logs state changes", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const store = logger(create(() => ({ count: 0 })), { enabled: true });

    store.setState({ count: 1 });

    expect(logSpy).toHaveBeenCalled();
    expect(store.getState().count).toBe(1);
  });

  it("does not log when setState is a no-op", () => {
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const store = logger(create(() => ({ count: 0 })), { enabled: true });

    store.setState({ count: 0 });

    expect(logSpy).not.toHaveBeenCalled();
  });

  it("is disabled in production by default", () => {
    vi.stubEnv("NODE_ENV", "production");
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const store = logger(create(() => ({ count: 0 })));

    store.setState({ count: 1 });

    expect(logSpy).not.toHaveBeenCalled();
  });
});
