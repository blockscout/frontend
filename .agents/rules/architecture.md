---
description: Project overview, tech stack, and directory layout
paths:
  - "src/**/*"
globs: "src/**/*"
alwaysApply: false
---
# Project Architecture

## What this is

Blockscout frontend — a blockchain explorer UI. Distributed as a Docker image; configured entirely via environment variables at runtime. Before reading, adding, changing or deprecating one, read `.agents/rules/env-vars.md`.

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 — **Pages Router only** (not App Router) |
| Routing | `src/shared/router/` — the framework-neutral facade (`useRouter`, `usePathname`, `route()` and the `Route` types) over a toolkit-owned router context (`src/toolkit/router/`) |
| UI | React 19 |
| Component library | Chakra UI v3. Before writing or styling a component, read `.agents/rules/design-system.md` |
| Server state | React Query 5 |
| Web3 | Wagmi 2 / Viem 2 |
| Schema validation | Valibot |
| Unit tests | Vitest |
| Visual tests | Playwright |
| Package manager | pnpm (Node >=24.21.0) |

## Directory layout

All application source lives under `/src`. Code is co-located by **slice** (core explorer domain) or **feature** (optional / config-gated area).

### Top-level repo

| Path | Role |
|---|---|
| `/src` | All application source — product UI, server plumbing, routing, config, design system, and code-imported assets |
| `/tools/` | Developer tooling — local dev utilities and scripts (e.g. `tools/dev-server/`, which loads the dev server's env vars) |
| `/deploy/` | CI/CD scripts, Docker, env validator, build tools |
| `/public/` | Static assets served as-is (sprite output, etc.) — never bundled |
| `/docs/` | ENVS.md, CONTRIBUTING.md, etc. |
| Root config files | `next.config.js`, `tsconfig.json`, `eslint.config.mjs`, `package.json` |

### Inside `/src`

| Path | Role |
|---|---|
| `src/api/` | Transport, fetch utilities, query client, WebSocket, data-fetching hooks, per-service resource registry (`resources/`) |
| `src/shell/` | App chrome: layout, header, footer, navigation, top-bar, root contexts |
| `src/slices/` | Core explorer entities — always present on any vanilla EVM chain |
| `src/features/` | Optional / config-gated product areas |
| `src/shared/` | Cross-cutting utilities with no single domain owner |
| `src/config/` | Runtime app configuration (aggregator + cross-cutting parts) |
| `src/services/` | Third-party integrations: analytics, error reporting, A/B flags |
| `src/pages/` | Next.js file-based routes — thin wrappers only |
| `src/server/` | Next.js server plumbing: SSR helpers, middleware, CSP, headers, rewrites |
| `src/sprite/` | SVG sprite runtime component + icon source files |
| `src/toolkit/` | Design system — pnpm workspace package, published as `@blockscout/ui-toolkit` |

### Slice vs feature

Key classification question: *"Can this area exist on a vanilla EVM chain with no feature flag?"*

- **Slice** — yes. Always present. Examples: `tx`, `block`, `address`, `token`, etc.
- **Feature** — no. Config-gated or chain-specific. Examples: `rollup/optimism`, `chain-variants/celo`, `account`, `stats`, `gas-tracker`. Every config-gated feature with user-facing UI gets its own folder under `src/features/`, regardless of size.
- **Service, not feature** — config-gated infrastructure with no user-facing UI (analytics, error reporting, A/B flags) lives under `src/services/`, not `src/features/`.

Both slices and features share the same internal shape: `pages/`, `components/`, `hooks/`, `utils/`, `types/`, `config.ts`, `mocks.ts` or `mocks/`, `stubs.ts` or `stubs/`.

### Naming conventions

| Artifact | Convention |
|---|---|
| Directories | `kebab-case` |
| React components | `PascalCase.tsx` |
| Hooks | `use` + `camelCase.ts` |
| Helper / util modules | `kebab-case.ts` |
| Role files | lowercase — `types.ts`, `mocks.ts`, `stubs.ts`, `config.ts` |

### Key rules

- **No re-export-only barrel `index.ts` files** inside `/src`. Aggregator files that curate a genuine public surface are fine.
- **`config.ts` and `types/config.ts` files** must not import React, browser APIs, or code from other slices/features — they are executed by the Node.js env validator.
- **`src/pages/` files are thin wrappers** — a dynamic import and optionally `getServerSideProps`; no UI components or business logic inline.
- **Cross-domain type imports** go through `<slice|feature>/types/api.ts`, never deeper internal paths.
- **Compose at the page level** when optional feature UI plugs into a core slice — the slice page renders the feature's component, not the other way around. Avoids cycles and keeps the feature opt-in.
- **No files directly at the root of `src/shared/`** — only subfolders grouped by purpose.
- **Routing goes through the facade.** `useRouter` / `usePathname` from `src/shared/router/`, `route()` and the `Route` types from `src/shared/router/routes`, `Link` from `src/toolkit/chakra/link`. ESLint bans the framework's routing modules everywhere else (`eslint.config.mjs`, `ROUTER_FRAMEWORK_MODULES`), so a router change touches the adapter, not the app.

## Data flow

- **Getting data:** pages fetch data via React Query. Query keys and fetcher functions live in `src/api/hooks` and `src/api/utils`.
- **Global UI state:** React Context providers initialized in `src/pages/_app.tsx` — `AppContextProvider`, `SettingsContextProvider`, `MarketplaceContextProvider`, etc.
- **Real-time data:** WebSocket via `SocketProvider` in `src/api/socket/`.
- **App config:** always read via `src/config/`. When a value is missing there at runtime, or before relying on one at build time, read [Runtime delivery](./env-vars.md#runtime-delivery-not-build-time). The toolkit's own reads are the one exception: the toolkit entry of [Exemptions the rules allow](../../src/config/CONTEXT.md#exemptions-the-rules-allow).
