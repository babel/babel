/** Maps each package to the packages (from the same map) it depends on */
export type DependencyGraph = Map<string, string[]>;

/** Returns a message for each dependency cycle */
export function checkCycles(graph: DependencyGraph): string[] {
  const cycles: string[] = [];
  const stack: string[] = [];
  const visited = new Set<string>();

  function visit(name: string) {
    const index = stack.indexOf(name);
    if (index !== -1) {
      const cycle = [...stack.slice(index), name];
      cycles.push(`Dependency cycle detected: ${cycle.join(" -> ")}`);
      return;
    }
    if (visited.has(name)) return;
    visited.add(name);

    stack.push(name);
    for (const dep of graph.get(name) ?? []) visit(dep);
    stack.pop();
  }

  for (const name of graph.keys()) visit(name);
  return cycles;
}

/** Sorts the packages so that each one comes after its dependencies */
export function sortTopologically(graph: DependencyGraph): string[] {
  const sorted: string[] = [];
  const visited = new Set<string>();

  function visit(name: string) {
    if (visited.has(name)) return;
    visited.add(name);
    for (const dep of graph.get(name) ?? []) visit(dep);
    sorted.push(name);
  }

  for (const name of graph.keys()) visit(name);
  return sorted;
}
