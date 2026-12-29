# Frontend application for Blockscout

This repo is a child of the home repo, [`blockscout/frontend-home`](https://github.com/blockscout/frontend-home).
Agent sessions start in home, with this repo cloned inside it, and home's rules and skills load there. A
session started inside this repo has the local rules without the home rules they add to, and none of home's
skills, hooks or MCP servers. Start the session in home.

## Domain terminology

When a product or feature codename in the codebase is unfamiliar, such as `tac`, `bens`, `kettle` or `epoch`,
read `.agents/GLOSSARY.md`.

## Architecture

Before adding, moving or naming a file, or picking a library, read `./rules/architecture.md`.

## Design System Rules

Before writing or styling a component, read `./rules/design-system.md`. Before turning a mockup into markup,
read `./rules/design-conventions.md`.

## Code Style & Quality

Before writing code, read home's `code-quality` rule and its local rule, `./rules/code-quality-local.md`.
Before running a lint command or a quality gate, read the local rule.

## TypeScript Conventions

Before writing TypeScript, read home's `typescript` rule and its local rule, `./rules/typescript-local.md`.

## Environment Variables

Before reading, adding, changing or deprecating an environment variable, read `./rules/env-vars.md`.

## Testing

- Vitest unit tests (`*.spec.ts` / `*.spec.tsx`): before writing one, read home's `tests-unit` rule. Before
  naming or running one, read its local rule, `./rules/tests-unit-local.md`. Before using a helper of the
  setup, read `vitest/CONTEXT.md`.
- Playwright component visual tests (`*.pw.tsx`): before adding, changing or running one, read
  `./rules/tests-visual.md`.

## Temporary files

Throwaway files you make while working go in your session scratchpad. When one has to live inside the repo,
because a test runner has to find it or it imports app code, put it in `.ai/tmp/<slug>/`, the slug a short
kebab-case name for your work. That folder is gitignored, and you create it if it's missing. Import app code
there through the `src/*` alias. Name a Vitest probe `*.isolated.spec.ts(x)`, so a mock in it cannot leak into
other specs.

Delete these files when you're done. The gitignore keeps them out of commits, not out of test runs: an
unfiltered `pnpm test:vitest` or `pnpm test:pw` still runs a leftover. If you can't delete them, list them in
your report.

## Running locally

Two ways to start the dev server:

- `pnpm dev:preset <alias>` (e.g. `eth`) — the quickest way to a running app. Fetches a live instance's config over HTTP at startup, so it needs outbound internet. Aliases are defined in `tools/dev-server/registry.json`. Before changing how the config is fetched or how the envs are layered, read `tools/dev-server/CONTEXT.md`.
- `pnpm dev:local` — runs against a locally running Blockscout backend, using the committed `tools/dev-server/.env.localhost`. A hand-written instance config goes in `.env.local`, which wins over it.

Both accept `--port <number>` to run on a port other than 3000 (it overrides `NEXT_PUBLIC_APP_PORT`, keeping the generated `envs.js` consistent).

`tools/dev-server/` also holds the local production build (`pnpm prod:preset`) and the local docker image (`pnpm build:docker`, `pnpm start:docker:*`) — everything that runs the app on this machine.

Gotchas:

- First page load is slow because Turbopack compiles routes on demand; a single `curl localhost:3000` can take ~45s before returning 200. Expected, not a hang.
- `next.config.js` prints a harmless `Unrecognized key(s) in object: 'outDir'` warning on startup; ignore it.

## Per-directory context

Before working in one of these directories, or reaching into it, read its `CONTEXT.md`. A line adds any other
time to read it.

- `deploy/scripts/` — the build of the frontend container and its startup.
- `deploy/tools/envs-validator/` — the startup validation of `NEXT_PUBLIC_*` envs.
- `src/api/` — the API layer. Also before assembling a request URL, and before looking for a resource's
  response type.
- `src/config/` — the app config. Also before reading an env or importing a config module anywhere in `src/`.
- `src/features/connect-wallet/` — the wallet stack. Also before reading account state in code that runs at
  boot.
- `src/server/primedRequests/` — the early-fetch primer. Also when a `*.primed.spec.tsx` fails.
- `src/shared/entities/` — the entity-link base. Also before defining an entity.
- `src/shared/lists/` — the list helpers shared by tables.
- `src/shared/pagination/` — the paginated-list components and utils.
- `src/shared/values/` — the value components. Also before picking one for a native coin, a token, an asset,
  fiat, a gas price or a plain number.
- `src/slices/` — the slices. Also before rendering an entity outside the slice that owns it.
- `src/sprite/` — the SVG sprite and its build.
- `src/toolkit/` — the `@blockscout/ui-toolkit` workspace package.
- `tools/dev-server/` — the dev server, and the env vars of a demo deploy. Also before adding or removing a
  preset.
- `tools/home/` — the dependency on home. Also before the pin moves.
- `tools/playwright/` — the runner for Playwright component tests.
- `tools/profiling/` — React render profiling.
- `tools/react-doctor/` — the React Doctor PR gate. Also when the gate fails, and before suppressing a
  finding.
- `tools/smoke/` — the smoke set against a production build.
- `vitest/` — the unit-test setup.

See home's `docs` rule before adding or editing any doc about the code — a `CONTEXT.md`, a file under
`docs/`, a module `README.md`.

## Architecture decision records (ADRs)

Read a record before changing what it decided. See home's `adr` rule when proposing or adding a new record.

The repo-wide records index:

- `0003-turbopack-for-production-builds.md` — why production builds moved back to Turbopack.
- `0004-typescript-7-side-by-side.md` — why `tsc` is TypeScript 7 while the `typescript` package is TypeScript 6, and when to collapse them.

## Task workflow

Before the first step of a task, read home's task-workflow `README.md`.

## Editing this instruction set

Before changing anything under `.agents/`, read `./README.md`.
