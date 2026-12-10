// @ts-check
/// <reference lib="es2015" types="node" />

// Rules checked by `pnpm constraints`, and applied by `pnpm constraints --fix`.
// See scripts/constraints/types.d.ts for the API.

/**
 * @typedef {import("./scripts/constraints/types.d.ts").Context} Context
 * */

const babel7plugins_babel8core = new Set(
  require("./test/babel-7-8-compat/data.json")["babel7plugins-babel8core"]
);

/**
 * Enforces that all workspaces depend on other workspaces using `workspace:^`
 * @param {Context} context
 */
function enforceWorkspaceDependencies({ Repo }) {
  for (const dependency of Repo.dependencies()) {
    if (
      dependency.type === "dependencies" ||
      dependency.type === "devDependencies"
    ) {
      if (/^workspace:(?!\^$)/.test(dependency.range)) {
        dependency.update("workspace:^");
      }
    }
  }
}

/**
 * @param {Context} context
 */
function enforcePackageInfo({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    const info = {
      license: "MIT",
      repository: {
        type: "git",
        url: "https://github.com/babel/babel.git",
        directory: workspace.cwd,
      },
      publishConfig: {
        access: "public",
      },
      author: "The Babel Team (https://babel.dev/team)",
    };

    for (const key of Object.keys(info)) {
      if (workspace.manifest.private) {
        workspace.unset(key);
      } else {
        workspace.set(key, info[key]);
      }
    }
  }
}

/**
 * Enforces the engines.node field for all workspaces
 * @param {Context} context
 */
function enforceEnginesNodeForPublicUnsetForPrivate({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (
      workspace.manifest.private ||
      workspace.ident?.startsWith("@babel/runtime")
    ) {
      workspace.unset("engines.node");
    } else {
      workspace.set("engines.node", "^22.18.0 || >=24.11.0");
    }
  }
}

/**
 * Enforces the main and types field to start with ./
 * @param {Context} context
 */
function enforceMainAndTypes({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    const { main: currentMain, types: currentTypes } = workspace.manifest;
    if (currentMain && !currentMain.startsWith("./")) {
      workspace.set("main", "./" + currentMain);
    }
    if (currentTypes && !currentTypes?.startsWith("./")) {
      workspace.set("types", "./" + currentTypes);
    }
  }
}

/**
 * Enforces the type field to be set
 * @param {Context} context
 */
function enforceType({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (!workspace.manifest.private && workspace.manifest.type !== "commonjs") {
      workspace.set("type", "module");
    }
  }
}

/**
 * Enforces that dependencies used by multiple packages use a catalog range,
 * instead of a plain semver range.
 * This includes the root package: the pnpm linker doesn't hoist dependencies,
 * so it declares its own copies of the dependencies that root scripts and the
 * generated `dts/` folder use, which must match the versions of the workspaces.
 * @param {Context} context
 */
function enforceDependenciesCatalog({ Repo }) {
  const packageDependencies = Repo.dependencies().filter(
    dependency =>
      // Ignore peerDependencies, since changing them is a breaking change
      dependency.type !== "peerDependencies" &&
      // Allow link/workspace dependencies to be used as-is, without the catalog
      !(
        dependency.range.startsWith("workspace:") ||
        dependency.range.startsWith("catalog:") ||
        dependency.range.startsWith("link:")
      ) &&
      // internal packages often have old dependencies for testing, dont require
      // a catalog for them.
      !dependency.workspace.ident?.startsWith("@babel-internal/")
  );

  const workspacesByDep = new Map();
  for (const dependency of packageDependencies) {
    let workspaces = workspacesByDep.get(dependency.ident);
    if (!workspaces) {
      workspaces = new Set();
      workspacesByDep.set(dependency.ident, workspaces);
    }
    workspaces.add(dependency.workspace.ident);
  }

  for (const dependency of packageDependencies) {
    const workspaces = workspacesByDep.get(dependency.ident);
    if (workspaces.size < 2) {
      continue;
    }

    if (
      dependency.range.startsWith("workspace:") ||
      dependency.range.startsWith("catalog:") ||
      dependency.range.startsWith("link:")
    ) {
      continue;
    }

    dependency.error(
      `"${dependency.ident}" is used by multiple packages (${[...workspaces].join(", ")}).` +
        ` Dependencies used by multiple packages must use a catalog: add it to pnpm-workspace.yaml.`
    );
  }
}

/**
 * Enforces that a dependency doesn't appear in both `dependencies` and `devDependencies`
 * @param {Context} context
 */
function enforceNoDualTypeDependencies({ Repo }) {
  for (const dependency of Repo.dependencies({ type: "devDependencies" })) {
    const otherDependency = Repo.dependency({
      workspace: dependency.workspace,
      ident: dependency.ident,
      type: "dependencies",
    });
    if (
      otherDependency !== null &&
      !otherDependency.range.includes("condition:")
    ) {
      dependency.delete();
    }
  }
}

