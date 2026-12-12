import {
  findOptionalChainRoot,
  transformOptionalChain,
  willPathCastToBoolean,
} from "../lib/index.js";
import { parseSync, transformSync, traverse, types as t } from "@babel/core";

function getPath(input, parserOpts) {
  let targetPath;
  traverse(
    parseSync(input, {
      parserOpts,
      filename: "example.js",
      configFile: false,
    }),
    {
      OptionalMemberExpression(path) {
        targetPath = path;
        path.stop();
      },
      noScope: true,
    },
  );
  return targetPath;
}

describe("willPathCastToBoolean", () => {
  const positiveCases = [
    "if(a?.b) {}",
    "while(a?.b) {}",
    "a?.b ? 0 : 1",
    "for(;a?.b;);",
    "while(a?.b);",
    "do {} while (a?.b)",
    "!a?.b",
    "if(a && a?.b) {}",
    "if(a?.b && a) {}",
    "while(a || a?.b) {}",
    "while(a?.b || a) {}",
    "for(; a ?? a?.b ;);",
    "do {} while (0, a?.b)",
    "(a?.b, 0)",
    "!(a && ( b || ( c ?? ( a?.b && d ) ) ) )",

    // parenthesized
    "!((a?.b), 0)",
    "((a?.b)) ? 0 : 1",
    "while( (a || ((a?.b) && c) ) );",
  ];

  const negativeCases = [
    "() => a?.b",
    "for(; a?.b ?? a;);",
    "a?.b && a",
    "a && a?.b",
    "() => a?.b || a",
    "() => a || a?.b",
    "a?.b()",
    "a = a?.b && null",

    // parenthesized
    "(a?.b)",
  ];

  describe("default parser options", () => {
    test.each(positiveCases)(
      "willPathCastToBoolean(a?.b in %p) should return true",
      input => {
        expect(willPathCastToBoolean(getPath(input))).toBe(true);
      },
    );
    test.each(negativeCases)(
      "willPathCastToBoolean(a?.b in %p) should return false",
      input => {
        expect(willPathCastToBoolean(getPath(input))).toBe(false);
      },
    );
  });

  describe("createParenthesizedExpressions", () => {
    test.each(positiveCases)(
      "willPathCastToBoolean(a?.b in %p with { createParenthesizedExpressions: true }) should return true",
      input => {
        const parserOpts = { createParenthesizedExpressions: true };
        expect(willPathCastToBoolean(getPath(input, parserOpts))).toBe(true);
      },
    );
    test.each(negativeCases)(
      "willPathCastToBoolean(a?.b in %p with { createParenthesizedExpressions: true }) should return false",
      input => {
        const parserOpts = { createParenthesizedExpressions: true };
        expect(willPathCastToBoolean(getPath(input, parserOpts))).toBe(false);
      },
    );
  });
});

function getChainPaths(input, parserOpts) {
  const paths = [];
  traverse(
    parseSync(input, {
      parserOpts,
      filename: "example.js",
      configFile: false,
    }),
    {
      "OptionalMemberExpression|OptionalCallExpression"(path) {
        paths.push(path);
      },
      noScope: true,
    },
  );
  return paths;
}

describe("findOptionalChainRoot", () => {
  // [input, index of the chain path to start from, index of the root]
  // The chain paths are in traversal order: the outermost one comes first.
  const cases = [
    ["a?.b.c.d", 2, 0],
    ["a?.b?.().c", 2, 0],
    ["(a?.b).c", 0, 0],
    ["(a?.b)?.c", 1, 0],
    ["(a?.b as T)?.c", 1, 0],
    ["(a?.b!)?.c", 1, 0],
    ["x?.[a?.b].c", 2, 2],
    ["x?.(a?.b).c", 2, 2],
    ["(a?.b)()", 0, 0],
    ["new (a?.b)()", 0, 0],
  ];

  test.each(cases)(
    "findOptionalChainRoot(%p, chain #%p) should be chain #%p",
    (input, index, expected) => {
      const parserOpts = { plugins: ["typescript"] };
      const paths = getChainPaths(input, parserOpts);
      expect(findOptionalChainRoot(paths[index])).toBe(paths[expected]);
    },
  );

  test.each(cases)(
    "findOptionalChainRoot(%p, chain #%p) should be chain #%p with { createParenthesizedExpressions: true }",
    (input, index, expected) => {
      const parserOpts = {
        plugins: ["typescript"],
        createParenthesizedExpressions: true,
      };
      const paths = getChainPaths(input, parserOpts);
      expect(findOptionalChainRoot(paths[index])).toBe(paths[expected]);
    },
  );
});

