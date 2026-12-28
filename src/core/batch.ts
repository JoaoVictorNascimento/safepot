type PendingNotification = {
  prevState: unknown;
  notify: () => void;
};

let batchDepth = 0;
let pendingByStore = new Map<object, PendingNotification>();

export function getBatchDepth(): number {
  return batchDepth;
}

export function scheduleNotification<TState extends object>(
  storeRef: object,
  prevState: TState,
  createNotify: (batchPrevState: TState) => () => void
): void {
  if (batchDepth === 0) {
    createNotify(prevState)();
    return;
  }

  const existing = pendingByStore.get(storeRef);

  if (!existing) {
    pendingByStore.set(storeRef, {
      prevState,
      notify: createNotify(prevState),
    });
    return;
  }

  existing.notify = createNotify(existing.prevState as TState);
}

export function batch(fn: () => void): void {
  batchDepth++;

  try {
    fn();
  } finally {
    batchDepth--;

    if (batchDepth === 0) {
      flushPendingNotifications();
    }
  }
}

function flushPendingNotifications(): void {
  if (pendingByStore.size === 0) return;

  // A listener can start another batch while this one is being delivered.
  const pending = pendingByStore;
  pendingByStore = new Map();

  let failed = false;
  let firstError: unknown;
  for (const entry of pending.values()) {
    try {
      entry.notify();
    } catch (error) {
      if (!failed) {
        failed = true;
        firstError = error;
      }
    }
  }

  if (failed) throw firstError;
}
