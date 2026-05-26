import { CircularDependencyError } from "./errors";

export type DependencyNode = {
  id: string;
  deps: string[];
  run: () => void | Promise<void>;
};

function shallowEqualDeps(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) {
    return false;
  }

  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }

  return true;
}

export class DependencyGraph {
  private nodes = new Map<string, DependencyNode>();
  private sortedIds: string[] = [];
  private lastDepValues = new Map<string, unknown[]>();

  register(node: DependencyNode): void {
    if (this.nodes.has(node.id)) {
      throw new Error(`Dependency node "${node.id}" is already registered`);
    }

    this.nodes.set(node.id, node);
    this.sortedIds = [];
    this.validateAndSort();
  }

  private validateAndSort(): void {
    const ids = [...this.nodes.keys()];
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const sorted: string[] = [];
    const path: string[] = [];

    const visit = (id: string): void => {
      if (visited.has(id)) {
        return;
      }

      if (visiting.has(id)) {
        const cycleStart = path.indexOf(id);
        throw new CircularDependencyError(path.slice(cycleStart));
      }

      visiting.add(id);
      path.push(id);

      const node = this.nodes.get(id)!;

      for (const dep of node.deps) {
        if (!this.nodes.has(dep)) {
          continue;
        }

        visit(dep);
      }

      visiting.delete(id);
      path.pop();
      visited.add(id);
      sorted.push(id);
    };

    for (const id of ids) {
      visit(id);
    }

    this.sortedIds = sorted;
  }

  getTopologicalOrder(): string[] {
    return [...this.sortedIds];
  }

  evaluateDepValues(
    getDepValues: (nodeId: string) => unknown[]
  ): Map<string, unknown[]> {
    const result = new Map<string, unknown[]>();

    for (const id of this.sortedIds) {
      result.set(id, getDepValues(id));
    }

    return result;
  }

  runChanged(
    getDepValues: (nodeId: string) => unknown[],
    options?: { fireAll?: boolean }
  ): void {
    const changed: string[] = [];

    for (const id of this.sortedIds) {
      const values = getDepValues(id);
      const previous = this.lastDepValues.get(id);

      if (
        options?.fireAll ||
        previous === undefined ||
        !shallowEqualDeps(previous, values)
      ) {
        changed.push(id);
        this.lastDepValues.set(id, values);
      }
    }

    const changedSet = new Set(changed);

    for (const id of this.sortedIds) {
      const node = this.nodes.get(id)!;
      const shouldRun = changedSet.has(id) || node.deps.some((dep) => changedSet.has(dep));

      if (shouldRun) {
        void node.run();
      }
    }
  }

  subscribeToStore<TState extends object>(
    subscribe: (listener: (state: TState, prevState: TState) => void) => () => void,
    getDepValues: (nodeId: string, state: TState) => unknown[],
    options?: { fireImmediately?: boolean; getInitialState?: () => TState }
  ): () => void {
    if (options?.fireImmediately && options.getInitialState) {
      const initial = options.getInitialState();

      for (const id of this.sortedIds) {
        this.lastDepValues.set(id, getDepValues(id, initial));
      }

      this.runChanged((nodeId) => getDepValues(nodeId, initial), {
        fireAll: true,
      });
    }

    return subscribe((state, _prevState) => {
      this.runChanged((nodeId) => getDepValues(nodeId, state));
    });
  }
}
