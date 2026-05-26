import type { StorageAdapter } from "./types";

export function createMemoryStorage(): StorageAdapter & {
  clear: () => void;
} {
  const data = new Map<string, string>();

  return {
    getItem: (name) => data.get(name) ?? null,
    setItem: (name, value) => {
      data.set(name, value);
    },
    removeItem: (name) => {
      data.delete(name);
    },
    clear: () => {
      data.clear();
    },
  };
}

export function createJSONStorage(
  storage: StorageAdapter = getDefaultStorage()
): StorageAdapter {
  return storage;
}

export function getDefaultStorage(): StorageAdapter {
  if (typeof localStorage !== "undefined") {
    return localStorage;
  }

  return createMemoryStorage();
}
