import { describe, expectTypeOf, it } from "vitest";
import { create, type UseBoundStore } from "../api/create";
import { devtools, logger, persist, pipeStore } from "./index";

type CounterState = {
  count: number;
  increment: () => void;
};

describe("middleware type inference", () => {
  it("enhancers preserve UseBoundStore", () => {
    const base = create<CounterState>(() => ({
      count: 0,
      increment: () => {},
    }));

    expectTypeOf(logger(base)).toMatchTypeOf<UseBoundStore<CounterState>>();
    expectTypeOf(persist(base, { name: "x" })).toMatchTypeOf<
      UseBoundStore<CounterState>
    >();
    expectTypeOf(devtools(base)).toMatchTypeOf<UseBoundStore<CounterState>>();
    expectTypeOf(pipeStore(base, (s) => logger(s))).toMatchTypeOf<
      UseBoundStore<CounterState>
    >();
  });

  it("nested composition type-checks", () => {
    const store = persist(logger(create<CounterState>(() => ({
      count: 0,
      increment: () => {},
    }))), { name: "counter" });

    expectTypeOf(store.getState().increment).toBeFunction();
  });
});
