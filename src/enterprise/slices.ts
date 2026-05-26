import type { StateCreator } from "../core/createStore";

export type SliceCreator<TSlice extends object> = StateCreator<TSlice> & {
  readonly __sliceBrand?: TSlice;
};

export function createSlice<TSlice extends object>(
  creator: StateCreator<TSlice>
): SliceCreator<TSlice> {
  return creator as SliceCreator<TSlice>;
}

type SliceCreatorsTuple = readonly [
  SliceCreator<object>,
  ...SliceCreator<object>[]
];

type InferSlice<T> = T extends SliceCreator<infer S> ? S : never;

type CombineSlicesState<T extends SliceCreatorsTuple> = T extends readonly [
  infer Head,
  ...infer Tail
]
  ? Head extends SliceCreator<object>
    ? Tail extends SliceCreatorsTuple
      ? InferSlice<Head> & CombineSlicesState<Tail>
      : InferSlice<Head>
    : object
  : object;

export function combineSlices<T extends SliceCreatorsTuple>(
  ...slices: T
): StateCreator<CombineSlicesState<T>> {
  return ((set, get) => {
    const combined = {} as CombineSlicesState<T>;

    for (const slice of slices) {
      Object.assign(combined, slice(set, get));
    }

    return combined;
  }) as StateCreator<CombineSlicesState<T>>;
}

export function combineSliceMap<
  TMap extends Record<string, SliceCreator<object>>,
>(sliceMap: TMap): StateCreator<{
  [K in keyof TMap]: TMap[K] extends SliceCreator<infer S> ? S : never;
}> {
  const slices = Object.values(sliceMap);

  return ((set, get) => {
    const combined = {} as {
      [K in keyof TMap]: TMap[K] extends SliceCreator<infer S> ? S : never;
    };

    for (const slice of slices) {
      Object.assign(combined, slice(set, get));
    }

    return combined;
  }) as StateCreator<{
    [K in keyof TMap]: TMap[K] extends SliceCreator<infer S> ? S : never;
  }>;
}
