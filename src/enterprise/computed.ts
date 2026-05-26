import { batch } from "../core/createStore";
import type { UseBoundStore } from "../api/create";

export type ComputedConfig<TState extends object, TValue = unknown> = {
  deps: (state: TState) => unknown[];
  compute: (state: TState) => TValue;
};

function shallowEqualDeps(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) {
    return false;
  }

  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }

  return true;
}

export function setupComputed<TState extends object>(
  store: UseBoundStore<TState & { _computed: Record<string, unknown> }>,
  computedMap: Record<string, ComputedConfig<TState>>
): () => void {
  const lastDeps = new Map<string, unknown[]>();

  const recompute = (state: TState) => {
    const updates: Record<string, unknown> = {};
    let hasUpdates = false;

    for (const [key, config] of Object.entries(computedMap)) {
      const depValues = config.deps(state);
      const previous = lastDeps.get(key);

      if (previous === undefined || !shallowEqualDeps(previous, depValues)) {
        lastDeps.set(key, depValues);
        updates[key] = config.compute(state);
        hasUpdates = true;
      }
    }

    if (!hasUpdates) {
      return;
    }

    batch(() => {
      store.setState({
        _computed: {
          ...store.getState()._computed,
          ...updates,
        },
      } as Partial<TState & { _computed: Record<string, unknown> }>);
    });
  };

  recompute(store.getState());

  return store.subscribe((state) => {
    recompute(state as TState);
  });
}
