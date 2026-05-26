import type { UseBoundStore } from "../api/create";
import { DependencyGraph } from "./dependencyGraph";

export type EffectConfig<TState extends object> = {
  deps: (state: TState) => unknown[];
  run: (
    get: () => TState,
    set: UseBoundStore<TState>["setState"]
  ) => void | Promise<void>;
  teardown?: () => void;
  fireImmediately?: boolean;
};

const teardowns = new Map<string, () => void>();

export function setupEffects<TState extends object>(
  store: UseBoundStore<TState>,
  effects: Record<string, EffectConfig<TState>>
): () => void {
  const graph = new DependencyGraph();

  for (const [effectId, config] of Object.entries(effects)) {
    const depNodeId = `__effect_deps__${effectId}`;

    graph.register({
      id: depNodeId,
      deps: [],
      run: () => {},
    });

    graph.register({
      id: effectId,
      deps: [depNodeId],
      run: () => {
        const previousTeardown = teardowns.get(effectId);

        if (previousTeardown) {
          previousTeardown();
          teardowns.delete(effectId);
        }

        void Promise.resolve(config.run(store.getState, store.setState)).then(
          () => {
            if (config.teardown) {
              teardowns.set(effectId, config.teardown);
            }
          }
        );
      },
    });
  }

  const getDepValues = (nodeId: string, state: TState): unknown[] => {
    if (nodeId.startsWith("__effect_deps__")) {
      const effectId = nodeId.replace("__effect_deps__", "");
      const config = effects[effectId];

      return config ? config.deps(state) : [];
    }

    const config = effects[nodeId];

    return config ? config.deps(state) : [];
  };

  return graph.subscribeToStore(
    store.subscribe,
    (nodeId, state) => getDepValues(nodeId, state),
    {
      fireImmediately: Object.values(effects).some((e) => e.fireImmediately),
      getInitialState: store.getState,
    }
  );
}
