declare module "*.css" with {
  type: "css";
} {
  const sheet: CSSStyleSheet;
}
declare module "*.json" with {
  type: "json";
  "kind": "data";
};
declare module "*.asset" with {} {}