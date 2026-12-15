import cloneDeep from "../lib/transformation/util/clone-deep.js";

describe("util", () => {
  it("deep clone", () => {
    const circle = {};
    circle.circle = circle;
    const object = {};

    const ast = {
      type: "Program",
      extra: {
        circle,
        circle2: circle,
      },
      object,
      object2: object,
    };
    const cloned = cloneDeep(ast);

    expect(cloned.object === ast.object).toBe(false);
    expect(cloned.object === cloned.object2).toBe(false);

    expect(cloned.extra.circle === ast.extra.circle).toBe(false);
    expect(cloned.extra.circle === cloned.extra.circle2).toBe(true);
    expect(cloned.extra.circle === cloned.extra.circle.circle).toBe(true);
  });

  it("deep clone copies own enumerable properties only", () => {
    class Node {
      constructor() {
        this.type = "Identifier";
        this.name = "x";
      }
      method() {}
    }
    const proto = { inherited: true };
    const withInheritedKey = Object.create(proto);
    withInheritedKey.type = "Identifier";
    withInheritedKey.name = "y";
    Object.defineProperty(withInheritedKey, "hidden", { value: 1 });

    const ast = {
      type: "Program",
      body: [new Node(), withInheritedKey, new Node()],
    };
    const cloned = cloneDeep(ast);

    for (const node of cloned.body) {
      expect(Object.getPrototypeOf(node)).toBe(Object.prototype);
    }
    expect(Object.keys(cloned.body[0])).toEqual(["type", "name"]);
    expect(Object.keys(cloned.body[2])).toEqual(["type", "name"]);
    expect(cloned.body[1]).toEqual({ type: "Identifier", name: "y" });
    expect("inherited" in cloned.body[1]).toBe(false);
    expect("hidden" in cloned.body[1]).toBe(false);
  });

  it("deep clone ignores enumerable properties of Object.prototype", () => {
    class Node {
      constructor(name) {
        this.type = "Identifier";
        this.name = name;
        this.extra = { parenthesized: false };
      }
    }
    const createAst = () => ({
      type: "Program",
      body: [new Node("x"), { type: "Identifier", name: "y" }],
    });
    // Marks Node.prototype as plain before Object.prototype is modified
    cloneDeep(createAst());

    const polluted = {};
    polluted.self = polluted;
    Object.defineProperty(Object.prototype, "polluted", {
      value: polluted,
      enumerable: true,
      configurable: true,
      writable: true,
    });
    let cloned;
    try {
      cloned = cloneDeep(createAst());
    } finally {
      delete Object.prototype.polluted;
    }

    expect(Object.hasOwn(cloned, "polluted")).toBe(false);
    expect(Object.keys(cloned.body[0])).toEqual(["type", "name", "extra"]);
    expect(Object.keys(cloned.body[0].extra)).toEqual(["parenthesized"]);
    expect(Object.keys(cloned.body[1])).toEqual(["type", "name"]);
  });

  it("deep clone circle", () => {
    const circle = {};
    circle.circle = circle;

    const ast = {
      type: "Program",
      circle,
    };
    expect(() => {
      cloneDeep(ast);
    }).toThrow("Babel-deepClone: Cycles are not allowed in AST");
  });
});