describe("transformOptionalChain", () => {
  function transform(input, getOptions, assumptions) {
    return transformSync(input, {
      filename: "example.js",
      configFile: false,
      babelrc: false,
      plugins: [
        {
          visitor: {
            "OptionalMemberExpression|OptionalCallExpression"(path) {
              transformOptionalChain(
                path,
                { noDocumentAll: true, pureGetters: false, ...assumptions },
                getOptions?.(path),
              );
            },
          },
        },
      ],
    }).code;
  }

  test("transforms the whole chain from any of its links", () => {
    const code = transformSync("function f(a) { a?.b.c.d; }", {
      filename: "example.js",
      configFile: false,
      babelrc: false,
      plugins: [
        {
          visitor: {
            // The innermost `a?.b` link is visited last, and all the links
            // are transformed at once when it is visited.
            OptionalMemberExpression: {
              exit(path) {
                expect(
                  transformOptionalChain(path, {
                    noDocumentAll: true,
                    pureGetters: false,
                  }),
                ).toBe(true);
                // The links are converted in place
                expect(path.isOptionalMemberExpression()).toBe(false);
                path.stop();
              },
            },
          },
        },
      ],
    }).code;
    expect(code).toMatchInlineSnapshot(`
      "function f(a) {
        a == null || a.b.c.d;
      }"
    `);
  });

  test("returns false for chains without ?.", () => {
    const ast = parseSync("a.b", { filename: "example.js", configFile: false });
    let result;
    traverse(ast, {
      MemberExpression(path) {
        // Build a malformed OptionalMemberExpression without `optional: true`
        path.node.type = "OptionalMemberExpression";
        path.node.optional = false;
        result = transformOptionalChain(path, {
          noDocumentAll: true,
          pureGetters: false,
        });
        path.stop();
      },
      noScope: true,
    });
    expect(result).toBe(false);
    expect(ast.program.body[0].expression.type).toBe(
      "OptionalMemberExpression",
    );
  });

  test("supports a custom replacementPath", () => {
    // Simulate a caller lowering `a?.b` as the callee of a node that is not
    // part of the chain, like a partial application `a?.b~()`.
    expect(
      transform("function f(a) { g(a?.b); }", path => ({
        replacementPath: path.parentPath,
      })),
    ).toMatchInlineSnapshot(`
      "function f(a) {
        a == null || g(a.b);
      }"
    `);
    expect(
      transform("function f(a) { if (g(a?.b)) {} }", path => ({
        replacementPath: path.parentPath,
      })),
    ).toMatchInlineSnapshot(`
      "function f(a) {
        if (a != null && g(a.b)) {}
      }"
    `);
  });

  test("supports a custom ifNullish", () => {
    expect(
      transform("function f(a) { return a?.b; }", () => ({
        ifNullish: t.nullLiteral(),
      })),
    ).toMatchInlineSnapshot(`
      "function f(a) {
        return a == null ? null : a.b;
      }"
    `);
  });

  test("supports onlyNearestOptional", () => {
    // Lower the chain only once, for the link whose property is `name`
    function transformLink(input, name) {
      return transformSync(input, {
        filename: "example.js",
        configFile: false,
        babelrc: false,
        plugins: [
          {
            visitor: {
              OptionalMemberExpression(path) {
                if (path.node.property.name !== name) return;
                transformOptionalChain(
                  path,
                  { noDocumentAll: true, pureGetters: false },
                  { onlyNearestOptional: true },
                );
              },
            },
          },
        ],
      }).code;
    }

    // The `?.`s below the nearest one and above `c` are kept
    expect(transformLink("function f(a) { return a?.b?.c.d?.e; }", "c"))
      .toMatchInlineSnapshot(`
      "function f(a) {
        var _a$b;
        return (_a$b = a?.b) == null ? void 0 : _a$b.c.d?.e;
      }"
    `);
    // The callee of the nearest `?.()` is kept, and is called with its object
    // as `this`
    expect(transformLink("function f(a) { return a?.b?.().c; }", "c"))
      .toMatchInlineSnapshot(`
      "function f(a) {
        var _a$b;
        return (_a$b = a?.b) == null ? void 0 : _a$b.call(a).c;
      }"
    `);
    // A `?.()` above is kept, and is still called with `this`
    expect(transformLink("function f(a) { return a?.b.c?.(); }", "c"))
      .toMatchInlineSnapshot(`
      "function f(a) {
        return a == null ? void 0 : a.b.c?.();
      }"
    `);
    // The callee of the nearest `?.()` is a member that depends on the `?.`
    // below it, so that `?.` is lowered too
    expect(transformLink("function f(a) { return a?.b().c?.().d; }", "d"))
      .toMatchInlineSnapshot(`
      "function f(a) {
        var _a$b$c, _a$b;
        return a == null || (_a$b$c = (_a$b = a.b()).c) == null ? void 0 : _a$b$c.call(_a$b).d;
      }"
    `);
  });

  test("supports a custom wrapLast", () => {
    expect(
      transform("function f(a) { return a?.b; }", () => ({
        wrapLast: value => t.callExpression(t.identifier("wrap"), [value]),
      })),
    ).toMatchInlineSnapshot(`
      "function f(a) {
        return a == null ? void 0 : wrap(a.b);
      }"
    `);
  });
});
