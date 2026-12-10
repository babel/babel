import { testLooseAssumptions } from "@babel-internal/repo-utils";
import plugin from "../lib/index.js";

testLooseAssumptions(plugin, ["noDocumentAll", "pureGetters"], `a.b?.();`);
