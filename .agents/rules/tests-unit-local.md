---
description: Vitest unit tests in the Blockscout frontend — run commands and the shared and isolated projects
paths:
  - "**/*.spec.{ts,tsx}"
globs: "**/*.spec.ts,**/*.spec.tsx"
alwaysApply: false
---
# Unit tests in this repo

The general conventions are in home's `tests-unit` rule. This rule holds how this repo runs them, and wins where
the two disagree. The unit-test runner here is Vitest, and a test that renders in a browser is a Playwright
one.

## Run

```bash
pnpm test:vitest                                    # every spec, both projects
pnpm test:vitest <path>                             # one file or a directory
pnpm test:vitest --project isolated                 # one project: shared or isolated
pnpm test:vitest --changed <ref>                    # specs affected since a ref, origin/main for this branch; bare --changed: uncommitted edits only
```

## Shared and isolated projects

The file name picks the project. A `*.spec.ts(x)` runs in `shared`, where the specs on one worker share a
module registry. A spec that mocks a module or resets the registry is a `*.isolated.spec.ts(x)` and gets a
fresh registry. When a spec needs one, and what leaks between shared specs:
[Isolation](../../vitest/CONTEXT.md#isolation).
