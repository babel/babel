function C() {}
{
  var _C;
  var h = function h() {
    return _C;
  };
  switch (String(<C />)) {
    case "fn:C":
      _C = 1;
      log("matched", h());
      break;
    default:
      log("default");
  }
}
