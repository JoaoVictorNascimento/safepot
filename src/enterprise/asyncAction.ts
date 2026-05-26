import { batch } from "../core/createStore";
import type { StateUpdater } from "../core/createStore";

export type AsyncStatus = "idle" | "loading" | "success" | "error";

export type AsyncState<TData> = {
  status: AsyncStatus;
  data: TData | null;
  error: unknown | null;
};

export type AsyncActionStore = {
  _async: Record<string, AsyncState<unknown>>;
};

export function createInitialAsyncState(): AsyncActionStore["_async"] {
  return {};
}

let asyncActionRunCounter = 0;

export function asyncAction<TArgs extends unknown[], TData>(
  fn: (...args: TArgs) => Promise<TData>,
  options: { key: string }
): (
  set: (updater: StateUpdater<AsyncActionStore & object>) => void,
  get: () => AsyncActionStore & object
) => (...args: TArgs) => Promise<TData | null> {
  return asyncActionWithLatest(fn, options);
}

export function asyncActionWithLatest<TArgs extends unknown[], TData>(
  fn: (...args: TArgs) => Promise<TData>,
  options: { key: string }
): (
  set: (updater: StateUpdater<AsyncActionStore & object>) => void,
  get: () => AsyncActionStore & object
) => (...args: TArgs) => Promise<TData | null> {
  const key = options.key;

  return (set, _get) => {
    const runIdRef = { current: 0 };

    return async (...args: TArgs) => {
      const runId = ++asyncActionRunCounter;
      runIdRef.current = runId;

      batch(() => {
        set((state) => ({
          _async: {
            ...state._async,
            [key]: { status: "loading", data: null, error: null },
          },
        }));
      });

      try {
        const data = await fn(...args);

        if (runIdRef.current !== runId) {
          return null;
        }

        batch(() => {
          set((state) => ({
            _async: {
              ...state._async,
              [key]: { status: "success", data, error: null },
            },
          }));
        });

        return data;
      } catch (error) {
        if (runIdRef.current !== runId) {
          return null;
        }

        batch(() => {
          set((state) => ({
            _async: {
              ...state._async,
              [key]: { status: "error", data: null, error },
            },
          }));
        });

        return null;
      }
    };
  };
}
