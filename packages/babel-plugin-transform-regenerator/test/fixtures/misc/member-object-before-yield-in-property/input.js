function* gen(obj, target, other) {
  for (target[yield (target = other, "key")] in obj);
  target[yield (target = obj, "set")] = 1;
  return [target[yield (target = other, "get")], (yield "object")[yield "key"]];
}
