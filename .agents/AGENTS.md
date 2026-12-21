# Frontend application for Blockscout

This repo is a child of the home repo, [`blockscout/frontend-home`](https://github.com/blockscout/frontend-home).
Agent sessions start in home, with this repo cloned inside it, and home's rules and skills load there. A
session started inside this repo has the local rules without the home rules they add to, and none of home's
skills, hooks or MCP servers. Start the session in home.

## Domain terminology

Product and feature codenames used throughout the codebase (e.g. `tac`, `bens`, `kettle`, `epoch`) are defined in `.agents/GLOSSARY.md` — consult it whenever you encounter an unfamiliar term.

## Architecture

See `./rules/architecture.md` for project overview, tech stack, and directory layout.

## Design System Rules

See `./rules/design-system.md` for Chakra UI v3 design system configuration and styling rules, and `./rules/design-conventions.md` for the layout conventions a mockup does not override.

## Code Style & Quality

See `./rules/code-quality-local.md` for the lint commands, the complexity/CRAP scores and this repo's own conventions. Code style and the conventions linters don't catch are home's `code-quality` rule.

## TypeScript Conventions

See `./rules/typescript-local.md` for what this repo adds to home's `typescript` rule.

## Environment Variables

See `./rules/env-vars.md` for where environment variables live, how they're delivered at runtime, validated, and how to add or deprecate them.

## Testing

- Vitest unit tests (`*.spec.ts` / `*.spec.tsx`): See home's `tests-unit` rule for purpose and conventions, `./rules/tests-unit-local.md` for the run commands, and `vitest/CONTEXT.md` for the setup and utilities.
- Playwright component visual tests (`*.pw.tsx`): See `./rules/tests-visual.md` for their purpose, when to use them, setup, fixtures, and conventions.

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

- `pnpm dev:preset <alias>` (e.g. `eth`) — the quickest way to a running app. Fetches a live instance's config over HTTP at startup, so it needs outbound internet. Aliases are defined in `tools/dev-server/registry.json`; how the fetch and env layering work is documented in `tools/dev-server/CONTEXT.md`.
- `pnpm dev:local` — runs against a locally running Blockscout backend, using the committed `tools/dev-server/.env.localhost`. A hand-written instance config goes in `.env.local`, which wins over it.

Both accept `--port <number>` to run on a port other than 3000 (it overrides `NEXT_PUBLIC_APP_PORT`, keeping the generated `envs.js` consistent).

`tools/dev-server/` also holds the local production build (`pnpm prod:preset`) and the local docker image (`pnpm build:docker`, `pnpm start:docker:*`) — everything that runs the app on this machine.

Gotchas:

- First page load is slow because Turbopack compiles routes on demand; a single `curl localhost:3000` can take ~45s before returning 200. Expected, not a hang.
- `next.config.js` prints a harmless `Unrecognized key(s) in object: 'outDir'` warning on startup; ignore it.

## Per-directory context

Some directories have a `CONTEXT.md` documenting non-obvious patterns specific to that area. Read the relevant one before working in (or reaching into) that directory:

- `deploy/scripts/` — how the frontend container is built and starts up (Dockerfile stages, entrypoint).
- `deploy/tools/envs-validator/` — startup validation of `NEXT_PUBLIC_*` envs against valibot schemas.
- `src/api/` — how a request URL is assembled (resource registry, runtime config, `/node-api/config`) and where resource response types come from.
- `src/config/` — the app-config convention (default-only exports, one import surface, envs read only in config modules), its ESLint enforcement and exemptions.
- `src/features/connect-wallet/` — why the wallet stack is loaded lazily (off the critical path), how account state reaches boot-time consumers before a provider exists.
- `src/server/primedRequests/` — the early-fetch primer: why it exists, the CSP-driven determinism constraint, its correctness guarantee, and the drift-test contract.
- `src/shared/entities/` — the entity-link base: the root context and parts, the `defineEntity` contract, the chain rule, and what a definition must tolerate.
- `src/shared/lists/` — the list helpers shared by tables: the row-key rule and the lazy-render constraint.
- `src/shared/pagination/` — the paginated-list components and utils.
- `src/shared/values/` — which value component fits which kind of value (native coin, token, asset, fiat, gas price, plain number).
- `src/slices/` — slice ownership model (who owns an entity's rendering).
- `src/sprite/` — SVG sprite build pipeline and which outputs are tracked vs. generated.
- `src/toolkit/` — the `@blockscout/ui-toolkit` workspace package structure.
- `tools/dev-server/` — how the dev server and demo deploy get their env vars from a running instance config.
- `tools/home/` — the home repo dependency: the pin and its bump, and the registry of the tools it supplies.
- `tools/playwright/` — the runner for Playwright component tests.
- `tools/profiling/` — React render profiling: production profiling build and DevTools trace aggregation.
- `tools/react-doctor/` — the React Doctor PR gate: reading a failure, suppressing a finding, changing the rule allowlist.
- `tools/smoke/` — the smoke set against a production build.
- `vitest/` — the unit-test setup: the shared and isolated projects, the conventions a spec keeps, and where the setup files and helpers are described.

See home's `docs` rule before adding or editing any doc about the code — a `CONTEXT.md`, a file under
`docs/`, a module `README.md`.

## Architecture decision records (ADRs)

See home's `adr` rule when proposing or adding a new record.

The repo-wide records index:

- `0002-layer-shaped-ticket-leaves.md` — why a product task's tickets cut vertically while the leaves inside them run along layers.
- `0003-turbopack-for-production-builds.md` — why production builds moved back to Turbopack.
- `0004-typescript-7-side-by-side.md` — why `tsc` is TypeScript 7 while the `typescript` package is TypeScript 6, and when to collapse them.

## Product task workflow

Product tasks (GitHub issues) are worked through a spec-driven workflow — interview, spec, agent
implementation, code review. Specs accumulate in `.agents/tasks/` as a permanent record. See
`./tasks/README.md` for the lifecycle, the skills that run it, and the spec conventions.

## Editing this instruction set

Before changing anything under `.agents/`, read `./README.md` — it owns the layout, the dual-frontmatter
rules contract, the per-file symlink Cursor needs, and how references here are checked.

## Slack: messages, people and channels

Text that will be read on Slack, whether you send it, draft it or return it for another agent
to post: read `./slack-message.md` first (language, addressing, links, content, attribution).
Slack IDs come from `./TEAM.md`. Draft and get approval before sending anything, unless the
skill you are running names an explicit exception.
