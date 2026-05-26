import type { Store } from "../core/createStore";
import { createStoreHook } from "../react/createStoreHook";
import type { UseBoundStore } from "./create";

export function bindStore<TState extends object>(
  store: Store<TState>
): UseBoundStore<TState> {
  const useStore = createStoreHook(store);

  return Object.assign(useStore, {
    getState: store.getState,
    setState: store.setState,
    subscribe: store.subscribe,
  });
}
