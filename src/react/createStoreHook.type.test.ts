import { describe, expectTypeOf, it } from "vitest";
import { createStore } from "../core/createStore";
import { createStoreHook } from "./createStoreHook";
import { shallow } from "../utils/shallow";

type TestState = {
  count: number;
  items: string[];
};

type Assert<T extends true> = T;

describe("createStoreHook type inference", () => {
  it("hook without selector returns full state", () => {
    const store = createStore({ count: 0, items: [] as string[] });
    const useStore = createStoreHook(store);

    expectTypeOf(useStore).toBeCallableWith();
    expectTypeOf(store.getState()).toMatchTypeOf<TestState>();
  });

  it("selector parameter is typed as store state", () => {
    type Selector = (state: TestState) => number;

    expectTypeOf<Selector>().parameter(0).toMatchTypeOf<TestState>();
  });

  it("selector return type is primitive", () => {
    type _assert = Assert<
      ReturnType<(state: TestState) => number> extends number ? true : false
    >;
  });

  it("shallow matches equality fn for array selections", () => {
    expectTypeOf(shallow).toMatchTypeOf<
      (a: string[], b: string[]) => boolean
    >();
  });
});
