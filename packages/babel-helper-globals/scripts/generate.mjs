import path from "node:path";
import globals from "globals";

// Since globals 17, the worklet globals (e.g. AudioWorkletProcessor, which
// is meant to be subclassed) are no longer part of the "browser" category.
const extraCategories = {
  browser: ["audioWorklet", "paintWorklet"],
};

export default function generate(filename) {
  const [category, letterCase] = path.basename(filename, ".json").split("-");
  return generateData(category, letterCase);
}

function generateData(category, letterCase) {
  const names = new Set();
  for (const c of [category, ...(extraCategories[category] ?? [])]) {
    for (const name of Object.keys(globals[c])) names.add(name);
  }
  const filterCondition = letterCase === "upper" ? /^[A-Z]/ : /^[a-z]/;
  return JSON.stringify([...names].filter(v => filterCondition.test(v)));
}
