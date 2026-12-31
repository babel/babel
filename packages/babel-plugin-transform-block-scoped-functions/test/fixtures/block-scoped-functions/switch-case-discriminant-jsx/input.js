function C() {}
switch (String(<C />)) {
  case "fn:C": const C = 1; function h() { return C; } log("matched", h()); break;
  default: log("default");
}