import {
  createStore,
  type Listener,
  type StateCreator,
  type StateUpdater,
} from "../core/createStore";
import { createStoreHook } from "../react/createStoreHook";

export type { StateCreator };

export type UseBoundStore<TState extends object> = ReturnType<
  typeof createStoreHook<TState>
> & {
  getState: () => TState;
  setState: (updater: StateUpdater<TState>) => void;
  subscribe: (listener: Listener<TState>) => () => void;
};

function bindStore<TState extends object>(
  store: ReturnType<typeof createStore<TState>>
): UseBoundStore<TState> {
  const useStore = createStoreHook(store);

  return Object.assign(useStore, {
    getState: store.getState,
    setState: store.setState,
    subscribe: store.subscribe,
  });
}

/**
 * Creates a React-bound store. Supports direct and curried forms:
 * - `create<State>((set) => ({ ... }))`
 * - `create<State>()((set) => ({ ... }))` (improved type inference)
 */
export function create<TState extends object>(
  initializer: StateCreator<TState>
): UseBoundStore<TState>;
export function create<TState extends object>(): (
  initializer: StateCreator<TState>
) => UseBoundStore<TState>;
export function create<TState extends object>(
  initializer?: StateCreator<TState>
):
  | UseBoundStore<TState>
  | ((initializer: StateCreator<TState>) => UseBoundStore<TState>) {
  if (initializer) {
    return bindStore(createStore(initializer));
  }

  return (init: StateCreator<TState>) => bindStore(createStore(init));
}
