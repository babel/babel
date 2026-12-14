import { parse } from "@babel/parser";

import traverse from "../../lib/index.js";

function getPath(code, options) {
  const ast = parse(code, { sourceType: "module", ...options });
  let path;
  traverse(ast, {
    Program: function (_path) {
      path = _path;
      _path.stop();
    },
  });
  return path;
}

describe("path.isForAwaitStatement", () => {
  it.each(["for await (const x of []);"])(
    `NodePath(%p).get("body.0").isForAwaitStatement() should be true`,
    input => {
      const path = getPath(input).get("body.0");
      expect(path.node).toBeTruthy();
      expect(path.isForAwaitStatement()).toBe(true);
    },
  );
});

describe("path.isReferencedIdentifier", () => {
  it.each([
    ["<A.B />", "openingElement.name.object", undefined],
    ["<A.B />", "openingElement.name.object", { name: "A" }],
    ["<div.A />", "openingElement.name.object", undefined],
    ["<div.A />", "openingElement.name.object", { name: "div" }],

    ["A.B", "object", undefined],
    ["A.B", "object", { name: "A" }],
    ["A.B.C", "object.object", undefined],
    ["A.B.C", "object.object", { name: "A" }],
  ])(
    `NodePath(%p).get(%p).isReferencedIdentifier(%p) should be true`,
    (input, pathSpec, options) => {
      const unwrappedPath = getPath(input, { plugins: ["jsx"] }).get(
        "body.0.expression",
      );
      const path = pathSpec ? unwrappedPath.get(pathSpec) : unwrappedPath;
      expect(path.node).toBeTruthy();
      expect(path.isReferencedIdentifier(options)).toBe(true);
    },
  );
  it.each([
    ["<A.B />", "openingElement.name.object", { name: "NotA" }],
    ["<div></div>", "openingElement.name", undefined],
    ["<div></div>", "openingElement.name", { name: "div" }],

    ["A.B", "object", { name: "NotA" }],
    ["A.B.C", "object.object", { name: "NotA" }],

    ["A.B", "property", undefined],
    ["A.B", "property", { name: "B" }],
    ["A.B.C", "object.property", undefined],
    ["A.B.C", "object.property", { name: "B" }],

    ["0", undefined, undefined],
  ])(
    `NodePath(%p).get(%p).isReferencedIdentifier(%p) should be false`,
    (input, pathSpec, options) => {
      const unwrappedPath = getPath(input, { plugins: ["jsx"] }).get(
        "body.0.expression",
      );
      const path =
        pathSpec != null ? unwrappedPath.get(pathSpec) : unwrappedPath;
      expect(path.node).toBeTruthy();
      expect(path.isReferencedIdentifier(options)).toBe(false);
    },
  );
});

describe("virtual types of wrapped assignment targets", () => {
  function getFirst(code, type, options) {
    let result;
    traverse(parse(code, options), {
      [type](path) {
        result ??= path;
      },
    });
    return result;
  }

  function getX(code, options) {
    let result;
    traverse(parse(code, options), {
      Identifier(path) {
        if (path.node.name === "x") result ??= path;
      },
    });
    return result;
  }

  describe.each([
    ["no option", {}],
    [
      "createParenthesizedExpressions",
      { createParenthesizedExpressions: true },
    ],
    ["typescript", { plugins: ["typescript"] }],
  ])("%s", (_, options) => {
    const input = options.plugins ? "(x as any) = 10;" : "(x) = 10;";
    const memberInput = options.plugins ? "(o.x as any) = 10;" : "(o.x) = 10;";

    it("isReferencedIdentifier", () => {
      const path = getFirst(input, "Identifier", options);
      expect(path.isReferencedIdentifier()).toBe(false);
    });

    it("isReferenced", () => {
      const path = getFirst(input, "Identifier", options);
      expect(path.isReferenced()).toBe(false);
    });

    it("isBindingIdentifier", () => {
      const path = getFirst(input, "Identifier", options);
      expect(path.isBindingIdentifier()).toBe(true);
    });

    it("isReferencedMemberExpression", () => {
      const path = getFirst(memberInput, "MemberExpression", options);
      expect(path.isReferencedMemberExpression()).toBe(false);
    });
  });

  it("an object wrapped in parentheses is referenced", () => {
    const path = getFirst("(x).y = 10;", "Identifier", {
      createParenthesizedExpressions: true,
    });
    expect(path.isReferencedIdentifier()).toBe(true);
    expect(path.isReferenced()).toBe(true);
    expect(path.isBindingIdentifier()).toBe(false);
  });

  it.each([
    ["({ p: (x) });", { createParenthesizedExpressions: true }],
    ["({ p: ((x)) });", { createParenthesizedExpressions: true }],
    ["({ p: x as any });", { plugins: ["typescript"] }],
    ["({ p: x! });", { plugins: ["typescript"] }],
  ])("a wrapped object property value in %s is referenced", (code, options) => {
    const path = getX(code, options);
    expect(path.isReferencedIdentifier()).toBe(true);
    expect(path.isBindingIdentifier()).toBe(false);
  });

  it.each([
    ["({ p: (x) } = o);", { createParenthesizedExpressions: true }],
    ["({ p: x as any } = o);", { plugins: ["typescript"] }],
  ])("a wrapped object pattern value in %s is a binding", (code, options) => {
    const path = getX(code, options);
    expect(path.isReferencedIdentifier()).toBe(false);
    expect(path.isBindingIdentifier()).toBe(true);
  });
});
