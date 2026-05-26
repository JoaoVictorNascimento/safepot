import { create, type UseBoundStore } from "../api/create";
import type { StateCreator, StateUpdater } from "../core/createStore";
import { setupComputed, type ComputedConfig } from "./computed";
import {
  asyncActionWithLatest,
  createInitialAsyncState,
  type AsyncActionStore,
} from "./asyncAction";
import { setupEffects, type EffectConfig } from "./effects";
import { combineSliceMap, type SliceCreator } from "./slices";

export type DefineStoreConfig<TState extends object> = {
  slices?: Record<string, SliceCreator<object>>;
  state?: StateCreator<TState>;
  computed?: Record<string, ComputedConfig<TState>>;
  effects?: Record<string, EffectConfig<TState>>;
  actions?: Record<
    string,
    (
      set: (updater: StateUpdater<TState>) => void,
      get: () => TState
    ) => (...args: never[]) => Promise<unknown>
  >;
};

/**
 * Creates an enterprise store with slices, computed values, effects, and async actions.
 *
 * @example
 * const useAppStore = defineStore({
 *   slices: { auth: authSlice, cart: cartSlice },
 *   computed: {
 *     fullName: {
 *       deps: (s) => [s.auth.firstName, s.auth.lastName],
 *       compute: (s) => `${s.auth.firstName} ${s.auth.lastName}`,
 *     },
 *   },
 * });
 */
export function defineStore<TState extends object & AsyncActionStore>(
  config: DefineStoreConfig<TState>
): UseBoundStore<TState> {
  const baseCreator: StateCreator<TState> = (set, get) => {
    const base = {
      _async: createInitialAsyncState(),
      _computed: {} as Record<string, unknown>,
      ...(config.state ? config.state(set, get) : {}),
    };

    const sliceState = config.slices
      ? combineSliceMap(config.slices)(set as never, get as never)
      : {};

    const actionFns: Record<string, unknown> = {};

    if (config.actions) {
      for (const [key, factory] of Object.entries(config.actions)) {
        actionFns[key] = asyncActionWithLatest(
          factory(set, get) as (...args: never[]) => Promise<unknown>,
          { key }
        )(set as never, get as never);
      }
    }

    return {
      ...base,
      ...sliceState,
      ...actionFns,
    } as unknown as TState;
  };

  const store = create(baseCreator) as UseBoundStore<TState>;

  if (config.computed) {
    setupComputed(
      store as UseBoundStore<TState & { _computed: Record<string, unknown> }>,
      config.computed
    );
  }

  if (config.effects) {
    setupEffects(store, config.effects);
  }

  return store;
}
