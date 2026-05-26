import type { Listener, StateUpdater, Store } from "../core/createStore";
import { bindStore } from "../api/bindStore";
import type { UseBoundStore } from "../api/create";

export type StoreApiOverrides<TState extends object> = {
  getState?: () => TState;
  setState?: (updater: StateUpdater<TState>) => void;
  subscribe?: (listener: Listener<TState>) => () => void;
};

/**
 * Re-binds the React hook to a wrapped vanilla store API so enhancers
 * intercept both hook subscriptions and imperative getState/setState.
 */
export function wrapStore<TState extends object>(
  boundStore: UseBoundStore<TState>,
  overrides: StoreApiOverrides<TState> = {}
): UseBoundStore<TState> {
  const store: Store<TState> = {
    getState: overrides.getState ?? boundStore.getState,
    setState: overrides.setState ?? boundStore.setState,
    subscribe: overrides.subscribe ?? boundStore.subscribe,
  };

  return bindStore(store);
}
