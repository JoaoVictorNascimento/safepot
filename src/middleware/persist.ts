import type { StateUpdater } from "../core/createStore";
import type { UseBoundStore } from "../api/create";
import type { StorageAdapter } from "./types";
import { createJSONStorage, getDefaultStorage } from "./storage";
import { wrapStore } from "./wrapStore";

export type PersistOptions<TState extends object> = {
  /** Storage key */
  name: string;
  storage?: StorageAdapter;
  /** Pick state fields to persist. Default: omit function values */
  partialize?: (state: TState) => Partial<TState>;
  /** Schema version for migrations (stored in payload) */
  version?: number;
};

type PersistedPayload = {
  state: unknown;
  version?: number;
};

function defaultPartialize<TState extends object>(
  state: TState
): Partial<TState> {
  const partial = {} as Partial<TState>;

  for (const key of Object.keys(state) as Array<keyof TState>) {
    if (typeof state[key] !== "function") {
      partial[key] = state[key];
    }
  }

  return partial;
}

function readPersistedState<TState extends object>(
  storage: StorageAdapter,
  name: string,
  version?: number
): Partial<TState> | null {
  const raw = storage.getItem(name);

  if (raw === null || raw === undefined) {
    return null;
  }

  if (typeof raw !== "string") {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as PersistedPayload | Partial<TState>;

    if (parsed && typeof parsed === "object" && "state" in parsed) {
      const payload = parsed as PersistedPayload;

      if (version !== undefined && payload.version !== version) {
        return null;
      }

      return payload.state as Partial<TState>;
    }

    return parsed as Partial<TState>;
  } catch {
    return null;
  }
}

function writePersistedState<TState extends object>(
  storage: StorageAdapter,
  name: string,
  state: TState,
  options: PersistOptions<TState>
): void {
  const partialize = options.partialize ?? defaultPartialize;
  const partial = partialize(state);
  const payload: PersistedPayload = {
    state: partial,
    ...(options.version !== undefined ? { version: options.version } : {}),
  };

  storage.setItem(name, JSON.stringify(payload));
}

/**
 * Persists serializable state to storage and hydrates on creation.
 *
 * @example persist(create(() => ({ count: 0 })), { name: "counter" })
 * @example persist(logger(create(() => ({ count: 0 }))), { name: "counter" })
 */
export function persist<TState extends object>(
  store: UseBoundStore<TState>,
  options: PersistOptions<TState>
): UseBoundStore<TState> {
  const storage = createJSONStorage(options.storage ?? getDefaultStorage());
  const persisted = readPersistedState<TState>(
    storage,
    options.name,
    options.version
  );

  if (persisted !== null) {
    store.setState(persisted);
  }

  return wrapStore(store, {
    setState: (updater: StateUpdater<TState>) => {
      store.setState(updater);
      writePersistedState(storage, options.name, store.getState(), options);
    },
  });
}
