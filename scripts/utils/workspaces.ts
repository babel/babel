import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

// This module is loaded by .pnpmfile.mjs, before the dependencies are
// installed: it must only import Node.js modules.

export const repoRoot = path.resolve(import.meta.dirname, "../..");

/**
 * The file, arguments and `shell` option to run a command with execFile.
 * pnpm and npm are .cmd shims on Windows, which can only run in a shell: there,
 * pass the command as a single string, with the arguments quoted.
 */
export function toCommand(file: string, args: string[]) {
  if (process.platform !== "win32" || file === "git") {
    return { file, args, shell: false };
  }
  const quote = (arg: string) =>
    /[\s"&|<>^()%!]/.test(arg) ? `"${arg.replaceAll('"', '""')}"` : arg;
  return { file: [file, ...args].map(quote).join(" "), args: [], shell: true };
}

export function pnpm(args: string[], cwd = repoRoot) {
  const cmd = toCommand("pnpm", args);
  return execFileSync(cmd.file, cmd.args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    shell: cmd.shell,
  });
}

export interface WorkspaceInfo {
  name: string | null;
  version: string | null;
  private: boolean;
  /** Absolute path */
  dir: string;
  /** Relative to the repository root, with `/` separators. "." for the root */
  cwd: string;
}

/**
 * Lists the workspace projects of the repository (or of the workspace that
 * contains `root`), including the root one, sorted by path.
 */
export function listWorkspaces(root = repoRoot): WorkspaceInfo[] {
  const projects: { path: string }[] = JSON.parse(
    pnpm(["ls", "--recursive", "--depth=-1", "--json"], root)
  );

  return projects
    .map(({ path: dir }) => {
      const manifest = JSON.parse(
        readFileSync(path.join(dir, "package.json"), "utf8")
      );
      return {
        name: manifest.name ?? null,
        version: manifest.version ?? null,
        private: !!manifest.private,
        dir,
        cwd: path.relative(root, dir).replaceAll("\\", "/") || ".",
      };
    })
    .sort((a, b) => (a.cwd < b.cwd ? -1 : a.cwd > b.cwd ? 1 : 0));
}
