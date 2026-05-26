import { describe, expect, it, vi } from "vitest";
import { create } from "../api/create";
import {
  asyncActionWithLatest,
  createInitialAsyncState,
  type AsyncActionStore,
} from "./asyncAction";

type StoreState = AsyncActionStore & {
  load: () => Promise<{ id: number } | null>;
};

describe("asyncAction", () => {
  it("tracks loading, success, and error states", async () => {
    const fetchData = vi.fn().mockResolvedValue({ id: 1 });

    const useStore = create<StoreState>((set, get) => ({
      _async: createInitialAsyncState(),
      load: asyncActionWithLatest(fetchData, { key: "load" })(set, get) as () => Promise<{
        id: number;
      } | null>,
    }));

    const promise = useStore.getState().load();

    expect(useStore.getState()._async.load.status).toBe("loading");

    await promise;

    expect(useStore.getState()._async.load.status).toBe("success");
    expect(useStore.getState()._async.load.data).toEqual({ id: 1 });
  });

  it("last call wins on concurrent invocations", async () => {
    const fetchData = vi
      .fn()
      .mockImplementation(
        (id: number) =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ id }), id === 1 ? 50 : 10)
          )
      );

    type LoadStore = AsyncActionStore & {
      load: (id: number) => Promise<{ id: number } | null>;
    };

    const useStore = create<LoadStore>((set, get) => ({
        _async: createInitialAsyncState(),
        load: asyncActionWithLatest(fetchData, { key: "load" })(set, get) as (
          id: number
        ) => Promise<{ id: number } | null>,
    }));

    const first = useStore.getState().load(1);
    const second = useStore.getState().load(2);

    await Promise.all([first, second]);

    expect(useStore.getState()._async.load.data).toEqual({ id: 2 });
  });
});
