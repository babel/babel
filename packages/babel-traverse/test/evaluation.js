import { parse } from "@babel/parser";

import traverse from "../lib/index.js";

function getPath(code, parserOptions) {
  const ast = parse(code, parserOptions);
  let path;
  traverse(ast, {
    Program: function (_path) {
      path = _path;
      _path.stop();
    },
  });
  return path;
}

function addDeoptTest(code, type, expectedType) {
  it(type + " deopt: " + code, function () {
    const visitor = {};

    visitor[type] = function (path) {
      const evaluate = path.evaluate();
      expect(evaluate.confident).toBeFalsy();
      expect(evaluate.deopt.type).toEqual(expectedType);
    };

    traverse(
      parse(code, {
        plugins: ["*"],
      }),
      visitor,
    );
  });
}

describe("evaluation", function () {
  describe("evaluateTruthy", function () {
    it("should work with null", function () {
      expect(
        getPath("false || a.length === 0;").get("body")[0].evaluateTruthy(),
      ).toBeUndefined();
    });

    it("should not mistake lack of confidence for falsy", function () {
      expect(
        getPath("foo || 'bar'").get("body")[0].evaluate().value,
      ).toBeUndefined();
    });
  });

  it("should bail out on recursive evaluation", function () {
    expect(
      getPath("function fn(a) { var g = a ? 1 : 2, a = g * this.foo; }")
        .get("body.0.body.body.0.declarations.1.init")
        .evaluate().confident,
    ).toBe(false);
  });

  it("should short-circuit && and ||", function () {
    expect(getPath("x === 'y' || 42").get("body")[0].evaluate().confident).toBe(
      false,
    );
    expect(getPath("x === 'y' && 0").get("body")[0].evaluate().confident).toBe(
      false,
    );
    expect(getPath("42 || x === 'y'").get("body")[0].evaluate().value).toBe(42);
    expect(getPath("0 && x === 'y'").get("body")[0].evaluate().value).toBe(0);
  });

  it("should handle ??", function () {
    expect(getPath("null ?? 42").get("body")[0].evaluate().value).toBe(42);
    expect(getPath("void 0 ?? 42").get("body")[0].evaluate().value).toBe(42);
    expect(getPath("0 ?? 42").get("body")[0].evaluate().value).toBe(0);
    expect(getPath("x ?? 42").get("body")[0].evaluate().confident).toBe(false);
    expect(getPath("42 ?? x === 'y'").get("body")[0].evaluate().value).toBe(42);
  });

  it("should work with repeated, indeterminate identifiers", function () {
    expect(
      getPath("var num = foo(); (num > 0 && num < 100);")
        .get("body")[1]
        .evaluateTruthy(),
    ).toBeUndefined();
  });

  it("should work with repeated, determinate identifiers", function () {
    expect(
      getPath("var num = 5; (num > 0 && num < 100);")
        .get("body")[1]
        .evaluateTruthy(),
    ).toBe(true);
  });

  it.each([
    ["as expressions", "1 as number"],
    ["satisfies expressions", "1 satisfies number"],
    ["type assertions", "<number>1"],
    ["non-null expressions", "1!"],
  ])("should evaluate TypeScript %s", function (_name, expression) {
    const result = getPath(`const value = ${expression}; value;`, {
      plugins: ["typescript"],
    })
      .get("body.1.expression")
      .evaluate();

    expect(result.confident).toBe(true);
    expect(result.value).toBe(1);
  });

  it("should evaluate TypeScript instantiation expressions", function () {
    const result = getPath("const value = 1; value<number>;", {
      plugins: ["typescript"],
    })
      .get("body.1.expression")
      .evaluate();

    expect(result.confident).toBe(true);
    expect(result.value).toBe(1);
  });

  it("should deopt when var is redeclared in the same scope", function () {
    expect(
      getPath("var x = 2; var y = x + 2; { var x = 3 }")
        .get("body.1.declarations.0.init")
        .evaluate().confident,
    ).toBe(false);
  });

  describe("template literals", function () {
    it("should evaluate template literals", function () {
      expect(
        getPath("var x = 8; var y = 1; var z = `value is ${x >>> y}`")
          .get("body.2.declarations.0.init")
          .evaluate().value,
      ).toBe("value is 4");
    });

    it("should evaluate String.raw tags", function () {
      expect(
        getPath("String.raw`a\\n${1}\\u`;").get("body.0.expression").evaluate()
          .value,
      ).toBe("a\\n1\\u");
    });

    addDeoptTest(
      "a`x${b}y`",
      "TaggedTemplateExpression",
      "TaggedTemplateExpression",
    );
  });

  it("should evaluate member expressions", function () {
    expect(
      getPath("var x = 'foo'.length")
        .get("body.0.declarations.0.init")
        .evaluate().value,
    ).toBe(3);
    expect(
      getPath("var x = 'hello world'[6]")
        .get("body.0.declarations.0.init")
        .evaluate().value,
    ).toBe("w");
    expect(
      getPath("var length = 1; var x = 'abc'[length];")
        .get("body.1.declarations.0.init")
        .evaluate().value,
    ).toBe("b");
    const member_expr = getPath(
      "var x = Math.min(2,Math.max(3,4));var y = Math.random();",
    );
    const eval_member_expr = member_expr
      .get("body.0.declarations.0.init")
      .evaluate();
    const eval_invalid_call = member_expr
      .get("body.1.declarations.0.init")
      .evaluate();
    expect(eval_member_expr.value).toBe(2);
    expect(eval_invalid_call.confident).toBe(false);
  });

  it("should not evaluate inherited methods", function () {
    const path = getPath("Math.hasOwnProperty('min')");
    const evalResult = path.get("body.0.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  describe("method calls", function () {
    function evaluate(code) {
      const path = getPath(code);
      return path.get("body").at(-1).get("expression").evaluate();
    }

    it.each([
      ["'abc'.charCodeAt(1)", 98],
      ["'abc'.toUpperCase()", "ABC"],
      ["'abc'.slice(1)", "bc"],
      ["'a-b-c'.indexOf('b')", 2],
      ["' ab '.trim()", "ab"],
      ["(1.005).toFixed(1)", "1.0"],
      ["(255).toString(16)", "ff"],
      ["Math.max(1, 2)", 2],
      ["Number.isInteger(1)", true],
      ["String.fromCharCode(97, 98)", "ab"],
      ["'ab'.repeat(2)", "abab"],
      ["'a'.padStart(3)", "  a"],
      ["'a'.padEnd(3, '-')", "a--"],
      ["'e\\u0301'.normalize()", "é"],
    ])("should evaluate allowed method %s", function (code, value) {
      const evalResult = evaluate(code);
      expect(evalResult.confident).toBe(true);
      expect(evalResult.value).toEqual(value);
    });

    it.each([
      // Compile their argument to a RegExp, which can take exponential time
      // with longer strings. Keep the strings short so that, if these methods
      // are ever evaluated again, this test fails rather than hanging.
      "'aaaa!'.match('(a+)+$')",
      "'aaaa!'.matchAll('(a+)+$')",
      "'aaaa!'.search('(a+)+$')",
      "'a-b-c'.replace('-', '+')",
      "'a-b-c'.replaceAll('-', '+')",
      // Meant to be called as a template tag
      "String.raw({ raw: ['a', 'b'] }, 1)",
      "String.raw({ raw: { length: 5e7 } })",
      // Not deterministic
      "Math.random()",
      // Depend on the locale
      "'a'.localeCompare('b')",
      "'i'.toLocaleUpperCase()",
      "(1234.5).toLocaleString()",
      // Allocates once per element, and the receiver can be huge
      "'a-b-c'.split('-')",
      // Not methods
      "'a'.constructor(1)",
      "(1).constructor('2')",
      "Math.PI()",
      "Number.prototype()",
      // Inherited from Object.prototype
      "'a'.hasOwnProperty('length')",
      "(1).isPrototypeOf(1)",
      // Legacy HTML methods
      "'a'.bold()",
    ])("should not evaluate disallowed method %s", function (code) {
      expect(evaluate(code).confident).toBe(false);
    });

    it.each([
      ["const s = 'abc'; s.toUpperCase()", "ABC"],
      ["`a${1}`.toUpperCase()", "A1"],
      ["('a' + 'b').toUpperCase()", "AB"],
      ["'aBc'.toUpperCase().toLowerCase()", "abc"],
      ["(1 + 2).toFixed(1)", "3.0"],
      ["const n = 255; n.toString(16)", "ff"],
    ])(
      "should evaluate methods on evaluated receiver %s",
      function (code, value) {
        const evalResult = evaluate(code);
        expect(evalResult.confident).toBe(true);
        expect(evalResult.value).toEqual(value);
      },
    );

    it.each([
      "foo.toUpperCase()",
      "[1, 2].slice(1)",
      "({ toString: 1 }).toString()",
      "true.toString()",
      "let s = 'abc'; s = 'def'; s.toUpperCase()",
    ])("should not evaluate methods on receiver %s", function (code) {
      expect(evaluate(code).confident).toBe(false);
    });

    describe("string length limit", function () {
      // 8_000_000 characters
      const MAX = "const a = 'x'.repeat(4_000_000);";

      it.each([
        ["'x'.repeat(8_000_000)", "repeat"],
        ["'x'.padStart(8_000_000)", "padStart"],
        ["'x'.padEnd(8_000_000)", "padEnd"],
        [`${MAX} a + a`, "+"],
        [`${MAX} \`\${a}\${a}\``, "template literal"],
        [`${MAX} String.raw\`\${a}\${a}\``, "String.raw"],
      ])("should evaluate strings up to the limit: %s", function (code) {
        const evalResult = evaluate(code);
        expect(evalResult.confident).toBe(true);
        expect(evalResult.value).toHaveLength(8_000_000);
      });

      it.each([
        "'x'.repeat(8_000_001)",
        "'x'.repeat(1e9)",
        "'x'.repeat('2')",
        "'x'.padStart(8_000_001)",
        "'x'.padEnd(1e9)",
        "'x'.repeat(444_445).normalize()",
        `${MAX} a + a + 'x'`,
        `${MAX} \`\${a}\${a}x\``,
        `${MAX} String.raw\`\${a}\${a}x\``,
      ])("should not evaluate strings over the limit: %s", function (code) {
        expect(evaluate(code).confident).toBe(false);
      });
    });

    it("should not evaluate methods on bigint literals", function () {
      expect(evaluate("10n.toString(16)").confident).toBe(false);
    });

    it("should not evaluate computed method calls as non-computed", function () {
      expect(
        evaluate("const charAt = 'toUpperCase'; 'abc'[charAt](0)").confident,
      ).toBe(false);
      expect(evaluate("const min = 'max'; Math[min](1, 2)").confident).toBe(
        false,
      );
    });
  });

  it("should evaluate global call expressions", function () {
    expect(
      getPath("isFinite(1);").get("body.0.expression").evaluate().value,
    ).toBe(true);

    expect(
      getPath("isFinite(Infinity);").get("body.0.expression").evaluate().value,
    ).toBe(false);

    expect(
      getPath("isNaN(NaN);").get("body.0.expression").evaluate().value,
    ).toBe(true);

    expect(getPath("isNaN(1);").get("body.0.expression").evaluate().value).toBe(
      false,
    );

    expect(
      getPath("parseFloat('1.1');").get("body.0.expression").evaluate().value,
    ).toBe(1.1);

    expect(
      getPath("parseFloat('1');").get("body.0.expression").evaluate().value,
    ).toBe(1);

    expect(
      getPath("encodeURI('x 1');").get("body.0.expression").evaluate().value,
    ).toBe("x%201");

    expect(
      getPath("decodeURI('x%201');").get("body.0.expression").evaluate().value,
    ).toBe("x 1");

    expect(
      getPath("encodeURIComponent('?x=1');").get("body.0.expression").evaluate()
        .value,
    ).toBe("%3Fx%3D1");

    expect(
      getPath("decodeURIComponent('%3Fx%3D1');")
        .get("body.0.expression")
        .evaluate().value,
    ).toBe("?x=1");

    expect(
      getPath("btoa('babel');").get("body.0.expression").evaluate().value,
    ).toBe("YmFiZWw=");

    expect(
      getPath("atob('YmFiZWw=');").get("body.0.expression").evaluate().value,
    ).toBe("babel");
  });

  it("should not deopt vars in different scope", function () {
    const input =
      "var a = 5; function x() { var a = 5; var b = a + 1; } var b = a + 2";
    expect(
      getPath(input).get("body.1.body.body.1.declarations.0.init").evaluate()
        .value,
    ).toBe(6);
    expect(
      getPath(input).get("body.2.declarations.0.init").evaluate().value,
    ).toBe(7);
  });

  it("should not deopt let/const inside blocks", function () {
    expect(
      getPath("let x = 5; { let x = 1; } let y = x + 5")
        .get("body.2.declarations.0.init")
        .evaluate().value,
    ).toBe(10);
    const constExample =
      "const d = true; if (d && true || false) { const d = false; d && 5; }";
    expect(getPath(constExample).get("body.1.test").evaluate().value).toBe(
      true,
    );
    expect(
      getPath(constExample).get("body.1.consequent.body.1").evaluate().value,
    ).toBe(false);
    const test_alternate = "var y = (3 < 4)? 3 + 4: 3 + 4;";
    expect(
      getPath(test_alternate)
        .get("body.0.declarations.0.init.alternate")
        .evaluate().value,
    ).toBe(7);
  });

  it("should deopt ids that are referenced before the bindings", function () {
    expect(
      getPath("let x = y + 5; let y = 5;")
        .get("body.0.declarations.0.init")
        .evaluate().confident,
    ).toBe(false);
    expect(
      getPath("if (typeof x === 'undefined') var x = {}")
        .get("body.0.test")
        .evaluate().confident,
    ).toBe(false);
  });

  it("should evaluate undefined, NaN and Infinity", () => {
    expect(
      getPath("undefined").get("body.0.expression").evaluate().confident,
    ).toBe(true);
    expect(getPath("NaN").get("body.0.expression").evaluate().confident).toBe(
      true,
    );
    expect(
      getPath("Infinity").get("body.0.expression").evaluate().confident,
    ).toBe(true);
  });

  it("should deopt redefined primitives - undefined, NaN and Infinity", () => {
    const eval_undef = getPath("let undefined; undefined;")
      .get("body.1.expression")
      .evaluate();
    const eval_nan = getPath("let NaN; NaN;")
      .get("body.1.expression")
      .evaluate();
    const eval_inf = getPath("let Infinity; Infinity;")
      .get("body.1.expression")
      .evaluate();
    expect(eval_undef.confident).toBe(false);
    expect(eval_nan.confident).toBe(false);
    expect(eval_inf.confident).toBe(false);

    expect(eval_undef.deopt.type).toBe("VariableDeclarator");
    expect(eval_undef.deopt.parentPath.node.kind).toBe("let");
  });

  it("should work with String.raw", function () {
    expect(getPath("String.raw`\\d`").get("body")[0].evaluate().value).toBe(
      "\\d",
    );

    expect(
      getPath("`${String.raw`\\d`}`").get("body")[0].evaluate().value,
    ).toBe("\\d");
  });

  it("sets deopt properly when not confident after evaluating multiple expressions", () => {
    const ast = parse(`
      const parts = [foo, bar];
      console.log(parts.join('-'));
    `);

    let result;

    traverse(ast, {
      MemberExpression: {
        enter(path) {
          result = path.get("object").evaluate();
        },
      },
    });

    expect(result.confident).toBe(false);
    expect(result.deopt.type).toBe("Identifier");
    expect(result.deopt.node.name).toBe("foo");
  });

  it("sets deopt properly when confident after evaluating multiple expressions", () => {
    const ast = parse(`
      const foo = 'foo';
      const bar = 'bar';
      const parts = [foo, bar];
      console.log(parts.join('-'))
    `);

    let result;

    traverse(ast, {
      MemberExpression: {
        enter(path) {
          result = path.get("object").evaluate();
        },
      },
    });

    expect(result.confident).toBe(true);
    expect(result.deopt).toBeNull();
    expect(result.value).toEqual(["foo", "bar"]);
  });

  it("should not evaluate vars in child scope", function () {
    const path = getPath(`
      if (typeof Bar != "undefined") {
        var doesExist = true;
      }
      doesExist;
    `);
    const evalResult = path.get("body.1.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it("should not evaluate vars in child scope 2", function () {
    const path = getPath(`
      {
        var doesExist = true;
        doesExist;
      }
    `);
    const evalResult = path.get("body.0.body.1.expression").evaluate();
    expect(evalResult.confident).toBe(true);
  });

  it("should not evaluate vars in child scope 3", function () {
    const path = getPath(`
      var doesExist = true;
      { doesExist }
    `);
    const evalResult = path.get("body.1.body.0.expression").evaluate();
    expect(evalResult.confident).toBe(true);
  });

  it("should not evaluate vars in child scope 4", function () {
    const path = getPath(`
      {
        var doesExist = true;
        { doesExist }
      }
    `);
    const evalResult = path.get("body.0.body.1.body.0.expression").evaluate();
    expect(evalResult.confident).toBe(true);
  });

  it("should not evaluate vars in child scope 5", function () {
    const path = getPath(`
      { { var doesExist = true; } }
      doesExist
    `);
    const evalResult = path.get("body.1.expression").evaluate();
    expect(evalResult.confident).toBe(true);
  });

  it("should not evaluate vars in child scope 6", function () {
    const path = getPath(`
      for (var i = 0; i < 1; i++) { var doesExist = true; }
      doesExist
    `);
    const evalResult = path.get("body.1.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it("should not evaluate vars in child scope 7", function () {
    const path = getPath(`
      do { break; var doesExist = true; } while (false);
      doesExist
    `);
    const evalResult = path.get("body.1.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  describe("var whose initializer may not have run", function () {
    function evaluateX(code) {
      let result;
      traverse(parse(code, { sourceType: "module", plugins: ["typescript"] }), {
        ReferencedIdentifier(path) {
          if (path.node.name === "x") result = path.evaluate();
        },
      });
      return result;
    }

    it.each([
      [
        "read in a nested function",
        "function f(c) { if (c) { var x = 1; } function g() { return x; } }",
      ],
      [
        "read in an arrow function",
        "function f(c) { if (c) { var x = 1; } () => x; }",
      ],
      [
        "read in a sibling block",
        "function f(a, b) { if (a) { var x = 1; } if (b) { x; } }",
      ],
      [
        "read in the else branch",
        "function f(c) { if (c) { var x = 1; } else { x; } }",
      ],
      [
        "declared in a switch case",
        "function f(c) { switch (c) { case 1: var x = 2; } x; }",
      ],
      [
        "read in a later switch case",
        "function f(c) { switch (c) { case 1: var x = 2; case 2: x; } }",
      ],
      [
        "declared in an if without a block",
        "function f(c) { if (c) var x = 1; x; }",
      ],
      [
        "declared in a labeled block",
        "function f(c) { l: { if (c) break l; { var x = 1; } } x; }",
      ],
    ])("deopts when %s", function (_, code) {
      expect(evaluateX(code).confident).toBe(false);
    });

    it.each([
      [
        "read in a nested function",
        "function f() { var x = 1; function g() { return x; } }",
      ],
      [
        "read in a nested function, declared in a plain block",
        "function f() { { var x = 1; } function g() { return x; } }",
      ],
      [
        "read in a function in the same block",
        "function f(c) { if (c) { var x = 1; function g() { return x; } } }",
      ],
      [
        "read later in the same switch case",
        "function f(c) { switch (c) { case 1: var x = 1; x; } }",
      ],
      [
        "declared in a for initializer",
        "function f(c) { for (var x = 1; c; ) {} x; }",
      ],
      ["exported", "export var x = 1; x;"],
      ["declared with a label", "l: var x = 1; x;"],
      [
        "declared in nested plain blocks of a function",
        "function f() { { { var x = 1; } } return x; }",
      ],
      ["declared in a static block", "class A { static { var x = 1; x; } }"],
      ["declared in a TS namespace", "namespace N { var x = 1; x; }"],
      ["read in a later declarator", "var x = 1, y = x;"],
    ])("evaluates when %s", function (_, code) {
      expect(evaluateX(code)).toMatchObject({ confident: true, value: 1 });
    });
  });

  it("should not evaluate arrays with multiple references", function () {
    const path = getPath(`
      const value = [];
      value.push(Math.random());
      value;
    `);
    const evalResult = path.get("body.2.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it("should not evaluate objects with multiple references", function () {
    const path = getPath(`
      const value = {};
      value.x = Math.random();
      value;
    `);
    const evalResult = path.get("body.2.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it("should evaluate strings with multiple references", function () {
    const path = getPath(`
      const value = "hello";
      ref(value);
      value;
    `);
    const evalResult = path.get("body.2.expression").evaluate();
    expect(evalResult.confident).toBe(true);
  });

  it("should not evaluate arrays with new references", function () {
    const path = getPath(`
      let value = [];
      value.push(Math.random());
      let value2 = value;
      value2;
    `);
    const evalResult = path.get("body.3.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it("should not evaluate Math.method when Math is shadowed by local variable", function () {
    const path = getPath(`
      function test(Math) {
        Math.min(1, 2);
      }
    `);
    const evalResult = path.get("body.0.body.body.0.expression").evaluate();
    expect(evalResult.confident).toBe(false);
  });

  it.each([
    ["no option", {}],
    [
      "createParenthesizedExpressions",
      { createParenthesizedExpressions: true },
    ],
  ])(
    "should not evaluate a member expression called in parentheses (%s)",
    (_, options) => {
      let member;
      traverse(parse(`("abc".length)();`, options), {
        MemberExpression(path) {
          member = path;
        },
      });
      expect(member.evaluate().confident).toBe(false);
    },
  );

  it("should evaluate standard global objects when not shadowed", function () {
    const path = getPath("Math.min(1, 2);");
    const evalResult = path.get("body.0.expression").evaluate();
    expect(evalResult.confident).toBe(true);
    expect(evalResult.value).toBe(1);
  });

  it("should deopt for destructured bindings", function () {
    const cases = [
      "const { a } = { a: 1 }; a;",
      "const { a: b } = { a: 1 }; b;",
      "const { a = 1 } = {}; a;",
      "const { ['a']: a } = { a: 1 }; a;",
      "const { ...a } = {}; a;",
      "const { x: { a } } = { x: { a: 1 } }; a;",
      "const [a] = [1]; a;",
      "const [, a] = [1, 2]; a;",
      "const [a = 1] = []; a;",
      "const [...a] = [1]; a;",
      "const [[a]] = [[1]]; a;",
    ];

    for (const code of cases) {
      const path = getPath(code);
      const evalResult = path.get("body.1.expression").evaluate();
      expect(evalResult.confident).toBe(false);
    }
  });

  it("should evaluate a computed __proto__ key as an own property", function () {
    const computed = getPath("({ ['__proto__']: { polluted: true } });")
      .get("body.0.expression")
      .evaluate();
    expect(computed.confident).toBe(true);
    expect(Object.getPrototypeOf(computed.value)).toBe(Object.prototype);
    expect(Object.hasOwn(computed.value, "__proto__")).toBe(true);
    expect(computed.value.polluted).toBeUndefined();
  });

  it("should evaluate a plain __proto__ key as a prototype", function () {
    for (const code of [
      "({ __proto__: { polluted: true } });",
      "({ '__proto__': { polluted: true } });",
    ]) {
      const evalResult = getPath(code).get("body.0.expression").evaluate();
      expect(evalResult.confident).toBe(true);
      expect(Object.hasOwn(evalResult.value, "__proto__")).toBe(false);
      expect(evalResult.value.polluted).toBe(true);
    }

    const nullProto = getPath("({ __proto__: null });")
      .get("body.0.expression")
      .evaluate();
    expect(nullProto.confident).toBe(true);
    expect(Object.getPrototypeOf(nullProto.value)).toBe(null);
  });

  it("should evaluate a shorthand __proto__ key as an own property", function () {
    const shorthand = getPath(
      "var __proto__ = { polluted: true }; ({ __proto__ });",
    )
      .get("body.1.expression")
      .evaluate();
    expect(shorthand.confident).toBe(true);
    expect(Object.getPrototypeOf(shorthand.value)).toBe(Object.prototype);
    expect(Object.hasOwn(shorthand.value, "__proto__")).toBe(true);
    expect(shorthand.value.polluted).toBeUndefined();
  });

  it("should ignore a plain __proto__ key with a primitive value", function () {
    const evalResult = getPath("({ __proto__: 5 });")
      .get("body.0.expression")
      .evaluate();
    expect(evalResult.confident).toBe(true);
    expect(Object.getPrototypeOf(evalResult.value)).toBe(Object.prototype);
    expect(Object.hasOwn(evalResult.value, "__proto__")).toBe(false);
  });

  addDeoptTest("({a:{b}})", "ObjectExpression", "Identifier");
  addDeoptTest("({[a + 'b']: 1})", "ObjectExpression", "Identifier");
  addDeoptTest("[{a}]", "ArrayExpression", "Identifier");
});
