import { parse } from "@babel/parser";

import traverse from "../../lib/index.js";

function getPath(code) {
  const ast = parse(code, {
    plugins: [
      ["decorators", { version: "2023-11", decoratorsBeforeExport: true }],
      "decoratorAutoAccessors",
      ["pipelineOperator", { proposal: "hack", topicToken: "%" }],
      "throwExpressions",
    ],
  });
  let path;
  traverse(ast, {
    Program: function (_path) {
      path = _path;
      _path.stop();
    },
  });
  return path;
}

describe("isPure() returns true", () => {
  it.each([
    "class C { [0]() {} }",
    "class C extends class {} {}",
    "class C { static accessor x = 1; accessor y = f() }",
    "class C { #x = f(); static #y }",
    "class C { static target = new.target }",
    "class X { get foo() { return 1 } set foo(v) {} }",
    "class C { static #p = #p in C }",
  ])(`NodePath(%p).get("body.0").isPure() should be true`, input => {
    const path = getPath(input).get("body.0");
    expect(path.node).toBeTruthy();
    expect(path.isPure()).toBe(true);
  });

  it.each([
    "({ x: 1, foo() { return 1 } })",
    "String.raw`foo`",
    `"a" + "b"`,
    `[function () {}]`,
    `[,]`,
    `-1 || void 0`,
    `null ?? (true && false)`,
    `this`,
    `-1n`,
    `~1`,
    `undefined`,
    `[NaN, -Infinity]`,
    // They throw, but have no side effects
    `+1n`,
    `"a" in "b"`,
    `1 instanceof 2`,
    `(throw 1)`,
  ])(`NodePath(%p).get("body.0.expression").isPure() should be true`, input => {
    const path = getPath(input).get("body.0.expression");
    expect(path.node).toBeTruthy();
    expect(path.isPure()).toBe(true);
  });

  it.each(["let a = 1; `${a}`", `let a = 1; a |> % + %`])(
    `NodePath(%p).get("body.1.expression").isPure() should be true`,
    input => {
      const path = getPath(input).get("body.1.expression");
      expect(path.node).toBeTruthy();
      expect(path.isPure()).toBe(true);
    },
  );
});

describe("isPure() returns false", () => {
  it.each([
    "@dec() class X {}",
    "@dec class C {}; function dec () {}",
    "class C { @dec foo() {} }",
    "class C { @dec foo }",
    "class C { @dec accessor foo = 1 }",
    "class C { static {} }",
    "class C extends class { [f()] } {}",
  ])(`NodePath(%p).get("body.0").isPure() should be false`, input => {
    const path = getPath(input).get("body.0");
    expect(path.node).toBeTruthy();
    expect(path.isPure()).toBe(false);
  });

  it.each([
    "`${a}`",
    "tagged`foo`",
    "delete 1",
    "(0, x)",
    "(0, void undefined)",
    "globalThis",
  ])(
    `NodePath(%p).get("body.0.expression").isPure() should be false`,
    input => {
      const path = getPath(input).get("body.0.expression");
      expect(path.node).toBeTruthy();
      expect(path.isPure()).toBe(false);
    },
  );

  it.each(["let a = 1; `${a++}`"])(
    `NodePath(%p).get("body.1.expression").isPure() should be false`,
    input => {
      const path = getPath(input).get("body.1.expression");
      expect(path.node).toBeTruthy();
      expect(path.isPure()).toBe(false);
    },
  );
});

describe("isPure(constantsOnly: true) returns false", () => {
  it.each(["x", "1 + x", "({ [x]: 0 })", "(class { static x = x })"])(
    `NodePath(%p).get("body.0.expression").isPure(/* constantsOnly */true) should be false`,
    input => {
      const path = getPath(input).get("body.0.expression");
      expect(path.node).toBeTruthy();
      expect(path.isPure(true)).toBe(false);
    },
  );
});
