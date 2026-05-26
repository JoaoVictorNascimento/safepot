import { create } from "../dist/index.mjs";

const useStore = create(() => ({
  count: 0,
  increment: () => useStore.setState({ count: useStore.getState().count + 1 }),
}));

if (useStore.getState().count !== 0) {
  throw new Error("ESM smoke: expected initial count 0");
}

useStore.setState({ count: 1 });

if (useStore.getState().count !== 1) {
  throw new Error("ESM smoke: expected count 1 after setState");
}

let notified = false;
const unsubscribe = useStore.subscribe((state) => {
  if (state.count === 2) {
    notified = true;
  }
});

useStore.setState({ count: 2 });
unsubscribe();

if (!notified) {
  throw new Error("ESM smoke: subscribe did not fire");
}

console.log("ESM smoke test passed");
