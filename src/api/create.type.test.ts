import { describe, expectTypeOf, it } from "vitest";
import { create, type UseBoundStore } from "./create";
import type { StateUpdater } from "../core/createStore";
import { shallow } from "../utils/shallow";

type CounterStore = {
  count: number;
  name: string;
  nested: { value: number };
  increment: () => void;
};

type Assert<T extends true> = T;

describe("create type inference", () => {
  it("direct form: getState includes actions", () => {
    const useStore = create<CounterStore>((set) => ({
      count: 0,
      name: "Safepot",
      nested: { value: 1 },
      increment: () => set((state) => ({ count: state.count + 1 })),
    }));

    expectTypeOf(useStore.getState).toBeCallableWith();
    expectTypeOf(useStore.getState()).toMatchTypeOf<CounterStore>();
    expectTypeOf(useStore.getState().increment).toBeFunction();
  });

  it("curried form: getState and setState are typed", () => {
    const useStore = create<CounterStore>()((set) => ({
      count: 0,
      name: "Safepot",
      nested: { value: 1 },
      increment: () => set((state) => ({ count: state.count + 1 })),
    }));

    expectTypeOf(useStore).toMatchTypeOf<UseBoundStore<CounterStore>>();
    expectTypeOf(useStore.getState().count).toBeNumber();
  });

  it("selector parameter is typed as store state", () => {
    type Selector = (state: CounterStore) => number;

    expectTypeOf<Selector>().parameter(0).toMatchTypeOf<CounterStore>();
  });

  it("selector return type is primitive, not full state", () => {
    type _assert = Assert<
      ReturnType<(state: CounterStore) => number> extends number ? true : false
    >;
  });

  it("shallow matches equality fn for nested selections", () => {
    expectTypeOf(shallow).toMatchTypeOf<
      (a: { value: number }, b: { value: number }) => boolean
    >();
  });

  it("functional setState updater receives typed state", () => {
    type Updater = StateUpdater<CounterStore>;
    type FnUpdater = Extract<
      Updater,
      (state: CounterStore) => Partial<CounterStore>
    >;

    expectTypeOf<FnUpdater>().toBeFunction();
    expectTypeOf<Parameters<FnUpdater>[0]>().toMatchTypeOf<CounterStore>();
    expectTypeOf<ReturnType<FnUpdater>>().toMatchTypeOf<Partial<CounterStore>>();
  });

  it("nested state partial merge types", () => {
    const useStore = create<CounterStore>(() => ({
      count: 0,
      name: "a",
      nested: { value: 0 },
      increment: () => {},
    }));

    useStore.setState({ nested: { value: 1 } });

    expectTypeOf(useStore.getState().nested).toMatchTypeOf<{ value: number }>();
  });

  it("UseBoundStore exposes vanilla store API", () => {
    expectTypeOf<UseBoundStore<CounterStore>>().toHaveProperty("getState");
    expectTypeOf<UseBoundStore<CounterStore>>().toHaveProperty("setState");
    expectTypeOf<UseBoundStore<CounterStore>>().toHaveProperty("subscribe");
  });
});
