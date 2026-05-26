import { batch, scheduleNotification } from "./batch";

export type Listener<TState> = (
  state: TState,
  prevState: TState
) => void;

export type StateUpdater<TState> =
  | Partial<TState>
  | ((state: TState) => Partial<TState>);

export type StateCreator<TState extends object> = (
  set: (updater: StateUpdater<TState>) => void,
  get: () => TState
) => TState;

export type Store<TState extends object> = {
  getState: () => TState;
  setState: (updater: StateUpdater<TState>) => void;
  subscribe: (listener: Listener<TState>) => () => void;
};

export { batch } from "./batch";

function hasStateChanged<TState extends object>(
  currentState: TState,
  partialState: Partial<TState>
): boolean {
  for (const key in partialState) {
    if (!Object.is(currentState[key], partialState[key])) {
      return true;
    }
  }

  return false;
}

function notifyListeners<TState extends object>(
  storeRef: object,
  listeners: Set<Listener<TState>>,
  getState: () => TState,
  prevState: TState
): void {
  scheduleNotification(storeRef, prevState, (batchPrevState) => {
    return () => {
      const state = getState();

      listeners.forEach((listener) => {
        listener(state, batchPrevState);
      });
    };
  });
}

export function createStore<TState extends object>(
  initializer: StateCreator<TState>
): Store<TState>;
export function createStore<TState extends object>(
  initialState: TState
): Store<TState>;
export function createStore<TState extends object>(
  initializerOrState: StateCreator<TState> | TState
): Store<TState> {
  if (typeof initializerOrState === "function") {
    return createStoreFromCreator(initializerOrState);
  }

  return createStoreFromState(initializerOrState);
}

function createStoreFromState<TState extends object>(
  initialState: TState
): Store<TState> {
  let state = initialState;
  const listeners = new Set<Listener<TState>>();
  const storeRef = {};

  function getState(): TState {
    return state;
  }

  function setState(updater: StateUpdater<TState>): void {
    const partialState =
      typeof updater === "function" ? updater(state) : updater;

    if (!hasStateChanged(state, partialState)) {
      return;
    }

    const prevState = state;

    state = {
      ...state,
      ...partialState,
    };

    notifyListeners(storeRef, listeners, getState, prevState);
  }

  function subscribe(listener: Listener<TState>): () => void {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getState,
    setState,
    subscribe,
  };
}

function createStoreFromCreator<TState extends object>(
  creator: StateCreator<TState>
): Store<TState> {
  const stateHolder: { state: TState | undefined } = { state: undefined };
  const listeners = new Set<Listener<TState>>();
  const storeRef = {};

  function getState(): TState {
    if (stateHolder.state === undefined) {
      throw new Error("Store state accessed before initialization");
    }

    return stateHolder.state;
  }

  function getForCreator(): TState {
    if (stateHolder.state === undefined) {
      throw new Error(
        "get() called before initialization; call set() first or return state from the creator"
      );
    }

    return stateHolder.state;
  }

  function setState(updater: StateUpdater<TState>): void {
    const current = stateHolder.state;

    if (current === undefined) {
      if (typeof updater === "function") {
        throw new Error(
          "Functional updater cannot be used before initial state is set during creation"
        );
      }

      stateHolder.state = { ...updater } as TState;
      return;
    }

    const partialState =
      typeof updater === "function" ? updater(current) : updater;

    if (!hasStateChanged(current, partialState)) {
      return;
    }

    const prevState = current;

    stateHolder.state = {
      ...current,
      ...partialState,
    };

    notifyListeners(storeRef, listeners, getState, prevState);
  }

  const returned = creator(setState, getForCreator);

  stateHolder.state =
    stateHolder.state !== undefined
      ? { ...stateHolder.state, ...returned }
      : returned;

  function subscribe(listener: Listener<TState>): () => void {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  }

  return {
    getState,
    setState,
    subscribe,
  };
}
