import { describe, expect, it, vi } from "vitest";
import { CircularDependencyError } from "./errors";
import { DependencyGraph } from "./dependencyGraph";

describe("DependencyGraph", () => {
  it("detects circular dependencies", () => {
    const graph = new DependencyGraph();

    graph.register({ id: "A", deps: ["B"], run: () => {} });

    expect(() =>
      graph.register({ id: "B", deps: ["A"], run: () => {} })
    ).toThrow(CircularDependencyError);
  });

  it("sorts nodes topologically", () => {
    const graph = new DependencyGraph();
    const order: string[] = [];

    graph.register({
      id: "C",
      deps: ["B"],
      run: () => {
        order.push("C");
      },
    });

    graph.register({
      id: "B",
      deps: ["A"],
      run: () => {
        order.push("B");
      },
    });

    graph.register({
      id: "A",
      deps: [],
      run: () => {
        order.push("A");
      },
    });

    expect(graph.getTopologicalOrder()).toEqual(["A", "B", "C"]);

    graph.runChanged(() => [], { fireAll: true });

    expect(order).toEqual(["A", "B", "C"]);
  });

  it("runs only downstream nodes when deps change", () => {
    const graph = new DependencyGraph();
    const runs: string[] = [];
    let userId = 1;

    graph.register({
      id: "fetchUser",
      deps: ["userId"],
      run: () => {
        runs.push("fetchUser");
      },
    });

    graph.register({
      id: "userId",
      deps: [],
      run: () => {
        runs.push("userId");
      },
    });

    graph.runChanged(
      (id) => (id === "userId" ? [userId] : [userId]),
      { fireAll: true }
    );

    runs.length = 0;
    userId = 2;

    graph.runChanged((id) => (id === "userId" ? [userId] : [userId]));

    expect(runs).toContain("fetchUser");
  });

  it("does not run when deps are shallow-equal", () => {
    const graph = new DependencyGraph();
    const run = vi.fn();

    graph.register({ id: "effect", deps: [], run });

    graph.runChanged(() => [1], { fireAll: true });
    graph.runChanged(() => [1]);

    expect(run).toHaveBeenCalledTimes(1);
  });
});