/**
 * Enforces that @babel/helper-* must not depend on @babel/traverse, @babel/template, @babel/types if they peer-depend on @babel/core
 * @param {Context} context
 */
function enforceBabelHelperBabelDeps({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (workspace.ident?.startsWith("@babel/helper-")) {
      if (workspace.pkg.peerDependencies.has("@babel/core")) {
        workspace.unset("dependencies['@babel/template']");
        workspace.unset("dependencies['@babel/types']");
        // TODO: Consider re-enforcing this in Babel 8
        // workspace.unset("dependencies['@babel/traverse']");
      }
    }
  }
}

/**
 * Enforces that @babel/core must not be in dependency for most packages
 * @param {Context} context
 */
function enforceBabelCoreNotInDeps({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (
      workspace.pkg.peerDependencies.has("@babel/core") &&
      !workspace.manifest.dependencies?.["@babel/core"]
    ) {
      workspace.set("devDependencies['@babel/core']", "workspace:^");
    }
    if (
      workspace.ident !== null &&
      [
        "@babel/eslint-shared-fixtures",
        "@babel/eslint-tests",
        "@babel/helper-transform-fixture-test-runner",
        // only used for TS types
        "@babel/standalone",
      ].includes(workspace.ident)
    ) {
      continue;
    }
    workspace.unset("dependencies['@babel/core']");
  }
}

/**
 * Enforces `exports` to be consistent, and ensures that `./package.json` is always exported for public packages.
 * Also enforces `types` is unset in favor of the `exports` field for type exports.
 * @param {Context} context
 */
function enforceExportsAndTypes({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (workspace.manifest.private) continue;
    // Exclude packages with more complex `exports`
    const packageName = workspace.pkg.ident;
    if (
      [
        "@babel/compat-data", // JSON library
        "@babel/helper-globals", // JSON library
        "@babel/standalone", // No index.js entry point
        "@babel/node", // cli
        "@babel/build-external-helpers", // cli
        "@babel/cli", // cli
      ].includes(packageName) ||
      packageName.startsWith("@babel/runtime")
    ) {
      workspace.set("exports['./package.json']", "./package.json");
      continue;
    } else if (
      [
        "@babel/helper-plugin-test-runner", // Custom exports["."].esm
        "@babel/plugin-transform-react-jsx", // Extra entry points
        "@babel/code-frame", // Custom exports["."].browser
      ].includes(packageName)
    ) {
      workspace.set("exports['.'].default", "./lib/index.js");
      workspace.set("exports['.'].types", "./lib/index.d.ts");
      workspace.set("exports['./package.json']", "./package.json");
      workspace.unset("types");
      continue;
    }

    workspace.set("exports", {
      ".": {
        types: "./lib/index.d.ts",
        default: "./lib/index.js",
      },
      "./package.json": "./package.json",
    });
    workspace.unset("types");
  }
}

/**
 * Enforces the @babel/core version for compatibility with Babel 7 and 8
 * @param {Context} context
 * @param {string} version
 */
function enforceBabelCoreVersionFor78Compat({ Repo }, version) {
  for (const workspace of Repo.workspaces()) {
    if (workspace.cwd === ".") {
      workspace.set("devDependencies['@babel/core']", version);
    } else if (
      workspace.ident === "@babel/helper-transform-fixture-test-runner"
    ) {
      workspace.set("dependencies['@babel/core']", version);
    } else if (
      workspace.ident &&
      babel7plugins_babel8core.has(workspace.ident.replace("@babel/", "babel-"))
    ) {
      workspace.set("devDependencies['@babel/core']", version);
    }
  }
}

function enforceBabelPeerDependencyVersion({ Repo }) {
  for (const workspace of Repo.workspaces()) {
    if (workspace.pkg.peerDependencies.has("@babel/core")) {
      workspace.set("peerDependencies['@babel/core']", "^8.0.0");
    }
    if (workspace.pkg.peerDependencies.has("@babel/eslint-parser")) {
      workspace.set("peerDependencies['@babel/eslint-parser']", "^8.0.0");
    }
  }
}

/**
 * @type {import("./scripts/constraints/types.d.ts").Config}
 */
module.exports = {
  constraints: async ctx => {
    enforceWorkspaceDependencies(ctx);
    enforcePackageInfo(ctx);
    enforceEnginesNodeForPublicUnsetForPrivate(ctx);
    enforceMainAndTypes(ctx);
    enforceType(ctx);
    enforceExportsAndTypes(ctx);
    enforceDependenciesCatalog(ctx);
    enforceNoDualTypeDependencies(ctx);
    enforceBabelHelperBabelDeps(ctx);
    if (process.env.BABEL_CORE_DEV_DEP_VERSION) {
      enforceBabelCoreVersionFor78Compat(
        ctx,
        process.env.BABEL_CORE_DEV_DEP_VERSION
      );
    } else {
      enforceBabelCoreNotInDeps(ctx);
    }
    enforceBabelPeerDependencyVersion(ctx);
  },
};
