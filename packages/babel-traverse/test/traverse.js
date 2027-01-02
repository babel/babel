import { parse } from "@babel/parser";
import * as t from "@babel/types";
import { describeNoCITGM } from "$repo-utils";

import traverse from "../lib/index.js";

import { callFromAtBabelPackage } from "./helpers/@babel/fake-babel-package/index.js";

describe("traverse", function () {
  const code = `
    var foo = "bar";
    this.test = "wow";
  `;
  const ast = parse(code);
  const program = ast.program;
  const body = program.body;

  it("traverse replace", function () {
    const replacement = {
      type: "StringLiteral",
      value: "foo",
    };
    const ast2 = JSON.parse(JSON.stringify(program));

    traverse(ast2, {
      enter: function (path) {
        if (path.node.type === "ThisExpression") path.replaceWith(replacement);
      },
    });

    expect(ast2.body[1].expression.left.object).toBe(replacement);
  });

  it("traverse", function () {
    const expected = [
      body[0],
      body[0].declarations[0],
      body[0].declarations[0].id,
      body[0].declarations[0].init,
      body[1],
      body[1].expression,
      body[1].expression.left,
      body[1].expression.left.object,
      body[1].expression.left.property,
      body[1].expression.right,
    ];

    const actual = [];

    traverse(program, {
      enter: function (path) {
        actual.push(path.node);
      },
    });

    expect(actual).toEqual(expected);
  });

  it("traverse falsy parent", function () {
    traverse(null, {
      enter: function () {
        throw new Error("should not be ran");
      },
    });
  });

  it("traverse denylistTypes", function () {
    const expected = [
      body[0],
      body[0].declarations[0],
      body[0].declarations[0].id,
      body[0].declarations[0].init,
      body[1],
      body[1].expression,
      body[1].expression.right,
    ];

    const actual = [];

    traverse(program, {
      denylist: ["MemberExpression"],
      enter: function (path) {
        actual.push(path.node);
      },
    });

    expect(actual).toEqual(expected);
  });

  it("reads denylist and shouldSkip again when options are reused", function () {
    const ast = parse("a + b;");
    let names;
    const opts = {
      denylist: ["BinaryExpression"],
      Identifier(path) {
        names.push(path.node.name);
      },
    };
    const run = () => {
      names = [];
      traverse(ast, opts);
      return names;
    };
    expect(run()).toEqual([]);
    opts.denylist = [];
    expect(run()).toEqual(["a", "b"]);
    opts.shouldSkip = path => path.node.name === "a";
    expect(run()).toEqual(["b"]);
  });

  it("calls shouldSkip with the options as this", function () {
    const names = [];
    const opts = {
      shouldSkip(path) {
        return this === opts && path.isIdentifier({ name: "a" });
      },
      Identifier(path) {
        names.push(path.node.name);
      },
    };
    traverse(parse("a; b;"), opts);
    expect(names).toEqual(["b"]);
  });

  it("hasType", function () {
    expect(traverse.hasType(ast, "ThisExpression")).toBeTruthy();
    expect(
      traverse.hasType(ast, "ThisExpression", ["AssignmentExpression"]),
    ).toBeFalsy();

    expect(traverse.hasType(ast, "ThisExpression")).toBeTruthy();
    expect(traverse.hasType(ast, "Program")).toBeTruthy();

    expect(
      traverse.hasType(ast, "ThisExpression", ["MemberExpression"]),
    ).toBeFalsy();
    expect(traverse.hasType(ast, "ThisExpression", ["Program"])).toBeFalsy();

    expect(traverse.hasType(ast, "ArrowFunctionExpression")).toBeFalsy();
  });

  it("clearCache", function () {
    const paths = [];
    const scopes = [];
    traverse(ast, {
      enter(path) {
        scopes.push(path.scope);
        paths.push(path);
        path.stop();
      },
    });

    traverse.cache.clear();

    const paths2 = [];
    const scopes2 = [];
    traverse(ast, {
      enter(path) {
        scopes2.push(path.scope);
        paths2.push(path);
        path.stop();
      },
    });

    scopes2.forEach(function (_, i) {
      expect(scopes[i]).not.toBe(scopes2[i]);
      expect(paths[i]).not.toBe(paths2[i]);
    });
  });

  it("clearPath", function () {
    const paths = [];
    traverse(ast, {
      enter(path) {
        paths.push(path);
      },
    });

    traverse.cache.clearPath();

    const paths2 = [];
    traverse(ast, {
      enter(path) {
        paths2.push(path);
      },
    });

    paths2.forEach(function (p, i) {
      expect(p).not.toBe(paths[i]);
    });
  });

  it("clearScope", function () {
    const scopes = [];
    traverse(ast, {
      enter(path) {
        scopes.push(path.scope);
        path.stop();
      },
    });

    traverse.cache.clearScope();

    const scopes2 = [];
    traverse(ast, {
      enter(path) {
        scopes2.push(path.scope);
        path.stop();
      },
    });

    scopes2.forEach(function (p, i) {
      expect(p).not.toBe(scopes[i]);
    });
  });

  it("crawls again a scope deleted from the cache", function () {
    const ast = parse("function f(a) {}");
    let fn;
    traverse(ast, {
      FunctionDeclaration(path) {
        fn = path;
      },
    });
    expect(traverse.cache.scope.get(fn.node)).toBe(fn.scope);
    fn.get("params.0").replaceWith(t.identifier("b"));
    traverse.cache.scope.delete(fn.node);

    let bindings;
    traverse(ast, {
      FunctionDeclaration(path) {
        bindings = Object.keys(path.scope.bindings);
      },
    });
    expect(bindings).toEqual(["b"]);
  });

  describe("path cache", function () {
    function getProgram(code) {
      let programPath;
      traverse(parse(code), {
        Program(path) {
          programPath = path;
        },
      });
      return programPath;
    }

    it("reuses the paths of many children", function () {
      const program = getProgram("a; b; c; d; e;");
      const paths = program.get("body");
      expect(program.get("body")).toEqual(paths);
      paths.forEach((path, i) => {
        expect(program.get(`body.${i}`)).toBe(path);
      });
    });

    it("updates the keys of all the siblings", function () {
      const program = getProgram("a; b; c; d; e;");
      const paths = program.get("body");
      paths[0].insertBefore(t.expressionStatement(t.identifier("z")));
      expect(paths.map(path => path.key)).toEqual([1, 2, 3, 4, 5]);
      paths[1].remove();
      expect(paths.filter(p => !p.removed).map(path => path.key)).toEqual([
        1, 2, 3, 4,
      ]);
      expect(program.get("body").slice(1)).toEqual(
        paths.filter(p => !p.removed),
      );
    });

    it("supports the deprecated cache maps", function () {
      const program = getProgram("a; b; c;");
      const [a, b] = program.get("body");
      const paths = traverse.cache.getOrCreateCachedPaths(
        program.node,
        program,
      );
      expect(paths.get(a.node)).toBe(a);
      expect(traverse.cache.getCachedPaths(a)).toBe(paths);

      paths.delete(b.node);
      const newB = program.get("body.1");
      expect(newB).not.toBe(b);
      expect(paths.get(newB.node)).toBe(newB);
      expect(program.get("body.0")).toBe(a);

      a.insertBefore(t.expressionStatement(t.identifier("z")));
      expect(a.key).toBe(1);
      expect(newB.key).toBe(2);
    });

    it("lists the cached paths in their creation order", function () {
      const program = getProgram("a; b; c; d;");
      const first = program.get("body.0");
      const paths = traverse.cache.getCachedPaths(first);
      expect(Array.from(paths.values(), p => p.key)).toEqual([0, 1, 2, 3]);
      first.remove();
      expect(traverse.cache.getCachedPaths(first)).toBe(paths);
    });

    it("keeps the path of a replaced child", function () {
      const program = getProgram("a; b; c; d; e;");
      const paths = program.get("body");
      for (const path of paths) {
        path.replaceWith(t.expressionStatement(t.identifier("z")));
      }
      expect(program.get("body")).toEqual(paths);
    });
  });

  it("path.contexts is the live context stack", function () {
    let stack, sameDuringVisit;
    traverse(parse("x;"), {
      Identifier(path) {
        stack = path.contexts;
        sameDuringVisit = stack === path.contexts;
        expect(stack).toEqual([path.context]);
      },
    });
    expect(sameDuringVisit).toBe(true);
    expect(stack).toEqual([]);
  });

  it("path.state and path.opts follow the context once assigned", function () {
    const ast = parse("x;");
    const visitor = {
      Identifier(path, state) {
        seen.push([path.state === state, path.opts.Identifier !== undefined]);
        if (state.assign) {
          path.state = "assigned";
          path.opts = "assigned";
          seen.push([path.state, path.opts]);
        }
      },
    };
    const seen = [];
    traverse(ast, visitor, undefined, { assign: true });
    traverse(ast, visitor, undefined, {});
    expect(seen).toEqual([
      [true, true],
      ["assigned", "assigned"],
      [true, true],
    ]);
  });

  it("path.type keeps the type of the node when the path was set up", function () {
    const ast = parse("class A {}");
    let type;
    traverse(ast, {
      ClassDeclaration(path) {
        t.toExpression(path.node);
        type = path.type;
      },
    });
    expect(type).toBe("ClassDeclaration");
  });

  it("path.data and path.skipKeys are null until set", function () {
    const ast = parse("x;");
    const seen = [];
    traverse(ast, {
      ExpressionStatement(path) {
        seen.push(path.data, path.skipKeys);
        path.setData("a", 1);
        path.skipKey("expression");
        seen.push(path.getData("a"), path.skipKeys);
      },
      Identifier() {
        seen.push("visited");
      },
    });
    traverse(ast, {
      ExpressionStatement(path) {
        seen.push(path.getData("a"), path.skipKeys);
      },
    });
    expect(seen).toEqual([null, null, 1, { expression: true }, 1, {}]);
  });

  describe("path.skip()", function () {
    it("replaced paths can be skipped", function () {
      const ast = parse("id");

      let skipped;
      traverse(ast, {
        noScope: true,
        Identifier(path) {
          path.replaceWith(t.numericLiteral(0));
          path.skip();
          skipped = true;
        },
        NumericLiteral() {
          skipped = false;
        },
      });

      expect(skipped).toBe(true);
    });

    // Skipped: see the comment in the `NodePath.requeue` method.
    // eslint-disable-next-line jest/no-disabled-tests
    it.skip("skipped and requeued paths should be visited", function () {
      const ast = parse("id");

      let visited = false;
      traverse(ast, {
        noScope: true,
        Identifier(path) {
          path.replaceWith(t.numericLiteral(0));
          path.skip();
          path.requeue();
        },
        NumericLiteral() {
          visited = true;
        },
      });

      expect(visited).toBe(true);
    });
  });
  describe("path.traverse()", () => {
    it("should preserve traversal context after enter hook is executed", () => {
      const ast = parse("{;}");
      // The test initiates a sub-traverse from program. When the `enter` hook of BlockStatement
      // is called, the unshiftContainer will change the traversal context of the BlockStatement
      // to the one of Program which has an EmptyStatement visitor. If the traversal context
      // is not restored after the `enter` hook is executed, the `EmptyStatement` visitor will
      // be run twice: one in the sub-traverse and the other in the top level traverse.
      let emptyStatementVisitedCounter = 0;
      traverse(ast, {
        noScope: true,
        Program(path) {
          path.traverse({
            noScope: true,
            BlockStatement: {
              enter(path) {
                path.parentPath.unshiftContainer("body", [t.numericLiteral(0)]);
              },
            },
          });
        },
        EmptyStatement() {
          ++emptyStatementVisitedCounter;
        },
      });
      expect(emptyStatementVisitedCounter).toBe(1);
    });
    it("should preserve traversal context after visitor is executed", () => {
      const ast = parse("{;}");
      // The test initiates a sub-traverse from program. During the BlockStatement is traversed,
      // the EmptyStatement visitor will be called and the unshiftContainer will change the
      // traversal context of the BlockStatement to that of Program which has an EmptyStatement
      // visitor. If the traversal context is not restored after `enter` hook is executed,
      // the `BlockStatement:exit` visitor will be run twice: one in the sub-traverse and the other
      // in the top level traverse.
      let blockStatementVisitedCounter = 0;
      traverse(ast, {
        noScope: true,
        Program(path) {
          path.traverse({
            noScope: true,
            EmptyStatement: {
              enter(path) {
                path.parentPath.parentPath.unshiftContainer("body", [
                  t.numericLiteral(0),
                ]);
              },
            },
          });
        },
        BlockStatement: {
          exit() {
            ++blockStatementVisitedCounter;
          },
        },
      });
      expect(blockStatementVisitedCounter).toBe(1);
    });
    it("regression - #12570", () => {
      const logs = [];

      const ast = parse(
        `
          import { Foo } from './Foo'
          import { Bar } from './Bar'
        `,
        { sourceType: "module" },
      );
      traverse(ast, {
        Program(path) {
          path.traverse({
            ImportDeclaration: {
              enter(path) {
                logs.push(["ENTER", path.node.source.value]);
                if (path.node.source.value === "./Bar") {
                  path.parentPath.get(path.listKey);
                }
              },
              exit(path) {
                logs.push(["EXIT", path.node.source.value]);
              },
            },
          });
        },
      });

      expect(logs).toEqual([
        ["ENTER", "./Foo"],
        ["EXIT", "./Foo"],
        ["ENTER", "./Bar"],
        ["EXIT", "./Bar"],
      ]);
    });
    it("should preserve the context for those nodes that are not visited in sub-traversal", () => {
      const code = `{ var first; function second() {} }`;
      const ast = parse(code);
      let contextLevel;
      traverse(
        ast,
        {
          enter(path) {
            if (path.isFunctionDeclaration()) {
              path.parentPath.traverse(
                {
                  enter(path) {
                    if (path.isFunctionDeclaration()) {
                      path.parentPath.traverse(
                        {
                          enter(path) {
                            if (path.isVariableDeclaration()) path.stop();
                          },
                        },
                        { level: 3 },
                      );
                      // the function declaration path should have state.level as 2
                      // as it is defined within level 2 traversal and the node is
                      // not visited in the next sub-traversal
                      contextLevel = path.state.level;
                    }
                  },
                },
                { level: 2 },
              );
            }
          },
        },
        undefined,
        { level: 1 },
      );
      expect(contextLevel).toBe(2);
    });

    it("regression - #17563", () => {
      const ast = parse("const a = 1;");
      traverse(ast, {
        noScope: true,
        Identifier() {},
      });

      let result;

      traverse(ast, {
        Identifier(path) {
          result = path.scope.hasOwnBinding("a");
        },
      });

      expect(result).toBe(true);
    });

    it("#11350: this.hub should not be undefined while traversing a program or file", function () {
      const ast = parse("try {} catch (e) {}");
      traverse(ast, {
        enter(path) {
          expect(
            path.hub.buildError(path.node, "This should work"),
          ).toStrictEqual(TypeError("This should work"));
          // otherwise, this throws '"Cannot read properties of undefined (reading 'buildError')"'
          expect(path.getPathLocation()).toBe("program");
          path.stop();
        },
      });
    });

    it("traverse no parent path", function () {
      const code = `
        var foo = {
            "files": []
        }
      `;
      const ast = parse(code);
      let result;
      traverse(ast, {
        ObjectProperty(path) {
          traverse(path.node, {
            noScope: true,
            ArrayExpression(path) {
              result = path.node;
            },
          });
        },
      });

      expect(ast.program.body[0].declarations[0].init.properties[0].value).toBe(
        result,
      );
    });

    it("#18121: `replaceWith` in `Visitor#exit` should not stop traversal", function () {
      const ast = parse("const a = 1;");
      const log = [];
      traverse(ast.program, {
        exit(path) {
          log.push(path.getPathLocation());
          if (path.type === "Identifier" && path.node.name === "a") {
            path.replaceWith(t.identifier("b"));
          }
        },
      });
      expect(log).toMatchInlineSnapshot(`
        [
          "body[0].declarations[0].id",
          "body[0].declarations[0].id",
          "body[0].declarations[0].init",
          "body[0].declarations[0]",
          "body[0]",
        ]
      `);
    });
  });
  describe("path.stop()", () => {
    it("should stop the traversal when a grand child is stopped", () => {
      const ast = parse("f;g;");

      let visitedCounter = 0;
      traverse(ast, {
        noScope: true,
        Identifier(path) {
          visitedCounter += 1;
          path.stop();
        },
      });

      expect(visitedCounter).toBe(1);
    });

    it("can be reverted in the exit listener of the parent whose child is stopped", () => {
      const ast = parse("f;g;");

      let visitedCounter = 0;
      traverse(ast, {
        noScope: true,
        Identifier(path) {
          visitedCounter += 1;
          path.stop();
        },
        ExpressionStatement: {
          exit(path) {
            path.shouldStop = false;
            path.shouldSkip = false;
          },
        },
      });

      expect(visitedCounter).toBe(2);
    });

    it("should not affect root traversal", () => {
      const ast = parse("f;g;");

      let visitedCounter = 0;
      let programShouldStop;
      traverse(ast, {
        noScope: true,
        Program(path) {
          path.traverse({
            noScope: true,
            Identifier(path) {
              visitedCounter += 1;
              path.stop();
            },
          });
          programShouldStop = path.shouldStop;
        },
      });

      expect(visitedCounter).toBe(1);
      expect(programShouldStop).toBe(false);
    });
  });
  describe("traverse.explode", () => {
    // These tests fail if the monorepo is in a folder named `@babel`, due to
    // https://github.com/babel/babel/blob/24106296d4e80ff2c7cb7f956bab66aa819b2c35/packages/babel-types/src/utils/deprecationWarning.ts#L40
    // This happens, for example, in nodejs/citgm.
    describeNoCITGM("deprecated types and aliases", () => {
      beforeAll(() => {
        jest.spyOn(console, "warn").mockImplementation(() => {});
      });
      afterEach(() => {
        console.warn.mockClear();
      });
      afterAll(() => {
        console.warn.mockRestore();
      });
      it("should warn for deprecated node types", function testFn1() {
        const visitNumericLiteral = () => {};
        const visitor = {
          NumberLiteral: visitNumericLiteral,
        };
        traverse.explode(visitor);
        expect(console.warn).toHaveBeenCalledWith(
          expect.stringMatching(
            /Visitor `NumberLiteral` has been deprecated, please migrate to `NumericLiteral`[^]+at.+testFn1/,
          ),
        );
        expect(visitor).toHaveProperty("NumericLiteral.enter", [
          visitNumericLiteral,
        ]);
      });

      it("should warn for deprecated aliases", function testFn2() {
        const visitImportOrExportDeclaration = () => {};
        const visitor = {
          ModuleDeclaration: visitImportOrExportDeclaration,
        };
        traverse.explode(visitor);
        expect(console.warn).toHaveBeenCalledWith(
          expect.stringMatching(
            /Visitor `ModuleDeclaration` has been deprecated, please migrate to `ImportOrExportDeclaration`[^]+at.+testFn2/,
          ),
        );
        expect(visitor).toHaveProperty("ImportDeclaration.enter", [
          visitImportOrExportDeclaration,
        ]);
      });

      it("should not warn deprecations if usage comes from a @babel/* package", () => {
        const visitImportOrExportDeclaration = () => {};
        const visitor = {
          ModuleDeclaration: visitImportOrExportDeclaration,
        };
        callFromAtBabelPackage(traverse.explode, visitor);
        expect(console.warn).not.toHaveBeenCalled();
        expect(visitor).toHaveProperty("ImportDeclaration.enter", [
          visitImportOrExportDeclaration,
        ]);
      });
    });
  });
});
