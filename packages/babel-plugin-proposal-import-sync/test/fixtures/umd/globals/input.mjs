import "foo-bar";
import * as baz from "./baz.js";

import.sync("foo-bar");
import.sync("./mylib/foo-bar");
import.sync("foo-bar");
import.sync(getSpecifier());
