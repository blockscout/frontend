---
description: Vitest unit tests in the Blockscout frontend — run commands and the shared and isolated projects
paths:
  - "**/*.spec.{ts,tsx}"
globs: "**/*.spec.ts,**/*.spec.tsx"
alwaysApply: false
---
# Unit tests in this repo

The local rule of home's `tests-unit` rule. The unit-test runner here is Vitest, and a test that renders in a
browser is a Playwright one.

## Run

```bash
pnpm test:vitest                                    # every spec, both projects
pnpm test:vitest <path>                             # one file or a directory
pnpm test:vitest --project isolated                 # one project: shared or isolated
pnpm test:vitest --changed <ref>                    # specs affected since a ref, origin/main for this branch; bare --changed: uncommitted edits only
```

## Shared and isolated projects

The file name picks the project. Before naming a spec, and before one mocks a module or resets the module
registry, read [Isolation](../../vitest/CONTEXT.md#isolation).
