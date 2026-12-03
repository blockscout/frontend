# Home repo dependency — context

The home repo, [`blockscout/frontend-home`](https://github.com/blockscout/frontend-home), holds the developer
tools and configs this repo shares with the other frontend repositories. It is a dev dependency installed
from GitHub and pinned by commit, and its `prepare` script builds the tools at install. Nothing of a shared
tool or config is in this tree except what is this repo's own.

## What comes from home

What a tool checks, how to read its output and how it works are in its own `CONTEXT.md` in home. Each gets
one row here and nothing more. A wrong finding or a missing feature is fixed in home, and then the pin is
bumped here.

| What | Runs as | Context in home | Configuration here |
|---|---|---|---|
| `doc-links` | `pnpm lint:doc-links`, and a step of the Checks workflow | [the `doc-links` context](https://github.com/blockscout/frontend-home/blob/main/tools/doc-links/CONTEXT.md) | `doc-links.config.json` at the repo root. `src/toolkit/package` stays excluded: it is published to npm as its own package |
| The cspell base config | `pnpm lint:cspell`, the pre-commit hook, and a step of the Checks workflow | [the cspell config context](https://github.com/blockscout/frontend-home/blob/main/configs/cspell/CONTEXT.md) | `cspell.jsonc` at the repo root: the import, `gitignoreRoot`, the ignored paths and the words only this repo uses |
| `code-complexity` | `pnpm test:code-complexity`, and a step of the Checks workflow | [the `code-complexity` context](https://github.com/blockscout/frontend-home/blob/main/tools/code-complexity/CONTEXT.md) | `code-complexity.config.json` at the repo root: the scope, the caps and the base ref. `tools/code-complexity/vitest.config.ts` is the vitest config of the coverage run |
| `mutation-testing` | `pnpm test:mutation-testing`, the `mutation_tests` job of the Checks workflow, and the `stryker/well-formed-disable` rule in `eslint.config.mjs` | [the `mutation-testing` context](https://github.com/blockscout/frontend-home/blob/main/tools/mutation-testing/CONTEXT.md) | `mutation-testing.config.json` at the repo root: the budget, the timeouts and what Stryker's sandbox holds. `tools/mutation-testing/vitest.config.ts` is the vitest config of the run: it leaves out the primed-request specs |
| The CLI helpers | The `frontend-home/cli` library entry: the flag parser and the git diff helpers, imported by `tools/release`, `tools/playwright` and `tools/design-readout` | [`tools/cli` in home](https://github.com/blockscout/frontend-home/tree/main/tools/cli) | None. `tools/cli` here keeps the helpers only one tool uses |
| `home-bump` | `pnpm home:bump` | [the pin context](https://github.com/blockscout/frontend-home/blob/main/tools/home-bump/CONTEXT.md) | None |

## The pin

Move it with `pnpm home:bump [<commit-or-ref>]`, then commit the three files it changes. Why the pin is
written twice, which commit to pin and what to do when the command fails are in
[the pin context](https://github.com/blockscout/frontend-home/blob/main/tools/home-bump/CONTEXT.md).

- **Every install builds it, the Docker image's too.** The dependency stage of the `Dockerfile` installs
  dev dependencies, so the image build fetches home from GitHub and runs its `prepare`. A tool that makes
  that step slow is a reason to move home to a release tarball, not to commit build output here.
