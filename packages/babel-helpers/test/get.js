import { get, list } from "../lib/index.js";

describe("get", () => {
  it("returns a new AST for each call", () => {
    const first = get("defineProperty");
    const second = get("defineProperty");

    expect(second.nodes).toEqual(first.nodes);
    expect(second.nodes).not.toBe(first.nodes);
    expect(second.nodes[0]).not.toBe(first.nodes[0]);

    first.nodes[0].id.name = "changed";
    first.nodes[0].body.body.length = 0;
    expect(get("defineProperty").nodes).toEqual(second.nodes);
  });

  it("keeps the comments of a helper", () => {
    const comments = nodes => {
      const found = [];
      JSON.stringify(nodes, (key, value) => {
        if (key === "leadingComments" || key === "innerComments") {
          found.push(...value.map(comment => comment.value));
        }
        return value;
      });
      return found;
    };
    const first = comments(get("regenerator").nodes);
    expect(first).toEqual([
      expect.stringContaining("regenerator-runtime -- Copyright"),
    ]);
    expect(comments(get("regenerator").nodes)).toEqual(first);
  });

  it("does not share objects between calls", () => {
    const objects = nodes => {
      const found = new Set();
      (function walk(value) {
        if (value === null || typeof value !== "object") return;
        found.add(value);
        for (const key of Object.keys(value)) {
          // Clones share the read-only `loc` of comments.
          if (key !== "loc") walk(value[key]);
        }
      })(nodes);
      return found;
    };
    for (const name of list) {
      const first = objects(get(name).nodes);
      for (const object of objects(get(name).nodes)) {
        if (first.has(object)) throw new Error(`${name} shares an object`);
      }
    }
  });
});
