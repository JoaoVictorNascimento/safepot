import { describe, expect, it } from "vitest";
import { createStore } from "./createStore";

describe("createStore", () => {
  it("exposes initial state from object", () => {
    const store = createStore({ count: 0 });

    expect(store.getState()).toEqual({ count: 0 });
  });
});
