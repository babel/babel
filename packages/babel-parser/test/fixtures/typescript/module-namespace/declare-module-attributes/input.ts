declare module "*.css" with { type: "css" } {
  const sheet: CSSStyleSheet;
  export default sheet;
}

declare module "*.json" with { type: "json", "kind": "data" };

declare module "*.asset" with {} {}

declare module "*.text" with { type: "text" }
declare module "*.md"
  with { type: "md" | "markdown" } {}
