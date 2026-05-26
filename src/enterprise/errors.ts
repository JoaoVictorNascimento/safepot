export class CircularDependencyError extends Error {
  constructor(cycle: string[]) {
    super(
      `Circular dependency detected: ${cycle.join(" → ")} → ${cycle[0]}`
    );
    this.name = "CircularDependencyError";
  }
}
