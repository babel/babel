declare module "*.a" with { type: "a"; kind: "b" } {}

declare module "*.b" with { type: "a"; kind: "b"; } {}

declare module "*.c" with {
  type: "a"
  kind: "b"
} {}

declare module "*.d" with { type: "a", kind: "b", } {}

declare module "*.e" with { type: "a", "kind": "b"; with: "c" };
