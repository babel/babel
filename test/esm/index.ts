/* eslint-disable */

import assert from "node:assert";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, it } from "node:test";

const require = createRequire(import.meta.url);

describe("@babel/runtime", () => {
  it("it should throw on unknown helpers", () =>
    assert.rejects(
      async () => import("@babel/runtime/helpers/unknown-helper"),
      {
        name: "Error",
        code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
      }
    ));
  it("it should not throw on helpers importing internal helpers", () =>
    assert.doesNotReject(
      async () => import("@babel/runtime/helpers/wrapNativeSuper"),
      Error
    ));
});

describe("@babel/runtime-corejs3", () => {
  it("it should throw on unknown helpers", () =>
    assert.rejects(
      async () => import("@babel/runtime-corejs3/helpers/unknown-helper"),
      {
        name: "Error",
        code: "ERR_PACKAGE_PATH_NOT_EXPORTED",
      }
    ));
  it("it should not throw on helpers importing internal helpers", () =>
    assert.doesNotReject(
      async () => import("@babel/runtime-corejs3/helpers/wrapNativeSuper"),
      Error
    ));
});

describe("all packages", () => {
  it("ESM packages can be required", () => {
    const packagesDir = path.join(import.meta.dirname, "../../packages");
    const packages = readdirSync(packagesDir)
      .filter(name => name.startsWith("babel") && name !== "babel-register")
      .map(name => path.join(packagesDir, name))
      // Packages without an entry point, such as CLIs and @babel/runtime,
      // only expose bins or subpaths.
      .filter(dir => require(path.join(dir, "package.json")).main);

    assert.notEqual(packages.length, 0);
    for (const pkg of packages) {
      require(pkg);
    }
  });
});
