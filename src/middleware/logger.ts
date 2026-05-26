import type { StateUpdater } from "../core/createStore";
import type { UseBoundStore } from "../api/create";
import { wrapStore } from "./wrapStore";

export type LoggerOptions = {
  /** Log prefix. Default: `[Safepot]` */
  prefix?: string;
  /** When false, logging is disabled. Default: true in non-production */
  enabled?: boolean;
  /** Optional label for this store */
  name?: string;
};

function isLoggingEnabled(options?: LoggerOptions): boolean {
  if (options?.enabled !== undefined) {
    return options.enabled;
  }

  const nodeEnv = (
    globalThis as { process?: { env?: { NODE_ENV?: string } } }
  ).process?.env?.NODE_ENV;

  return nodeEnv !== "production";
}

/**
 * Logs state transitions on each successful setState.
 *
 * @example logger(create(() => ({ count: 0 })))
 */
export function logger<TState extends object>(
  store: UseBoundStore<TState>,
  options?: LoggerOptions
): UseBoundStore<TState> {
  if (!isLoggingEnabled(options)) {
    return store;
  }

  const prefix = options?.prefix ?? "[Safepot]";
  const label = options?.name ? ` ${options.name}` : "";

  return wrapStore(store, {
    setState: (updater: StateUpdater<TState>) => {
      const prevState = store.getState();
      store.setState(updater);
      const nextState = store.getState();

      if (!Object.is(prevState, nextState)) {
        console.log(`${prefix}${label}`, { prevState, nextState });
      }
    },
  });
}
