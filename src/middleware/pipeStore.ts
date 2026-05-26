import type { UseBoundStore } from "../api/create";
import type { StoreEnhancer } from "./types";

type EnhancerInput<TState extends object> =
  | StoreEnhancer<TState>
  | [StoreEnhancer<TState>, ...unknown[]];

function applyEnhancer<TState extends object>(
  store: UseBoundStore<TState>,
  input: EnhancerInput<TState>
): UseBoundStore<TState> {
  if (Array.isArray(input)) {
    const [enhancer] = input;
    return enhancer(store);
  }

  return input(store);
}

/**
 * Applies enhancers left-to-right on a bound store.
 *
 * Equivalent to manual nesting with inner enhancers closest to `create`:
 * `pipeStore(create(init), logger, (s) => persist(s, { name: "x" }))`
 * ≈ `persist(logger(create(init)), { name: "x" })`
 */
export function pipeStore<TState extends object>(
  store: UseBoundStore<TState>,
  ...enhancers: EnhancerInput<TState>[]
): UseBoundStore<TState> {
  return enhancers.reduce(
    (current, enhancer) => applyEnhancer(current, enhancer),
    store
  );
}
