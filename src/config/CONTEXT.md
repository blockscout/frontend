# App config — context

`src/config/index.ts` assembles the app config from the co-located config modules: `src/api/config.ts`,
`src/features/**/config.ts`, `src/slices/*/config.ts`, `src/shell/*/config.ts`, `src/services/*/config.ts`.
Each module turns raw env values into typed, validated data. The aggregator is the only place the app reads
that data from.

## The convention

Three rules. ESLint enforces all of them (`eslint.config.mjs`), so a violation fails before review.

1. **A config module has no export besides its default.** Everything the feature owns lives inside the
   config object, widening its `Feature<Payload>`. `Feature<>` hides the payload when `isEnabled` is
   `false`. A value exported beside the object stays readable while the feature is off, which is the state
   the type exists to rule out. Types and constant lists go to a sibling role file — `types/config.ts`,
   `types.ts`, `consts.ts` — never the config module.
2. **Only `src/config` is imported.** App code reads `config.<section>.<name>` (the sections:
   `.agents/rules/env-vars.md`). It never imports the module itself.
3. **Only config modules read envs.** `src/config/utils/envs.ts` is importable from a `config.ts` or
   `src/config/**`, nowhere else, and the raw `window.__envs` map is read by the one reader only. A value
   read elsewhere is untyped, unvalidated and invisible to the aggregator. It can also differ between the
   browser and Node. A util that called `getEnvValue` directly read one value in the browser and another
   under Node, and broke an unrelated test suite in a way that showed up only as a visual diff.

## Exemptions the rules allow

- **Config-to-config imports.** A config module may import another config module directly, for example a
  feature gated on whether another one is enabled. The aggregator cannot be used from inside a module it
  aggregates.
- **A `config.spec.ts`** imports the module under test directly and dynamically, under `withEnvs`, because
  the config is a frozen module-level singleton. The exemption is by file name, not by neighbourhood.
- **Type-only imports** of a config module carry no runtime payload and pass.
- **Companions.** `<feature>/types/config.ts` and `<feature>/mocks/config.ts` are not config modules and
  export freely.
- **Outside `src/`.** `playwright/`, `vitest/`, `deploy/` and `tools/` are not checked.
- **The toolkit.** The reader itself lives in `src/toolkit/utils/envs.ts`, re-exported by
  `src/config/utils/envs.ts`, and the packaged toolkit folders read their own theme variables with it, plus
  `NEXT_PUBLIC_APP_INSTANCE` in the tooltip. Why: `src/toolkit/CONTEXT.md`. Which variables:
  `src/toolkit/package/README.md`. The theme variables are parsed once, in `src/toolkit/theme/envsConfig.ts`;
  a config module that needs one takes the parsed value from there rather than parsing it again, so the two
  readings cannot drift.

The Node env-validator constraint on these files (no React, browser APIs, or code from other slices and
features) lives in `.agents/rules/architecture.md`.
