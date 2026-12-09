# Deploy — context

How a Blockscout frontend container is built and how it starts up. The image
is produced from `Dockerfile` (three stages: `deps` → `builder` → `runner`,
and a `source-maps` stage that is exported and never shipped)
and entered through `entrypoint.sh`. The orchestration lives in
`deploy/scripts/`; the heavier programs it calls live in `deploy/tools/`.

This file is intentionally a map, not a manual. For per-tool details, look
for a `CONTEXT.md` (or `README.md`) inside the matching `deploy/tools/<tool>/`
folder.

## Build time

### Run the build-time scripts (`deploy/scripts/`)

- **`build_sprite.sh`** — assembles the SVG icon sprite from `src/sprite/icons/`
  into `public/icons/sprite.<hash>.svg`. The hash is exported as
  `NEXT_PUBLIC_ICON_SPRITE_HASH` so the app can cache-bust the sprite.
- **`collect_envs.sh`** — scans `docs/ENVS.md` for every `NEXT_PUBLIC_*` name
  and writes `.env.registry`. This registry is the contract between the docs
  and the runtime: only variables listed in it will reach the browser. Build
  args (Git tag, commit SHA, …) are captured into `.env` at the same time.

The Next.js build itself (`pnpm routes:generate`, `pnpm run build`) runs
between these and produces the standalone server bundle copied into the
runtime image.

- **`extract_source_maps.sh`** — runs right after the Next.js build. A build with
  `NEXT_SOURCE_MAPS_ENABLED=true` emits browser source maps; the script moves them, with the
  chunks they belong to, into the `source-maps` stage and strips the references to them from
  the app. The release workflow exports that stage and uploads the maps to Rollbar. Every
  change to the browser chunks made after this script leaves the uploaded maps stale.

### Build the runtime tools

Each of runtime tools is built into a small standalone JS bundle so the runtime
image doesn't need to ship the full source tree or `node_modules`. Only that
build is per-package: the root ESLint, type-check and complexity gate cover
`deploy/tools/*` the same way they cover `src/`, so a package needs no
`tsconfig.json` of its own.

## Runtime

`entrypoint.sh` is the container's `ENTRYPOINT`. It runs the steps below in
order and then `exec`s the Next.js server. Most steps depend on the
container's environment, which is why they happen here and not at build
time.

1. **Load preset** — if `ENVS_PRESET` is set (and not `none`), run
   `tools/dev-server/fetch.js` to fetch that instance's public config over HTTP
   from `<url>/node-api/config` (URL resolved via `tools/dev-server/registry.json`),
   write it to a temp file, and export it into the environment. `--omit-local-envs`
   drops the local APP_* keys so the deployment's own values survive; the committed
   `.env.extra` is then layered on top.
2. **`download_assets.sh`** → `assets-downloader` — fetches the external assets referenced by
   env vars (network logo, marketplace config JSON, featured-networks list, etc.) into
   `public/assets/configs/<downloaded>/` so the app serves them same-origin and does not depend on 3rd-party
   infrastructure. A file is written only after its content passed the check for what the
   variable is documented to hold; a rejected or unreachable asset stops the container. This
   step is not covered by `SKIP_ENVS_VALIDATION`.
3. **`validate_envs.sh`** → `envs-validator` — fail-fast check that the
   container's env vars conform to the schema. Skippable via
   `SKIP_ENVS_VALIDATION=true`.
4. **`favicon_generator.sh`** → `favicon-generator` — regenerates favicons
   from the network icon saved by step 2 (or from `FAVICON_MASTER_URL`, fetched directly).
5. **`og-image-generator`** — renders the Open Graph preview image used
   for link unfurls.
6. **`export_pro_api_flag.sh`** — auto-detects whether the configured chain
   is supported by the Blockscout API and exports
   `NEXT_PUBLIC_PRO_API_SUPPORTED` accordingly (unless the operator already
   set it).
7. **`make_envs_script.sh`** — writes every `NEXT_PUBLIC_*` value into
   `public/assets/envs.js` as `window.__envs = { … }`. This is how runtime
   env values reach the browser.
8. **`multichain-config-generator`** and
   **`essential-dapps-chains-config-generator`** — produce the JSON config
   files those features load at runtime.
9. **`sitemap_generator.sh`** → `sitemap-generator` — writes
   `sitemap.xml` / `robots.txt` for the current host.
10. **`llms-txt-generator`** — writes `llms.txt`.
11. **`feature-reporter`** — logs the enabled-feature summary.
12. **`exec node server.js`** — hand control to Next.js.
