function* gen(obj) {
  var key;
  ({ [yield "key"]: key } = obj);
}
