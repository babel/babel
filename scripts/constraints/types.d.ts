// The subset of the Yarn constraints API
// (https://yarnpkg.com/api/modules/yarnpkg_types.Yarn.Constraints) that
// scripts/constraints/index.ts implements.

export type DependencyType =
  "dependencies" | "devDependencies" | "peerDependencies";

export interface Workspace {
  /** Path relative to the repository root, "." for the root project */
  cwd: string;
  /** The package name, or null if it has none */
  ident: string | null;
  /** The raw content of package.json */
  manifest: any;
  pkg: {
    ident: string | null;
    version: string | null;
    peerDependencies: Map<string, string>;
  };
  /**
   * Requires the field at `path` (e.g. `exports['./package.json']`) to be
   * equal to `value`.
   */
  set(path: string, value: unknown): void;
  /** Requires the field at `path` to be missing */
  unset(path: string): void;
  /** Reports an error that can't be fixed automatically */
  error(message: string): void;
}

export interface Dependency {
  workspace: Workspace;
  ident: string;
  range: string;
  type: DependencyType;
  /** Requires the dependency to use `range` */
  update(range: string): void;
  /** Requires the dependency to be removed */
  delete(): void;
  /** Reports an error that can't be fixed automatically */
  error(message: string): void;
}

export interface WorkspaceFilter {
  cwd?: string;
  ident?: string | null;
}

export interface DependencyFilter {
  workspace?: Workspace;
  ident?: string;
  type?: DependencyType;
}

export interface Context {
  Repo: {
    workspace(filter?: WorkspaceFilter): Workspace | null;
    workspaces(filter?: WorkspaceFilter): Workspace[];
    dependency(filter?: DependencyFilter): Dependency | null;
    dependencies(filter?: DependencyFilter): Dependency[];
  };
}

export interface Config {
  constraints(context: Context): void | Promise<void>;
}
