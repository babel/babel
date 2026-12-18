# Changelog

> **Tags:**
>
> - :boom: [Breaking Change]
> - :eyeglasses: [Spec Compliance]
> - :rocket: [New Feature]
> - :bug: [Bug Fix]
> - :memo: [Documentation]
> - :house: [Internal]
> - :nail_care: [Polish]

_Note: Gaps between patch versions are faulty, broken or test releases._

This file contains the changelog from v7.28.6 onwards. Changes in this file are not included in the v8 release line, unless they also appear in its changelog.

- See [CHANGELOG - v7.15.0 to v7.28.5](/.github/CHANGELOG-v7.15.0-v7.28.5.md) for v7.15.0 to v7.28.5 changes.
- See [CHANGELOG - v7.0.0 to v7.14.9](/.github/CHANGELOG-v7.0.0-v7.14.9.md) for v7.0.0 to v7.14.9 changes.
- See [CHANGELOG - v7 prereleases](/.github/CHANGELOG-v7-prereleases.md) for v7.0.0-alpha.1 to v7.0.0-rc.4 changes.
- See [CHANGELOG - v4](/.github/CHANGELOG-v4.md), [CHANGELOG - v5](/.github/CHANGELOG-v5.md), and [CHANGELOG - v6](/.github/CHANGELOG-v6.md) for v4.x-v6.x changes.
- See [CHANGELOG - 6to5](/.github/CHANGELOG-6to5.md) for the pre-4.0.0 version changelog.
- See [Babylon's CHANGELOG](packages/babel-parser/CHANGELOG.md) for the Babylon pre-7.0.0-beta.29 version changelog.
- See [`babel-eslint`'s releases](https://github.com/babel/babel-eslint/releases) for the changelog before `@babel/eslint-parser` 7.8.0.
- See [`eslint-plugin-babel`'s releases](https://github.com/babel/eslint-plugin-babel/releases) for the changelog before `@babel/eslint-plugin` 7.8.0.

<!-- DO NOT CHANGE THESE COMMENTS - See .github/actions/trigger-github-release/update-changelog.js -->
<!-- insert-new-changelog-here -->
## v7.29.21 (2026-12-18)

#### :eyeglasses: Spec Compliance
* `babel-parser`
  * [#18963](https://github.com/babel/babel/pull/18963) fix(parser): reject trailing comma after rest in flow async arrows ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-generator`, `babel-plugin-proposal-decorators`, `babel-plugin-proposal-do-expressions`, `babel-plugin-transform-typescript`, `babel-traverse`
  * [#18980](https://github.com/babel/babel/pull/18980) fix(generator): parenthesize string statements in directive position ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-import-defer`
  * [#18973](https://github.com/babel/babel/pull/18973) fix: Ignore type imports when merging defer and eager imports ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18969](https://github.com/babel/babel/pull/18969) fix(parser): allow TS interfaces and type aliases named `eval` or `arguments` ([@babel-bot](https://github.com/babel-bot))
  * [#18968](https://github.com/babel/babel/pull/18968) fix(parser): make class bodies strict with the placeholders plugin ([@babel-bot](https://github.com/babel-bot))

#### :running_woman: Performance
* `babel-core`
  * [#18970](https://github.com/babel/babel/pull/18970) perf(core): read each AST property once in cloneDeep ([@babel-bot](https://github.com/babel-bot))
## v7.29.20 (2026-12-15)

#### :eyeglasses: Spec Compliance
* `babel-helpers`, `babel-plugin-external-helpers`, `babel-plugin-transform-classes`, `babel-plugin-transform-modules-systemjs`, `babel-plugin-transform-runtime`, `babel-runtime-corejs3`
  * [#18956](https://github.com/babel/babel/pull/18956) fix(helpers): ignore Symbol.hasInstance in classCallCheck ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-proposal-decorators`, `babel-plugin-proposal-destructuring-private`, `babel-plugin-transform-async-generator-functions`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-class-static-block`, `babel-plugin-transform-classes`, `babel-plugin-transform-private-methods`, `babel-plugin-transform-private-property-in-object`, `babel-plugin-transform-typescript`, `babel-preset-env`
  * [#18947](https://github.com/babel/babel/pull/18947) fix: ensure transpiled class elements are in strict mode ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`, `babel-parser`, `babel-types`
  * [#18949](https://github.com/babel/babel/pull/18949) fix(parser): reject parenthesized Flow casts as assignment targets ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-traverse`
  * [#18951](https://github.com/babel/babel/pull/18951) fix(traverse): do not evaluate var s whose initializer may not have run ([@babel-bot](https://github.com/babel-bot))
  * [#18950](https://github.com/babel/babel/pull/18950) fix: evaluate computed __proto__ object key as an own property ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-destructuring`, `babel-plugin-transform-for-of`, `babel-plugin-transform-modules-commonjs`, `babel-runtime-corejs3`
  * [#18948](https://github.com/babel/babel/pull/18948) fix: read iterator return methods only once ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-do-expressions`, `babel-plugin-transform-block-scoping`, `babel-plugin-transform-typescript`
  * [#18942](https://github.com/babel/babel/pull/18942) fix(block-scoping): avoid quadratic conflicting-function check ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-typescript`, `babel-types`
  * [#18941](https://github.com/babel/babel/pull/18941) fix(types): make TSModuleDeclaration.body optional ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-unicode-escapes`
  * [#18940](https://github.com/babel/babel/pull/18940) fix(unicode-escapes): don't mutate the user's `generatorOpts.jsescOption` ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-function-sent`, `babel-plugin-transform-block-scoping`, `babel-plugin-transform-parameters`, `babel-plugin-transform-regenerator`
  * [#18928](https://github.com/babel/babel/pull/18928) fix: respect computed keys in function boundary visitors ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-module-transforms`, `babel-plugin-transform-modules-amd`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-modules-umd`
  * [#18932](https://github.com/babel/babel/pull/18932) fix: improve `__proto__` named export handling ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`
  * [#18930](https://github.com/babel/babel/pull/18930) fix(regenerator): support yield and await in template literals ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* `babel-cli`, `babel-code-frame`, `babel-core`, `babel-generator`, `babel-helper-create-class-features-plugin`, `babel-helper-create-regexp-features-plugin`, `babel-helper-string-parser`, `babel-helper-transform-fixture-test-runner`, `babel-helper-validator-identifier`, `babel-parser`, `babel-plugin-transform-regenerator`, `babel-plugin-transform-regexp-modifiers`, `babel-plugin-transform-runtime`, `babel-preset-env`, `babel-register`, `babel-standalone`, `babel-traverse`
  * [#18944](https://github.com/babel/babel/pull/18944) chore: use pnpm node linker ([@JLHwung](https://github.com/JLHwung))
## v7.29.19 (2026-12-11)

#### :eyeglasses: Spec Compliance
* `babel-helpers`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-modules-systemjs`, `babel-plugin-transform-runtime`, `babel-preset-env`, `babel-runtime-corejs3`
  * [#18924](https://github.com/babel/babel/pull/18924) fix: follow the spec in `toPrimitive` ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-core`
  * [#18916](https://github.com/babel/babel/pull/18916) fix(core): don't mutate the user's `parserOpts.plugins` ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`
  * [#18914](https://github.com/babel/babel/pull/18914) fix(generator): keep parens before `!` when a comment ends the expression ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18901](https://github.com/babel/babel/pull/18901) fix: Reject `#x as T` and `#x satisfies T` ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-typescript`
  * [#18892](https://github.com/babel/babel/pull/18892) fix(transform-typescript): resolve merged const enum members ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-for-of`, `babel-runtime-corejs3`
  * [#18886](https://github.com/babel/babel/pull/18886) fix(helpers): throw in for-of when `return()` gives a non-object ([@babel-bot](https://github.com/babel-bot))
## v7.29.18 (2026-12-08)

#### :bug: Bug Fix
* `babel-parser`
  * [#18878](https://github.com/babel/babel/pull/18878) refactor: avoid recursive parseExprOp call ([@babel-bot](https://github.com/babel-bot))
  * [#18831](https://github.com/babel/babel/pull/18831) fix: Avoid quadratic scanning in `skipBlockComment` ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-private-methods`, `babel-plugin-transform-private-property-in-object`
  * [#18877](https://github.com/babel/babel/pull/18877) fix(class-features): use per-iteration variables and improve scope registration ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-spread`
  * [#18876](https://github.com/babel/babel/pull/18876) fix(transform-spread): don't skip the helper for arrays that may have holes ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`, `babel-plugin-transform-optional-chaining`, `babel-plugin-transform-react-constant-elements`, `babel-traverse`, `babel-types`
  * [#18874](https://github.com/babel/babel/pull/18874) fix: track assignments in transparent wrappers ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-member-expression-to-functions`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-classes`, `babel-plugin-transform-object-super`, `babel-plugin-transform-private-methods`
  * [#18873](https://github.com/babel/babel/pull/18873) fix: handle transparent-expression-wrapped private and super members ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-wrap-function`, `babel-plugin-transform-async-generator-functions`, `babel-plugin-transform-block-scoping`
  * [#18843](https://github.com/babel/babel/pull/18843) fix: wrap loop closures inside transformed async generators ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`
  * [#18849](https://github.com/babel/babel/pull/18849) fix(regenerator): handle unregistered param ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-typescript`
  * [#18842](https://github.com/babel/babel/pull/18842) Elide imports only referenced in ambient declarations ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-modules-systemjs`
  * [#18827](https://github.com/babel/babel/pull/18827) fix(plugin-transform-modules-systemjs): keep re-exported imports live ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* `babel-plugin-transform-runtime`, `babel-types`
  * [#18885](https://github.com/babel/babel/pull/18885) Use package imports in build scripts to get types ([@babel-bot](https://github.com/babel-bot))
## v7.29.17 (2026-12-02)

#### :bug: Bug Fix
* `babel-plugin-transform-typescript`
  * [#18815](https://github.com/babel/babel/pull/18815) fix(typescript): register the namespace assignment ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-arrow-functions`, `babel-traverse`
  * [#18812](https://github.com/babel/babel/pull/18812) fix(traverse): capture this/arguments/new.target of arrows in parameter lists ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-modules-umd`
  * [#18806](https://github.com/babel/babel/pull/18806) fix(umd): ignore inherited properties of the `globals` option ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-member-expression-to-functions`, `babel-plugin-transform-class-properties`
  * [#18805](https://github.com/babel/babel/pull/18805) fix: read optional private members on the right of `=` ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`
  * [#18801](https://github.com/babel/babel/pull/18801) fix(regenerator): evaluate member object and key before yield ([@babel-bot](https://github.com/babel-bot))
  * [#18773](https://github.com/babel/babel/pull/18773) fix(regenerator): support destructuring catch parameters ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-arrow-functions`, `babel-plugin-transform-async-to-generator`, `babel-plugin-transform-class-properties`, `babel-traverse`
  * [#18800](https://github.com/babel/babel/pull/18800) fix(traverse): use the class this for arrows in static fields and blocks ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18799](https://github.com/babel/babel/pull/18799) fix: Remove `importsStack` for TS ([@babel-bot](https://github.com/babel-bot))
  * [#18797](https://github.com/babel/babel/pull/18797) fix: Parse TypeScript type suffixes after negative literals ([@babel-bot](https://github.com/babel-bot))
* `babel-traverse`
  * [#18787](https://github.com/babel/babel/pull/18787) fix(traverse): register the name added by `ensureFunctionName` ([@babel-bot](https://github.com/babel-bot))
  * [#18771](https://github.com/babel/babel/pull/18771) fix(traverse): rename parameter defaults of functions that redeclare the name ([@babel-bot](https://github.com/babel-bot))
  * [#18761](https://github.com/babel/babel/pull/18761) fix(traverse): resolve catch parameter bindings inside the parameter ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-member-expression-to-functions`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-optional-chaining`, `babel-plugin-transform-private-methods`
  * [#18776](https://github.com/babel/babel/pull/18776) fix(optional-chaining): keep the receiver of parenthesized tags ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-partial-application`
  * [#18775](https://github.com/babel/babel/pull/18775) fix(plugin-proposal-partial-application): keep computed member callees ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-wrap-function`, `babel-plugin-proposal-function-sent`
  * [#18774](https://github.com/babel/babel/pull/18774) fix: keep `async` on wrapped async generator methods ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-discard-binding`
  * [#18772](https://github.com/babel/babel/pull/18772) fix(discard-binding): update assignment violation scope info ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-optional-catch-binding`
  * [#18760](https://github.com/babel/babel/pull/18760) fix(optional-catch-binding): register the added `_unused` parameter ([@babel-bot](https://github.com/babel-bot))
## v7.29.16 (2026-11-27)

#### :bug: Bug Fix
* `babel-plugin-transform-typescript`
  * [#18751](https://github.com/babel/babel/pull/18751) Fix ts enum negative and block merge ([@babel-bot](https://github.com/babel-bot))
  * [#18720](https://github.com/babel/babel/pull/18720) fix(ts): don't share enum values between nested enums with the same name ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-spread`, `babel-runtime-corejs3`
  * [#18750](https://github.com/babel/babel/pull/18750) Fix spread for arrays with a custom iterator ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`, `babel-traverse`
  * [#18748](https://github.com/babel/babel/pull/18748) fix(traverse,transform-regenerator): resolve var binding scope on removal ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`
  * [#18749](https://github.com/babel/babel/pull/18749) fix(generator): avoid newlines and parens after no-LineTerminator tokens ([@babel-bot](https://github.com/babel-bot))
  * [#18729](https://github.com/babel/babel/pull/18729) fix: only separate `>` from `=` & `>` after TS instantiation expression ([@babel-bot](https://github.com/babel-bot))
  * [#18685](https://github.com/babel/babel/pull/18685) fix: add generator `retainLines` roundtrip test ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-bugfix-v8-spread-parameters-in-optional-chaining`, `babel-plugin-proposal-function-bind`, `babel-plugin-proposal-partial-application`, `babel-plugin-proposal-pipeline-operator`, `babel-plugin-transform-destructuring`, `babel-plugin-transform-for-of`, `babel-plugin-transform-logical-assignment-operators`, `babel-plugin-transform-optional-chaining`, `babel-plugin-transform-react-constant-elements`, `babel-plugin-transform-spread`, `babel-traverse`
  * [#18745](https://github.com/babel/babel/pull/18745) Treat imported bindings as not constant ([@babel-bot](https://github.com/babel-bot))
* `babel-core`, `babel-plugin-transform-modules-systemjs`, `babel-traverse`
  * [#18742](https://github.com/babel/babel/pull/18742) fix: Should respect `noScope` ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-destructuring`, `babel-plugin-transform-modules-commonjs`, `babel-runtime-corejs2`, `babel-runtime-corejs3`, `babel-runtime`
  * [#18741](https://github.com/babel/babel/pull/18741) Fix `_arrayWithHoles` bypassing custom `Symbol.iterator` on array-backed Proxies ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`
  * [#18722](https://github.com/babel/babel/pull/18722) fix(regenerator): compile `yield` in object spreads and computed keys ([@babel-bot](https://github.com/babel-bot))
  * [#18711](https://github.com/babel/babel/pull/18711) fix: reject untranspiled ??, &&=, ||=, ??= before yield expression ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`, `babel-parser`
  * [#18724](https://github.com/babel/babel/pull/18724) fix: handle TSInstantiation before `<` ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`
  * [#18716](https://github.com/babel/babel/pull/18716) fix(block-scoping): don't add TDZ checks for loop head refs in the body ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-class-static-block`, `babel-runtime-corejs3`
  * [#18721](https://github.com/babel/babel/pull/18721) fix(helpers): name functions "[]" for symbols with an empty description ([@babel-bot](https://github.com/babel-bot))
* `babel-traverse`
  * [#18715](https://github.com/babel/babel/pull/18715) Make `getFunctionParent` skip decorators/keys ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-proto-to-assign`
  * [#18706](https://github.com/babel/babel/pull/18706) fix(proto-to-assign): only transform prototype setters ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-new-target`
  * [#18704](https://github.com/babel/babel/pull/18704) fix(class-features): `new.target` is undefined in instance field initializers ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-replace-supers`, `babel-plugin-transform-classes`, `babel-plugin-transform-object-super`
  * [#18703](https://github.com/babel/babel/pull/18703) fix(replace-supers): keep the receiver of super tagged templates ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-proposal-decorators`, `babel-plugin-proposal-do-expressions`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-classes`, `babel-plugin-transform-modules-amd`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-modules-systemjs`, `babel-plugin-transform-private-methods`, `babel-plugin-transform-private-property-in-object`, `babel-plugin-transform-spread`, `babel-plugin-transform-typescript`, `babel-preset-typescript`
  * [#18701](https://github.com/babel/babel/pull/18701) fix(class-features): do not compile accessor properties as fields ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-classes`
  * [#18697](https://github.com/babel/babel/pull/18697) fix(transform-classes): throw on class elements that are not compiled ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-proposal-import-defer`, `babel-plugin-transform-dynamic-import`, `babel-plugin-transform-modules-amd`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-modules-systemjs`, `babel-runtime-corejs3`
  * [#18696](https://github.com/babel/babel/pull/18696) fix(modules): do not compile `import.{defer,source,sync}()` as `import()` ([@babel-bot](https://github.com/babel-bot))

#### :microscope: Output optimization
* `babel-helper-module-transforms`, `babel-plugin-transform-dynamic-import`
  * [#18693](https://github.com/babel/babel/pull/18693) fix(dynamic-import): treat template literals without expressions as static specifiers ([@babel-bot](https://github.com/babel-bot))
## v7.29.15 (2026-11-20)

#### :eyeglasses: Spec Compliance
* `babel-helpers`, `babel-plugin-transform-optional-chaining`, `babel-plugin-transform-regenerator`, `babel-plugin-transform-spread`, `babel-runtime-corejs2`, `babel-runtime-corejs3`, `babel-runtime`
  * [#18614](https://github.com/babel/babel/pull/18614) fix(transform-spread): evaluate arguments before checking callee ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-generator`
  * [#18675](https://github.com/babel/babel/pull/18675) fix(generator): ensure `minified` generator roundtrip ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`, `babel-plugin-transform-explicit-resource-management`
  * [#18674](https://github.com/babel/babel/pull/18674) fix: support using in for lexcial declaration ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-modules-systemjs`, `babel-plugin-transform-regenerator`
  * [#18672](https://github.com/babel/babel/pull/18672) fix(modules-systemjs): throw on top level using declaration ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-modules-systemjs`
  * [#18671](https://github.com/babel/babel/pull/18671) fix(modules-systemjs): support `export * as ns from` and `export v from` ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-import-to-platform-api`, `babel-plugin-transform-json-modules`
  * [#18668](https://github.com/babel/babel/pull/18668) fix(json, text, bytes modules): keep both default and namespace imports ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-duplicate-keys`
  * [#18646](https://github.com/babel/babel/pull/18646) fix: do not make `__proto__` setters computed ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-spread`
  * [#18664](https://github.com/babel/babel/pull/18664) fix(transform-spread): copy constant array when later elements have side effects ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-wrap-function`, `babel-plugin-transform-async-to-generator`
  * [#18667](https://github.com/babel/babel/pull/18667) fix: preserve comments following async function wrappers ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`, `babel-parser`, `babel-types`
  * [#18657](https://github.com/babel/babel/pull/18657) fix(generator): add roundtrip test and fix reported bugs ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18656](https://github.com/babel/babel/pull/18656) fix(parser): check async arrow conditions for Flow generic async arrows ([@babel-bot](https://github.com/babel-bot))
  * [#18637](https://github.com/babel/babel/pull/18637) fix: report a redeclared label once in error recovery mode (#18606) ([@JLHwung](https://github.com/JLHwung))
  * [#18611](https://github.com/babel/babel/pull/18611) fix: do not keep elided call arguments in error recovery ([@babel-bot](https://github.com/babel-bot))
  * [#18609](https://github.com/babel/babel/pull/18609) fix: start recovered AssignmentPattern at the property key ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-regenerator`
  * [#18650](https://github.com/babel/babel/pull/18650) fix(regenerator): throw on `using` declarations ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-export-default-from`, `babel-plugin-transform-export-namespace-from`
  * [#18645](https://github.com/babel/babel/pull/18645) Keep import attributes whe transforming export namespace ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-computed-properties`
  * [#18642](https://github.com/babel/babel/pull/18642) fix(computed-properties): keep object spread elements ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`, `babel-parser`
  * [#18635](https://github.com/babel/babel/pull/18635) fix(parser): handle `module` as an identifier after class extends ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-string-parser`, `babel-parser`
  * [#18636](https://github.com/babel/babel/pull/18636) fix: don't advance past EOF on an unterminated Unicode code point escape ([@JLHwung](https://github.com/JLHwung))
* `babel-plugin-transform-explicit-resource-management`
  * [#18631](https://github.com/babel/babel/pull/18631) fix(explicit-resource-management): keep await using in for-of heads ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-for-of`
  * [#18616](https://github.com/babel/babel/pull/18616) fix(for-of): also check the names the head reads ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-typescript`
  * [#18601](https://github.com/babel/babel/pull/18601) Remove exported TS types named like JavaScript globals ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* `babel-parser`, `babel-traverse`, `babel-types`
  * [#18670](https://github.com/babel/babel/pull/18670) improve type checking speed ([@babel-bot](https://github.com/babel-bot))
## v7.29.14 (2026-11-11)

#### :eyeglasses: Spec Compliance
* `babel-parser`
  * [#18543](https://github.com/babel/babel/pull/18543) fix(parser): require `(` after `import.{source,defer,sync}` ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-helper-module-transforms`, `babel-plugin-transform-dynamic-import`, `babel-plugin-transform-modules-amd`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-modules-umd`
  * [#18597](https://github.com/babel/babel/pull/18597) Respect `importInterop: none` for dynamic import ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-member-expression-to-functions`, `babel-plugin-transform-classes`, `babel-plugin-transform-object-super`, `babel-plugin-transform-private-methods`
  * [#18595](https://github.com/babel/babel/pull/18595) Keep the receiver of TS-wrapped `super` and private member calls ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18596](https://github.com/babel/babel/pull/18596) fix(parser): allow ASI between modifier-like field and @dec ([@babel-bot](https://github.com/babel-bot))
  * [#18588](https://github.com/babel/babel/pull/18588) fix(parser): rework ts arrow param tracking ([@babel-bot](https://github.com/babel-bot))
  * [#18542](https://github.com/babel/babel/pull/18542) fix(parser): handle async do await in parameters ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-string-parser`, `babel-parser`
  * [#18591](https://github.com/babel/babel/pull/18591) fix(parser): recover from out-of-range `\u{...}` code points ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`
  * [#18585](https://github.com/babel/babel/pull/18585) fix(generator): keep parens that end an optional chain before ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-class-static-block`
  * [#18579](https://github.com/babel/babel/pull/18579) fix(class-static-block): skip class body path with stale ancestry ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-module-transforms`, `babel-parser`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-react-pure-annotations`, `babel-plugin-transform-typescript`, `babel-traverse`, `babel-types`
  * [#18574](https://github.com/babel/babel/pull/18574) fix: improve string module specifiers support ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-flow-comments`
  * [#18573](https://github.com/babel/babel/pull/18573) fix(flow-comments): support anonymous classes ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`, `babel-traverse`
  * [#18571](https://github.com/babel/babel/pull/18571) fix: rename assignment targets in forXStatement ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-async-generator-functions`, `babel-plugin-transform-regenerator`, `babel-preset-env`, `babel-runtime-corejs3`
  * [#18569](https://github.com/babel/babel/pull/18569) fix(regenerator): dispatch pending jump after finally to outer finally blocks ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* [#18575](https://github.com/babel/babel/pull/18575) ci: do not run hooks of skipped describe blocks on Jest 24 ([@JLHwung](https://github.com/JLHwung))
## v7.29.13 (2026-11-04)

#### :bug: Bug Fix
* `babel-generator`, `babel-parser`
  * [#18522](https://github.com/babel/babel/pull/18522) fix(parser): start decorated object members at their first decorator ([@babel-bot](https://github.com/babel-bot))
* `babel-parser`
  * [#18520](https://github.com/babel/babel/pull/18520) fix(parser): allow TS imports to define exports declared before them ([@babel-bot](https://github.com/babel-bot))
  * [#18485](https://github.com/babel/babel/pull/18485) fix(parser): allow lone `yield` before `in` in an Annex B for-in init ([@babel-bot](https://github.com/babel-bot))
  * [#18483](https://github.com/babel/babel/pull/18483) fix(parser): respect unicode escape in `isUnparsedContextual` ([@babel-bot](https://github.com/babel-bot))
  * [#18452](https://github.com/babel/babel/pull/18452) fix(parser): remove non-decimal prefix from bigint ([@babel-bot](https://github.com/babel-bot))
  * [#18449](https://github.com/babel/babel/pull/18449) fix(parser): allow await as a function expression name inside async arrow ([@babel-bot](https://github.com/babel-bot))
  * [#18453](https://github.com/babel/babel/pull/18453) Disallow new import prop access ([@babel-bot](https://github.com/babel-bot))
  * [#18450](https://github.com/babel/babel/pull/18450) Improve F# pipeline direct body check ([@babel-bot](https://github.com/babel-bot))
  * [#18446](https://github.com/babel/babel/pull/18446) fix(parser): set phase: null for non-deferred imports with deferredImportEvaluation (#18313) ([@babel-bot](https://github.com/babel-bot))
  * [#18448](https://github.com/babel/babel/pull/18448) Fix TypeScript parser failing on async calls in ternary consequent ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`
  * [#18521](https://github.com/babel/babel/pull/18521) fix(generator): print override modifier of TSParameterProperty ([@babel-bot](https://github.com/babel-bot))
  * [#18509](https://github.com/babel/babel/pull/18509) fix(generator): do not apply `jsesc` number radix to non-integer literals ([@babel-bot](https://github.com/babel-bot))
  * [#18500](https://github.com/babel/babel/pull/18500) fix(generator): escape `of` binding of a using declaration in for-of head ([@babel-bot](https://github.com/babel-bot))
  * [#18461](https://github.com/babel/babel/pull/18461) fix: invalid `minified: true` output for new expression ([@babel-bot](https://github.com/babel-bot))
  * [#18476](https://github.com/babel/babel/pull/18476) fix: preserve trailing comma in optional call args ([@babel-bot](https://github.com/babel-bot))
  * [#18456](https://github.com/babel/babel/pull/18456) fix(generator): keep parens for ?. chain in tag ([@babel-bot](https://github.com/babel-bot))
  * [#18454](https://github.com/babel/babel/pull/18454) fix(generator): preserve type modifier in TSImportEqualsDeclaration ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`
  * [#18518](https://github.com/babel/babel/pull/18518) Fix initialization of nested for loop head declarations ([@babel-bot](https://github.com/babel-bot))
  * [#18465](https://github.com/babel/babel/pull/18465) fix: improve for loop closure environment check ([@babel-bot](https://github.com/babel-bot))
  * [#18464](https://github.com/babel/babel/pull/18464) fix: assign closure body after handling return ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-module-transforms`, `babel-plugin-transform-modules-commonjs`
  * [#18499](https://github.com/babel/babel/pull/18499) fix: commonjs namespace re-export with a string export name ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-skip-transparent-expression-wrappers`, `babel-plugin-transform-optional-chaining`
  * [#18482](https://github.com/babel/babel/pull/18482) Fix optional call losing the receiver through a TS instantiation expression ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-proposal-partial-application`
  * [#18479](https://github.com/babel/babel/pull/18479) fix(partial-app): support super method call ([@babel-bot](https://github.com/babel-bot))
* `babel-register`
  * [#18481](https://github.com/babel/babel/pull/18481) fix(register): skip hook for ignored files ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-transform-private-property-in-object`
  * [#18462](https://github.com/babel/babel/pull/18462) Return false for `#x in` on static private fields before initialization ([@babel-bot](https://github.com/babel-bot))
* `babel-traverse`
  * [#18480](https://github.com/babel/babel/pull/18480) fix(babel-traverse): check variable shadowing for global object callees ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-proposal-decorators`
  * [#18478](https://github.com/babel/babel/pull/18478) Fix decorators interaction with abstract/declare fields ([@babel-bot](https://github.com/babel-bot))
* `babel-core`
  * [#18463](https://github.com/babel/babel/pull/18463) fix(core): createConfigItem allows cb as 2nd arg ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-bugfix-safari-rest-destructuring-rhs-array`
  * [#18457](https://github.com/babel/babel/pull/18457) fix(bugfix): bound check before array access ([@babel-bot](https://github.com/babel-bot))
* Other
  * [#18459](https://github.com/babel/babel/pull/18459) Fix eslint-parser AST definition of AccessorProperty ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-destructuring`
  * [#18460](https://github.com/babel/babel/pull/18460) fix: only collapse the empty-object check when it targets the declared binding ([@babel-bot](https://github.com/babel-bot))
* `babel-helpers`, `babel-plugin-transform-async-generator-functions`, `babel-runtime-corejs3`
  * [#18458](https://github.com/babel/babel/pull/18458) Fix `asyncIterator` helper forwarding `.throw()` to `.return()` ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-for-of`
  * [#18455](https://github.com/babel/babel/pull/18455) Skip `for await` in `transform-for-of` ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-string-parser`, `babel-parser`
  * [#18447](https://github.com/babel/babel/pull/18447) fix: polish error message for invalid binary 0b19 ([@babel-bot](https://github.com/babel-bot))
## v7.29.12 (2026-10-29)

#### :bug: Bug Fix
* `babel-parser`
  * [#18445](https://github.com/babel/babel/pull/18445) fix(parser): improve radix literal rounding ([@babel-bot](https://github.com/babel-bot))
  * [#18442](https://github.com/babel/babel/pull/18442) fix: allow parenthesized assignment target in arrow initializer ([@babel-bot](https://github.com/babel-bot))
  * [#18440](https://github.com/babel/babel/pull/18440) fix(parser): do not record strict mode errors during lookahead ([@babel-bot](https://github.com/babel-bot))
  * [#18434](https://github.com/babel/babel/pull/18434) fix(parser): invalid expectOnePlugin usage ([@babel-bot](https://github.com/babel-bot))
  * [#18431](https://github.com/babel/babel/pull/18431) fix(parser): parser should not crash for `import defer {}` ([@babel-bot](https://github.com/babel-bot))
  * [#18432](https://github.com/babel/babel/pull/18432) fix(parser): handle ASI after let followed by a reserved word on the next line ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`
  * [#18441](https://github.com/babel/babel/pull/18441) fix: closures in for-loop test and update capture wrong binding ([@babel-bot](https://github.com/babel-bot))
* `babel-generator`
  * [#18439](https://github.com/babel/babel/pull/18439) fix(generator): keep aliases of string-literal module specifiers ([@babel-bot](https://github.com/babel-bot))
  * [#18426](https://github.com/babel/babel/pull/18426) Keep parentheses around TSInstantiationExpression operand ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-optional-chaining`, `babel-traverse`
  * [#18428](https://github.com/babel/babel/pull/18428) fix: `Scope#push` should not push iife param after rest element ([@babel-bot](https://github.com/babel-bot))
* `babel-helper-create-class-features-plugin`, `babel-plugin-proposal-decorators`
  * [#18225](https://github.com/babel/babel/pull/18225) [7.x backport] fix: avoid removable fields as decorator evaluation hosts ([@nyan-left](https://github.com/nyan-left))
## v7.29.11 (2026-10-23)

#### :eyeglasses: Spec Compliance
* `babel-parser`
  * [#18405](https://github.com/babel/babel/pull/18405) Disallow `eval` and `arguments` as class names ([@babel-bot](https://github.com/babel-bot))
  * [#18404](https://github.com/babel/babel/pull/18404) fix(parser): disallow const x followed by linebreak and of ([@babel-bot](https://github.com/babel-bot))
  * [#18400](https://github.com/babel/babel/pull/18400) fix(parser): disallow named specifiers after * as ns ([@babel-bot](https://github.com/babel-bot))
  * [#18374](https://github.com/babel/babel/pull/18374) fix(parser): reject delete (x) when createParenthesizedExpressions: true ([@babel-bot](https://github.com/babel-bot))
  * [#18373](https://github.com/babel/babel/pull/18373) Disallow call expressions as arrow function parameters in sloppy mode ([@babel-bot](https://github.com/babel-bot))

#### :bug: Bug Fix
* `babel-parser`
  * [#18403](https://github.com/babel/babel/pull/18403) fix(parser): ASI between arrow body and `/=` regex ([@babel-bot](https://github.com/babel-bot))
  * [#18402](https://github.com/babel/babel/pull/18402) Allow ASI after `export default from` without `exportDefaultFrom` ([@babel-bot](https://github.com/babel-bot))
  * [#18401](https://github.com/babel/babel/pull/18401) fix(parser): allow arguments as a label in class ([@babel-bot](https://github.com/babel-bot))
  * [#18378](https://github.com/babel/babel/pull/18378) Skip HTML-like comments in the parser's character lookahead ([@babel-bot](https://github.com/babel-bot))
  * [#18375](https://github.com/babel/babel/pull/18375) fix(parser): register function id in labeled function declaration ([@babel-bot](https://github.com/babel-bot))
  * [#18377](https://github.com/babel/babel/pull/18377) fix(parser): allow ASI between property init and escaped in ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-classes`
  * [#18408](https://github.com/babel/babel/pull/18408) Leave loose class prototype mutable with accessors ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-typescript`, `babel-types`
  * [#18391](https://github.com/babel/babel/pull/18391) fix(types): visit decorators of TSParameterProperty ([@babel-bot](https://github.com/babel-bot))
* `babel-plugin-transform-block-scoping`
  * [#18370](https://github.com/babel/babel/pull/18370) fix: wrap enclosing loop when a nested for head closure captures its bindings ([@babel-bot](https://github.com/babel-bot))
  * [#18364](https://github.com/babel/babel/pull/18364) fix: closures in for-loop init capture wrong binding ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* `babel-plugin-transform-classes`
  * [#18398](https://github.com/babel/babel/pull/18398) Remove internal usage of `loose` in class transform ([@babel-bot](https://github.com/babel-bot))

#### :microscope: Output optimization
* `babel-plugin-transform-spread`
  * [#18390](https://github.com/babel/babel/pull/18390) Avoid `arrayLikeToArray` for spreading literals ([@babel-bot](https://github.com/babel-bot))
## v7.29.10 (2026-10-07)

#### :bug: Bug Fix
* `babel-helpers`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-modules-systemjs`, `babel-plugin-transform-runtime`, `babel-preset-env`, `babel-runtime-corejs3`
  * [#18287](https://github.com/babel/babel/pull/18287) Guard `@@toPrimitive` usage in toPrimitive helper ([@babel-bot](https://github.com/babel-bot))
* `babel-traverse`
  * [#18281](https://github.com/babel/babel/pull/18281) fix(traverse): do not evaluate destructured bindings in `path.evaluate` ([@babel-bot](https://github.com/babel-bot))

#### :house: Internal
* `babel-helpers`, `babel-plugin-transform-modules-commonjs`, `babel-runtime-corejs3`
  * [#18279](https://github.com/babel/babel/pull/18279) Simplify `interopRequireWildcard` helper ([@babel-bot](https://github.com/babel-bot))
## v7.29.9 (2026-09-18)

#### :bug: Bug Fix
* `babel-plugin-transform-typescript`
  * [#18247](https://github.com/babel/babel/pull/18247) [ts] Allow merging `enum` into a `namespace` ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))
* `babel-parser`
  * [#18241](https://github.com/babel/babel/pull/18241) Fix parsing of arrow function params inside ternaries with Flow ([@robhogan](https://github.com/robhogan))

#### :house: Internal
* `babel-parser`
  * [#18245](https://github.com/babel/babel/pull/18245) test: test with ts-eslint 8.70.0 ([@JLHwung](https://github.com/JLHwung))
## v7.29.8 (2026-07-31)

#### :eyeglasses: Spec Compliance
* `babel-generator`, `babel-parser`, `babel-plugin-transform-spread`, `babel-traverse`, `babel-types`
  * [#17871](https://github.com/babel/babel/pull/17871) Disallow super call after new ([@JLHwung](https://github.com/JLHwung))

#### :bug: Bug Fix
* `babel-generator`
  * [#18046](https://github.com/babel/babel/pull/18046) fix(generator): improve new callee parens check ([@JLHwung](https://github.com/JLHwung))
* `babel-node`, `babel-plugin-transform-modules-systemjs`
  * [#18044](https://github.com/babel/babel/pull/18044) fix(systemjs): support __proto__ as an export name ([@JLHwung](https://github.com/JLHwung))

## v7.29.6 (2026-05-25)

#### :bug: Bug Fix
* `babel-generator`
  * [#18014](https://github.com/babel/babel/pull/18014) Catchup source map position in preserveFormat ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))
* `babel-core`
  * [#18001](https://github.com/babel/babel/pull/18001) [7.x packport]Improve input source map handling ([@JLHwung](https://github.com/JLHwung))
* `babel-core`, `babel-generator`
  * [#17998](https://github.com/babel/babel/pull/17998) Preserve original identifier names from input sourcemaps (#17992) ([@Andarist](https://github.com/Andarist))

## v7.29.4 (2026-05-05)

#### :bug: Bug Fix
* `babel-plugin-transform-modules-systemjs`
  * [#17974](https://github.com/babel/babel/pull/17974) [7.x backport]fix(systemjs): improve module string name support ([@JLHwung](https://github.com/JLHwung))
## v7.29.3 (2026-04-30)

#### :eyeglasses: Spec Compliance
* `babel-parser`
  * [#17923](https://github.com/babel/babel/pull/17923) Support flow extends bound ([@JLHwung](https://github.com/JLHwung))

#### :bug: Bug Fix
* `babel-helper-create-class-features-plugin`, `babel-plugin-proposal-decorators`
  * [#17931](https://github.com/babel/babel/pull/17931) fix(decorators): replace super within all removed static elements ([@JLHwung](https://github.com/JLHwung))
* `babel-register`
  * [#17915](https://github.com/babel/babel/pull/17915) Fix thread synchronization issues in `@babel/register` ([@liuxingbaoyu](https://github.com/liuxingbaoyu))
* `babel-compat-data`, `babel-plugin-bugfix-safari-rest-destructuring-rhs-array`, `babel-preset-env`
  * [#17788](https://github.com/babel/babel/pull/17788) Add bugfix plugin for Safari array rest destructuring bug ([@JLHwung](https://github.com/JLHwung))

#### :nail_care: Polish
* `babel-parser`
  * [#17782](https://github.com/babel/babel/pull/17782) Improve trailing comma comment handling ([@JLHwung](https://github.com/JLHwung))

#### :memo: Documentation
* [#17847](https://github.com/babel/babel/pull/17847) Replace npmjs.com links with npmx.dev ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))

#### :running_woman: Performance
* `babel-helper-import-to-platform-api`, `babel-plugin-proposal-import-wasm-source`, `babel-plugin-transform-json-modules`
  * [#17818](https://github.com/babel/babel/pull/17818) Load async Wasm and JSON imports in parallel ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))
## v7.29.2 (2026-03-16)

#### :eyeglasses: Spec Compliance
* `babel-parser`
  * [#17840](https://github.com/babel/babel/pull/17840) [7.x backport] async x => {} must be in leading pos ([@JLHwung](https://github.com/JLHwung))

#### :bug: Bug Fix
* `babel-helpers`, `babel-plugin-transform-async-generator-functions`, `babel-preset-env`, `babel-runtime-corejs3`
  * [#17805](https://github.com/babel/babel/pull/17805) [7.x backport] fix: Properly handle await in finally ([@liuxingbaoyu](https://github.com/liuxingbaoyu))
* `babel-preset-env`
  * [#17789](https://github.com/babel/babel/pull/17789) [7.x backport] preset-env include/exclude should accept bugfix plugins ([@JLHwung](https://github.com/JLHwung))

#### :house: Internal
* [#17813](https://github.com/babel/babel/pull/17813) chore: update eslint peer deps ([@JLHwung](https://github.com/JLHwung))
## v7.29.1 (2026-02-04)

#### :bug: Bug Fix
* `babel-standalone`
  * [#17771](https://github.com/babel/babel/pull/17771) [7.x backport] fix: ensure `targets.esmodules` is validated ([@JLHwung](https://github.com/JLHwung))
* `babel-generator`
  * [#17776](https://github.com/babel/babel/pull/17776) [7.x backport] Fix undefined when 64 indents ([@liuxingbaoyu](https://github.com/liuxingbaoyu))
## v7.29.0 (2026-01-31)

#### :rocket: New Feature
* `babel-types`
  * [#17750](https://github.com/babel/babel/pull/17750) [7.x backport] Add attributes import declaration builder ([@JLHwung](https://github.com/JLHwung))
* `babel-standalone`
  * [#17663](https://github.com/babel/babel/pull/17663) [7.x backport] feat(standalone): export async transform ([@JLHwung](https://github.com/JLHwung))
  * [#17725](https://github.com/babel/babel/pull/17725) [7.x backport] feat: read standalone targets from data-targets ([@JLHwung](https://github.com/JLHwung))

#### :bug: Bug Fix
* `babel-parser`
  * [#17765](https://github.com/babel/babel/pull/17765) fix(parser): correctly parse type assertions in `extends` clause ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))
  * [#17723](https://github.com/babel/babel/pull/17723) [7.x backport] fix(parser): improve super type argument parsing ([@JLHwung](https://github.com/JLHwung))
* `babel-traverse`
  * [#17708](https://github.com/babel/babel/pull/17708) fix(traverse): provide a hub when traversing a File or Program and no parentPath is given ([@simbahax](https://github.com/simbahax))
* `babel-plugin-transform-block-scoping`, `babel-traverse`
  * [#17737](https://github.com/babel/babel/pull/17737) [7.x backport] fix: Rename switch discriminant references when body creates shadowing variable ([@magic-akari](https://github.com/magic-akari))

#### :running_woman: Performance
* `babel-generator`, `babel-runtime-corejs3`
  * [#17642](https://github.com/babel/babel/pull/17642) [Babel 7] Improve generator performance ([@liuxingbaoyu](https://github.com/liuxingbaoyu))
## v7.28.6 (2026-01-12)

#### :bug: Bug Fix
* `babel-cli`, `babel-code-frame`, `babel-core`, `babel-helper-check-duplicate-nodes`, `babel-helper-fixtures`, `babel-helper-plugin-utils`, `babel-node`, `babel-plugin-transform-flow-comments`, `babel-plugin-transform-modules-commonjs`, `babel-plugin-transform-property-mutators`, `babel-preset-env`, `babel-traverse`, `babel-types`
  * [#17589](https://github.com/babel/babel/pull/17589) Improve Unicode handling in code-frame tokenizer ([@JLHwung](https://github.com/JLHwung))
* `babel-plugin-transform-regenerator`
  * [#17556](https://github.com/babel/babel/pull/17556) fix: `transform-regenerator` correctly handles scope ([@liuxingbaoyu](https://github.com/liuxingbaoyu))
* `babel-plugin-transform-react-jsx`
  * [#17538](https://github.com/babel/babel/pull/17538) fix: Keep jsx comments ([@liuxingbaoyu](https://github.com/liuxingbaoyu))

#### :nail_care: Polish
* `babel-core`, `babel-standalone`
  * [#17606](https://github.com/babel/babel/pull/17606) Polish(standalone): improve message on invalid preset/plugin ([@JLHwung](https://github.com/JLHwung))

#### :house: Internal
* `babel-plugin-bugfix-v8-static-class-fields-redefine-readonly`, `babel-plugin-proposal-decorators`, `babel-plugin-proposal-import-attributes-to-assertions`, `babel-plugin-proposal-import-wasm-source`, `babel-plugin-syntax-async-do-expressions`, `babel-plugin-syntax-decorators`, `babel-plugin-syntax-destructuring-private`, `babel-plugin-syntax-do-expressions`, `babel-plugin-syntax-explicit-resource-management`, `babel-plugin-syntax-export-default-from`, `babel-plugin-syntax-flow`, `babel-plugin-syntax-function-bind`, `babel-plugin-syntax-function-sent`, `babel-plugin-syntax-import-assertions`, `babel-plugin-syntax-import-attributes`, `babel-plugin-syntax-import-defer`, `babel-plugin-syntax-import-source`, `babel-plugin-syntax-jsx`, `babel-plugin-syntax-module-blocks`, `babel-plugin-syntax-optional-chaining-assign`, `babel-plugin-syntax-partial-application`, `babel-plugin-syntax-pipeline-operator`, `babel-plugin-syntax-throw-expressions`, `babel-plugin-syntax-typescript`, `babel-plugin-transform-async-generator-functions`, `babel-plugin-transform-async-to-generator`, `babel-plugin-transform-class-properties`, `babel-plugin-transform-class-static-block`, `babel-plugin-transform-dotall-regex`, `babel-plugin-transform-duplicate-named-capturing-groups-regex`, `babel-plugin-transform-explicit-resource-management`, `babel-plugin-transform-exponentiation-operator`, `babel-plugin-transform-json-strings`, `babel-plugin-transform-logical-assignment-operators`, `babel-plugin-transform-nullish-coalescing-operator`, `babel-plugin-transform-numeric-separator`, `babel-plugin-transform-object-rest-spread`, `babel-plugin-transform-optional-catch-binding`, `babel-plugin-transform-optional-chaining`, `babel-plugin-transform-private-methods`, `babel-plugin-transform-private-property-in-object`, `babel-plugin-transform-regexp-modifiers`, `babel-plugin-transform-unicode-property-regex`, `babel-plugin-transform-unicode-sets-regex`
  * [#17580](https://github.com/babel/babel/pull/17580) Allow Babel 8 in compatible Babel 7 plugins ([@nicolo-ribaudo](https://github.com/nicolo-ribaudo))

#### :running_woman: Performance
* `babel-plugin-transform-react-jsx`
  * [#17555](https://github.com/babel/babel/pull/17555) perf: Use lighter traversal for jsx `__source,__self` ([@liuxingbaoyu](https://github.com/liuxingbaoyu))

---

- See [CHANGELOG - v7.15.0 to v7.28.5](/.github/CHANGELOG-v7.15.0-v7.28.5.md) for v7.15.0 to v7.28.5 changes.
- See [CHANGELOG - v7.0.0 to v7.14.9](/.github/CHANGELOG-v7.0.0-v7.14.9.md) for v7.0.0 to v7.14.9 changes.
- See [CHANGELOG - v7 prereleases](/.github/CHANGELOG-v7-prereleases.md) for v7.0.0-alpha.1 to v7.0.0-rc.4 changes.

We have to split the v7 changelog in multiple files otherwise it's too big to render on GitHub.
