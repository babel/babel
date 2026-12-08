import fs from "node:fs";
import path from "node:path";

const packageJSONPath = path.resolve(process.cwd(), "./package.json");
const content = (await import(packageJSONPath, { with: { type: "json" } }))
  .default;

// Only bump packages published from this monorepo: other @babel/* packages,
// such as @babel/test262-stream, are versioned independently.
const monorepoPackages = new Set();
for (const dir of ["packages", "eslint", "codemods"]) {
  for (const name of fs.readdirSync(
    new URL(`../../../${dir}`, import.meta.url)
  )) {
    if (name.startsWith("babel-")) {
      monorepoPackages.add(name.replace("babel-", "@babel/"));
    }
  }
}

function bumpBabelDependency(type, version) {
  const dependencies = content[type];
  for (const dep of Object.keys(dependencies)) {
    if (monorepoPackages.has(dep) && !dependencies[dep].includes(":")) {
      dependencies[dep] = version;
      console.log(`Bumped ${type}:${dep} to ${version}`);
    }
  }
}

if (process.argv[2] === "resolutions") {
  const resolutions = content.resolutions || {};
  for (const name of fs.readdirSync(
    new URL("../../../packages", import.meta.url)
  )) {
    if (!name.startsWith("babel-")) continue;
    resolutions[name.replace("babel-", "@babel/")] = "*";
  }
  content.resolutions = resolutions;
} else {
  if ("peerDependencies" in content) {
    bumpBabelDependency("peerDependencies", "*");
  }
  if ("devDependencies" in content) {
    bumpBabelDependency("devDependencies", "7");
  }
  if ("dependencies" in content) {
    bumpBabelDependency("dependencies", "7");
  }
}

fs.writeFileSync(packageJSONPath, JSON.stringify(content, undefined, 2));
