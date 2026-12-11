const order = [];

const receiver = {
  get tag() {
    order.push("get tag");
    return function (strings, ...values) {
      order.push("call tag");
      return {
        sameThis: this === receiver,
        cooked: [...strings],
        raw: [...strings.raw],
        values,
      };
    };
  },
};

function* taggedWithYield() {
  order.push("start");
  return receiver.tag`before\n${order.push("eval sub1") && (yield "paused")}middle\u{1F600}${order.push("eval sub2") && "after"}end`;
}

const iter = taggedWithYield();
expect(iter.next()).toEqual({ value: "paused", done: false });
expect(order).toEqual(["start", "get tag", "eval sub1"]);

expect(iter.next("resumed")).toEqual({
  value: {
    sameThis: true,
    cooked: ["before\n", "middle\u{1F600}", "end"],
    raw: ["before\\n", "middle\\u{1F600}", "end"],
    values: ["resumed", "after"],
  },
  done: true,
});
expect(order).toEqual([
  "start",
  "get tag",
  "eval sub1",
  "eval sub2",
  "call tag",
]);

function tag(strings, ...values) {
  return { strings: [...strings], values };
}

function* plainTagWithYield() {
  return tag`a${yield 1}b`;
}

const plain = plainTagWithYield();
expect(plain.next()).toEqual({ value: 1, done: false });
expect(plain.next("X")).toEqual({
  value: { strings: ["a", "b"], values: ["X"] },
  done: true,
});

const aroundOrder = [];

function aroundTag(strings, ...values) {
  aroundOrder.push("tag");
  return { strings: [...strings], values };
}

function* taggedWithExpressionsAroundYield() {
  return aroundTag`a${(aroundOrder.push("x"), "X")}b${yield 1}c${(aroundOrder.push("d"), "D")}d`;
}

const around = taggedWithExpressionsAroundYield();
expect(around.next()).toEqual({ value: 1, done: false });
expect(aroundOrder).toEqual(["x"]);
expect(around.next("Y")).toEqual({
  value: { strings: ["a", "b", "c", "d"], values: ["X", "Y", "D"] },
  done: true,
});
expect(aroundOrder).toEqual(["x", "d", "tag"]);

const memberOrder = [];

const memberReceiver = {
  get m() {
    memberOrder.push("get m");
    return function (strings, ...values) {
      memberOrder.push("call m");
      return {
        sameThis: this === memberReceiver,
        strings: [...strings],
        values,
      };
    };
  },
};

function* memberTagWithYieldInObject() {
  memberOrder.push("start");
  return (yield memberReceiver).m`a`;
}

const member = memberTagWithYieldInObject();
expect(member.next()).toEqual({ value: memberReceiver, done: false });
expect(memberOrder).toEqual(["start"]);
expect(member.next(memberReceiver)).toEqual({
  value: { sameThis: true, strings: ["a"], values: [] },
  done: true,
});
expect(memberOrder).toEqual(["start", "get m", "call m"]);

const memberSubOrder = [];

const memberSubReceiver = {
  get m() {
    memberSubOrder.push("get m");
    return function (strings, ...values) {
      memberSubOrder.push("call m");
      return {
        sameThis: this === memberSubReceiver,
        strings: [...strings],
        values,
      };
    };
  },
};

function* memberTagWithYieldInSubstitution() {
  memberSubOrder.push("start");
  return (yield memberSubReceiver).m`a${yield "paused"}b`;
}

const memberSub = memberTagWithYieldInSubstitution();
expect(memberSub.next()).toEqual({ value: memberSubReceiver, done: false });
expect(memberSub.next(memberSubReceiver)).toEqual({
  value: "paused",
  done: false,
});
expect(memberSubOrder).toEqual(["start", "get m"]);
expect(memberSub.next("resumed")).toEqual({
  value: { sameThis: true, strings: ["a", "b"], values: ["resumed"] },
  done: true,
});
expect(memberSubOrder).toEqual(["start", "get m", "call m"]);
