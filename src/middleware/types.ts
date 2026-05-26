import type { UseBoundStore } from "../api/create";

export type StoreEnhancer<TState extends object> = (
  store: UseBoundStore<TState>
) => UseBoundStore<TState>;

export type StorageAdapter = {
  getItem: (name: string) => string | null;
  setItem: (name: string, value: string) => void;
  removeItem: (name: string) => void;
};
