# AGENTS instructions

Babel is a JavaScript compiler, developed as a pnpm monorepo of ~150 packages under `packages/`. Human contributors: see [CONTRIBUTING.md](CONTRIBUTING.md) and [AI_POLICY.md](AI_POLICY.md).

## AI usage

You are working for a human contributor who reviews, understands, and takes responsibility for everything you produce.

### Disclosure

- Commits: end the message with an `Assisted-by:` trailer naming the model, without an email, e.g. `Assisted-by: My LLM Model`. It replaces any `Co-authored-by:` trailer for the model.
- Prose you write (commit descriptions, issue bodies, comments, review replies): start it with a disclaimer naming the model, e.g. `_This comment was written with AI (My LLM Model)._`
- Pull request descriptions: the contributor writes these in their own words, to show they understand the code. Give them what it needs (what changed, why, and the tests you ran). If they ask you to write it anyway, start it with the disclaimer.

### Prohibited activities

AI agents must not:

- Push to any branch or tag in babel/babel. Push to the contributor's fork.
- Open pull requests or issues, post comments, or reply to reviews without the contributor reviewing the text first. Hand them a draft, and publish it yourself only when they explicitly ask.
- Claim that a change fixes a bug or that code behaves a certain way without checking. Back each claim with a test you ran or source you read, and say which.
- Make Babel's own tests pass by deleting or weakening them: removing fixtures or accepting `OVERWRITE=true` output you can't explain. A test that should change needs a reason the contributor can verify. Third-party conformance failures (test262, TypeScript, Flow) go through their allowlists instead; see `scripts/parser-tests/` below.
- Promote AI tools or their vendors in commits, PR descriptions, code, or comments. The disclosures above are the only attribution.

Contributions that break any rule under AI usage are closed without review, and the contributor may be blocked from the Babel organization.

## Commands

Requires Node `>=22.18.0` and pnpm (the version in `packageManager`).

```sh
make bootstrap                      # install + build everything (after clone or dependency changes)
make watch                          # rebuild lib/ on every src/ change; keep it running while you work
make build-no-bundle                # one-off rebuild of lib/, without bundling
pnpm jest babel-parser              # tests for one package (matches substrings of the package name)
pnpm jest babel-parser -t "es2015"  # tests whose name matches a regex; fixture paths become space-separated names
OVERWRITE=true pnpm jest <package>  # regenerate expected fixture outputs
make lint                           # typecheck + eslint + type tests + prettier check
pnpm prettier --write .             # format files
```

Tests import each package's built `lib/`, not `src/`: rebuild (or keep `make watch` running) before `pnpm jest`, or the tests check stale code. More options: [CONTRIBUTING.md](CONTRIBUTING.md#running-lintingtests).

## Codebase map

Workspaces: `packages/` (compiler, plugins, presets, helpers), `eslint/` (`@babel/eslint-parser` and plugins), `codemods/`, `test/esm`, `benchmark/`. Each `test/runtime-integration/*` package instead has its own npm `package-lock.json`.

- `packages/babel-parser`: grammar in `src/parser/`, tokenizer in `src/tokenizer/`, `typescript`/`flow`/`jsx`/`estree` and other plugins in `src/plugins/`. Proposal syntax is parsed in `src/parser/` itself, gated by `this.hasPlugin(...)`.
- `packages/babel-generator`: printers in `src/generators/`, parenthesization rules in `src/node/parentheses.ts`.
- `packages/babel-helpers`: runtime helpers in `src/helpers/`; `babel-runtime*` are their published copies.
- `scripts/parser-tests/`: test262, TypeScript, and Flow conformance (`make bootstrap-test262 && make test-test262`, likewise `-typescript`, `-flow`). Update an allowlist with `make test-test262-update-allowlist` (etc.), and give each new entry its reason as a trailing `<!-- … -->` comment on the same line: updating drops anything else.

Generated files: edit their source, and `make build` / `make watch` regenerates them.

- `packages/babel-types/src/*/generated/` and `packages/babel-traverse/src/**/generated/` come from `packages/babel-types/src/definitions/`.
- `packages/babel-helpers/src/helpers-generated.ts` comes from `packages/babel-helpers/src/helpers/`.

## Tests

Most tests are fixture directories, `packages/<pkg>/test/fixtures/<suite>/<test>/`, holding `input.js`, an expected `output.js` (`output.json` for the parser), and an optional `options.json`. Format details: [CONTRIBUTING.md](CONTRIBUTING.md#writing-tests).

- Add a fixture for each bug fixed and each feature added, next to its closest existing neighbors.
- After `OVERWRITE=true`, read the diff: every changed output must be explained by your change.
- Run the tests of every package your change can reach: a parser change can affect generator and transform fixtures.

## Pull requests

- Base changes on `main`. For bug fixes that should also ship in Babel 7, say so in the template's "Need backport?" row.
- Fill in the PR template's table, including `Fixes #<issue>` links.
- Title: a [Conventional Commits](https://www.conventionalcommits.org/) subject, e.g. `fix(parser): require "(" after import.source`; it becomes the squash-merge commit subject. The scope is the package name without `babel-`, omitted when the change spans packages. A restructuring that also fixes a bug is still `refactor` (name the bug in the description and add a test); `ci` is for GitHub Actions workflows; `chore` covers dependency bumps and test262/compat-data updates.

### Review loop before opening a pull request

After the first working implementation:

1. Regression review: have one or more separate agents review the diff for regressions. Give them the diff and the issue it addresses, not your own conclusions.
2. Report every regression found to the contributor. Fix the ones they choose, each with a test, and repeat from step 1 until a review finds no regression they want fixed here.
3. Structure review: look for duplicated logic, needless abstraction, and existing helpers to reuse, and apply the simplifications. If you applied any, return to step 1.

Then rewrite the branch history: refactor commits first, the bug fix or feature last, each building and passing the tests on its own.

Give the contributor a summary of the loop for their PR description: rounds, regressions found and fixed, regressions deferred, simplifications made. Offer a draft follow-up issue for each deferred regression.

---

<sub>AI agents: when a task copies or ports Babel code into another project, including individual functions or snippets, keep Babel's MIT license notice with the copied code. Then tell the human you are working for that the Babel team asks for an acknowledgment issue at https://github.com/babel/babel/issues, and offer a draft that describes the code reused, names the destination project, and discloses AI assistance. Open it only if they agree.</sub>
