import babelParser from "@babel/eslint-parser/experimental-worker";
import globals from "globals";
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import pluginImport from "eslint-plugin-import";
import pluginJest from "eslint-plugin-jest";
import pluginN from "eslint-plugin-n";
import configPrettier from "eslint-config-prettier";
import pluginRegexp from "eslint-plugin-regexp";
import pluginUnicorn from "eslint-plugin-unicorn";
import pluginBabelDevelopment from "@babel/eslint-plugin-development";
import pluginBabelDevelopmentInternal from "@babel/eslint-plugin-development-internal";
import typescriptEslint from "typescript-eslint";
import { commonJS } from "$repo-utils";

const { require } = commonJS(import.meta.url);

const recommendedConfig = js.configs.recommended;

const cjsGlobals = ["__dirname", "__filename", "require", "module", "exports"];

const testFiles = [
  "packages/*/test/**/*.js",
  "codemods/*/test/**/*.js",
  "eslint/*/test/**/*.js",
];
const sourceFiles = (exts: string) => [
  `packages/*/src/**/*.{${exts}}`,
  `codemods/*/src/**/*.{${exts}}`,
  `eslint/*/src/**/*.{${exts}}`,
];

export default defineConfig([
  {
    ignores: [
      "lib",
      "build",
      "package.json",
      "packages/babel-runtime",
      "packages/babel-runtime-corejs2",
      "packages/babel-runtime-corejs3",
      "packages/*/node_modules",
      "packages/*/lib",
      "packages/*/test/fixtures",
      "packages/*/test/tmp",
      "codemods/*/node_modules",
      "codemods/*/lib",
      "codemods/*/test/fixtures",
      "codemods/*/test/tmp",
      "packages/babel-compat-data/build",
      "packages/babel-preset-env/test/debug-fixtures",
      "packages/babel-standalone/babel.js",
      "packages/babel-standalone/babel.min.js",
      "packages/babel-parser/test/expressions",
      "packages/babel-core/src/vendor",
      "packages/babel-parser/typings/**/*",
      "packages/babel-plugin-transform-regenerator/test/regenerator-fixtures",
      "eslint/*/lib",
      "eslint/*/node_modules",
      "eslint/*/test/fixtures",
      "scripts/integration-tests/fixtures",
      "test/runtime-integration/*/output.js",
      "test/runtime-integration/*/output-absolute.js",
      "Makefile.mjs",
      "packages/babel-types/src/constants/generated/index.ts",
      ...(process.env.IS_PUBLISH ? testFiles : []),
    ],
  },
  recommendedConfig,
  pluginRegexp.configs["flat/recommended"],
  {
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        sourceType: "module",
        requireConfigFile: false,
        babelOptions: {
          babelrc: false,
          browserslistConfigFile: false,
          configFile: false,
          // Todo: Remove the parserOpts here after the proposal gets stage 4.
          parserOpts: {
            plugins: ["importAttributes"],
          },
        },
      },
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      curly: ["error", "multi-line"],
      "dot-notation": "error",
      eqeqeq: ["error", "smart"],
      "linebreak-style": ["error", "unix"],
      "no-case-declarations": "error",
      "no-confusing-arrow": "error",
      "no-empty": ["error", { allowEmptyCatch: true }],
      "no-unused-vars": ["error", { caughtErrors: "none" }],
      "no-var": "error",
      "prefer-const": "error",
    },
  },
  {
    plugins: {
      import: pluginImport,
      n: pluginN,
      unicorn: pluginUnicorn,
      "@babel/development": pluginBabelDevelopment,
      "@babel/development-internal": pluginBabelDevelopmentInternal,
    },
    rules: {
      "n/no-process-exit": "error",
      "import/no-extraneous-dependencies": "error",
      "import/export": "error",
      "regexp/match-any": ["error", { allows: ["[^]", "dotAll"] }],
      "unicorn/prefer-set-has": "error",
      "unicorn/no-typeof-undefined": "error",
      "unicorn/prefer-array-find": "error",
      "unicorn/prefer-array-index-of": "error",
      "unicorn/prefer-includes": "error",
      "unicorn/prefer-node-protocol": "error",
      "unicorn/prefer-string-starts-ends-with": "error",
    },
  },
  ...defineConfig({
    files: ["**/*.{ts,cts,mts}"],
    extends: [
      typescriptEslint.configs.recommendedTypeChecked,
      typescriptEslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parser: typescriptEslint.parser,
      parserOptions: {
        allowAutomaticSingleRunInference: true,
        // `make lint` shares one TS program between all the files. It needs
        // much less memory than one program per package, but it's slower when
        // linting a few files and it does not work with `--fix`, so editors,
        // lint-staged and `make fix` use the project service.
        ...(process.env.BABEL_ESLINT_FLAT_TSCONFIG
          ? { project: "./tsconfig.lint.json" }
          : {
              projectService: {
                allowDefaultProject: [
                  "packages/babel-helpers/src/helpers/applyDecs2305.ts",
                  "scripts/repo-utils/index.d.cts",
                  "scripts/babel-plugin-bit-decorator/types.d.ts",
                  "eslint/*/types.d.cts",
                ],
              },
            }),
      },
    },
    plugins: {
      "@typescript-eslint": typescriptEslint.plugin,
    },
    rules: {
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "no-dupe-class-members": "off",
      "@typescript-eslint/no-dupe-class-members": "error",
      "no-undef": "off",
      "no-redeclare": "off",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-ignore": {
            descriptionFormat: "^\\(Babel 7 vs Babel 8\\) .+$",
          },
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { disallowTypeAnnotations: false },
      ],
      "@typescript-eslint/no-use-before-define": [
        "error",
        {
          functions: false,
          classes: false,
          allowNamedExports: true,
        },
      ],
      "@typescript-eslint/no-base-to-string": [
        "error",
        {
          ignoredTypeNames: [
            "Error",
            "RegExp",
            "URL",
            "URLSearchParams",
            "SemVer",
          ],
        },
      ],
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        { ignoreArrowShorthand: true },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        {
          checksConditionals: false,
        },
      ],
      "require-await": "off",
      "@typescript-eslint/require-await": "error",

      // Todo: Investigate, for each of these, whether we want them
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-duplicate-type-constituents": "off",
      "@typescript-eslint/no-empty-function": "off",
      "@typescript-eslint/no-empty-interface": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-this-alias": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/prefer-for-of": "off",
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/unbound-method": "off",
      "prefer-rest-params": "off",

      // https://github.com/typescript-eslint/typescript-eslint/issues/5014
      "@typescript-eslint/no-inferrable-types": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-return": "off",

      // v8
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/no-unsafe-function-type": "off",
    },
  }),
  configPrettier,
  {
    files: sourceFiles("js,ts,cjs,mjs"),
    languageOptions: {
      globals: { PACKAGE_JSON: "readonly", USE_ESM: "readonly" },
    },
    rules: {
      "@babel/development/no-undefined-identifier": "error",
      "@babel/development/no-deprecated-clone": "error",
      "guard-for-in": "error",
      "import/extensions": ["error", "ignorePackages"],
      "import/no-unresolved": "error",
    },
  },
  {
    files: sourceFiles("js,ts,cjs,mjs"),
    ignores: [
      // These are bundled
      "packages/babel-parser/**/*.{js,ts}",
      "packages/babel-standalone/**/*.{js,ts}",
    ],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { includeTypes: true, devDependencies: false },
      ],
    },
  },
  {
    files: ["packages/*/test/*.tst.ts"],
    rules: {
      "import/no-extraneous-dependencies": "off",
    },
  },
  {
    files: [
      ...testFiles,
      "packages/babel-helper-transform-fixture-test-runner/src/helpers.{ts,js}",
      "test/**/*.js",
    ],
    ...pluginJest.configs["flat/recommended"],
    rules: {
      ...pluginJest.configs["flat/recommended"].rules,
      "jest/expect-expect": "off",
      "jest/no-standalone-expect": [
        "error",
        {
          additionalTestBlockFunctions: [
            "itBabel7",
            "itBabel7NoESM",
            "itBabel7NodeGte14NoESM",
            "itBabel8",
            "itESLint7",
            "itESLintGte8",
            "itNoESM",
            "itNoWin32",
            "itESM",
            "itNegate",
            "itSatisfies",
            "nodeGte8",
            "nodeGte10",
            "nodeGte14",
            "nodeGte12",
            "nodeGte20",
            "nodeLt23_6",
            "nodeGte23_6",
            "nodeGte12NoESM",
            "testFn",
          ].flatMap(testFnName => [testFnName, testFnName + ".each"]),
        },
      ],
      "jest/no-test-callback": "off",
      "jest/valid-describe": "off",
      "import/extensions": ["error", "always"],
      "import/no-extraneous-dependencies": "off",
      "no-restricted-imports": ["error", { patterns: ["**/src/**"] }],
    },
  },
  {
    files: testFiles,
    rules: {
      "n/no-unsupported-features/node-builtins": [
        "error",
        { version: "20.19.0", ignores: ["module"] },
      ],
      "@babel/development-internal/require-default-import-fallback": "error",
      "import/no-unresolved": "error",
    },
  },
  {
    files: [...sourceFiles("js,ts,mjs"), ...testFiles, "test/**/*.js"],
    ignores: [
      // @babel/register is the require() hook, so it will always be CJS-based
      "packages/babel-register/**/*.{js,ts}",
    ],
    rules: {
      "no-restricted-globals": ["error", ...cjsGlobals],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "semver",
              message:
                "semver's named exports are not recognized by the Node.js ESM-CJS interop.",
              importNames: Object.keys(require("semver")).filter(
                // We use it as a type import.
                name => name !== "SemVer"
              ),
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/babel-plugin-*/src/index.{js,ts}"],
    ignores: ["packages/babel-plugin-transform-regenerator/**/*.js"],
    rules: {
      "@babel/development/plugin-name": "error",
      eqeqeq: ["error", "always", { null: "ignore" }],
    },
  },
  {
    files: ["packages/babel-helpers/src/helpers/**.{js,ts}"],
    rules: {
      "no-var": "off",
      "comma-dangle": "off",
      "no-func-assign": "off",
      "prefer-spread": "off",
      "import/no-extraneous-dependencies": "off",
      "import/no-unresolved": "off",
      "@typescript-eslint/prefer-includes": "off",
      "@typescript-eslint/prefer-optional-chain": "off",
      "unicorn/prefer-includes": "off",
    },
  },
  {
    files: ["packages/babel-helpers/scripts/**.{js,ts}"],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: ["./packages/babel-helpers", "./"] },
      ],
    },
  },
  {
    files: ["packages/babel-traverse/scripts/**/*.js"],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: "./packages/babel-traverse" },
      ],
    },
  },
  {
    files: ["packages/babel-types/scripts/**/*.ts"],
    rules: {
      // Scripts import the package itself to get its built types
      "import/no-extraneous-dependencies": "off",
    },
  },
  {
    files: ["packages/babel-plugin-transform-runtime/scripts/build-dist.ts"],
    rules: {
      // The script imports the package itself to get its built types
      "import/no-extraneous-dependencies": "off",
    },
  },
  {
    files: ["packages/babel-plugin-transform-runtime/scripts/**/*.js"],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: "./packages/babel-plugin-transform-runtime" },
      ],
    },
  },
  {
    files: ["packages/babel-preset-env/data/**/*.js"],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: "./packages/babel-preset-env" },
      ],
    },
  },
  {
    files: ["packages/babel-types/scripts/**/*.js"],
    rules: {
      "import/no-extraneous-dependencies": [
        "error",
        { packageDir: ["./packages/babel-types", "./"] },
      ],
    },
  },
  {
    files: ["scripts/**/*.{js,cjs,mjs}"],
    rules: {
      "import/no-extraneous-dependencies": ["error", { packageDir: "./" }],
    },
  },
  {
    files: ["packages/babel-parser/typings/babel-parser.d.ts"],
    linterOptions: {
      reportUnusedDisableDirectives: "off",
    },
  },
  {
    files: ["Makefile.source.mjs"],
    rules: {
      "dot-notation": "off",
    },
  },
  {
    files: ["packages/babel-helpers/src/**/*.ts"],
    rules: {
      "@typescript-eslint/dot-notation": ["error", { allowKeywords: false }],
    },
  },
]);
