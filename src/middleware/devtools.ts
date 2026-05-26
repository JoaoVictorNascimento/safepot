import type { StateUpdater } from "../core/createStore";
import type { UseBoundStore } from "../api/create";
import { wrapStore } from "./wrapStore";

export type DevtoolsOptions = {
  /** Store name shown in Redux DevTools */
  name?: string;
  enabled?: boolean;
};

type DevtoolsConnection = {
  init: (state: unknown) => void;
  send: (action: { type: string; payload?: unknown }, state: unknown) => void;
  unsubscribe?: () => void;
};

type DevtoolsExtension = {
  connect: (options: { name?: string }) => DevtoolsConnection;
};

function getDevtoolsExtension(): DevtoolsExtension | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  const extension = (
    window as Window & {
      __REDUX_DEVTOOLS_EXTENSION__?: DevtoolsExtension;
    }
  ).__REDUX_DEVTOOLS_EXTENSION__;

  return extension;
}

function isDevtoolsEnabled(options?: DevtoolsOptions): boolean {
  if (options?.enabled === false) {
    return false;
  }

  return getDevtoolsExtension() !== undefined;
}

/**
 * Sends state updates to Redux DevTools Extension (MVP: log only, no replay).
 *
 * @example devtools(create(() => ({ count: 0 })), { name: "CounterStore" })
 */
export function devtools<TState extends object>(
  store: UseBoundStore<TState>,
  options?: DevtoolsOptions
): UseBoundStore<TState> {
  if (!isDevtoolsEnabled(options)) {
    return store;
  }

  const extension = getDevtoolsExtension()!;
  const connection = extension.connect({ name: options?.name ?? "Safepot" });
  const actionType = options?.name ? `${options.name}/setState` : "setState";

  connection.init(store.getState());

  return wrapStore(store, {
    setState: (updater: StateUpdater<TState>) => {
      const prevState = store.getState();
      store.setState(updater);
      const nextState = store.getState();

      if (!Object.is(prevState, nextState)) {
        connection.send(
          { type: actionType, payload: { prevState, nextState } },
          nextState
        );
      }
    },
  });
}
