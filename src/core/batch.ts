type PendingNotification = {
  prevState: unknown;
  notify: () => void;
};

let batchDepth = 0;
const pendingByStore = new WeakMap<object, PendingNotification>();
const pendingStores = new Set<object>();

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

  const existing = pendingByStore.get(storeRef) as
    | PendingNotification
    | undefined;

  if (!existing) {
    pendingByStore.set(storeRef, {
      prevState,
      notify: createNotify(prevState),
    });
    pendingStores.add(storeRef);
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
  for (const storeRef of pendingStores) {
    const entry = pendingByStore.get(storeRef);

    if (entry) {
      entry.notify();
    }
  }

  pendingStores.clear();
}
