import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

console.log("Cloning LICENSE to babel packages");

const LICENSE = readFileSync("LICENSE", "utf8");

console.log(LICENSE);

const EXCLUDED: Record<string, string[]> = {
  packages: [
    "babel-helpers",
    "babel-parser",
    "babel-plugin-transform-regenerator",
  ],
  eslint: ["babel-eslint-plugin"],
};

for (const [root, excluded] of Object.entries(EXCLUDED)) {
  for (const dir of readdirSync(root, { withFileTypes: true })) {
    if (dir.isDirectory() && !excluded.includes(dir.name)) {
      writeFileSync(path.join(root, dir.name, "LICENSE"), LICENSE);
    }
  }
}
