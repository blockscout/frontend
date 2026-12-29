# Skin requests

A live **demo** is the review surface — screenshots miss dark-mode variants and viewBox cropping. The demo is unconditional — even a plain logo swap earns one.

Variables: `NEXT_PUBLIC_NETWORK_LOGO` / `_DARK`, `NEXT_PUBLIC_NETWORK_ICON` / `_DARK`, `FAVICON_MASTER_URL`, `NEXT_PUBLIC_OG_IMAGE_URL`, `NEXT_PUBLIC_COLOR_THEME_OVERRIDES`, `NEXT_PUBLIC_HOMEPAGE_HERO_BANNER_CONFIG`, `NEXT_PUBLIC_HOMEPAGE_HIGHLIGHTS_CONFIG`, `NEXT_PUBLIC_NAVIGATION_PROMO_BANNER_CONFIG`.

Checkout and commit/PR rules: [Fetched configs](SKILL.md#fetched-configs), except its confirmation — see [Phase 1](#phase-1--demo). Follow the `check-github-cli` skill before any `gh` step.

Non-skin variables on the same request wait and ride in the phase-2 DevOps message. Non-skin `frontend-configs` files on the same request go in this PR.

## Drift

The `configs/hero-banner/` and `configs/color-themes/` JSON files are the editable source of truth for variables whose values are **inlined** into the env var. They are not fetched at runtime. To change one colour, read the current file, patch it, and regenerate the string.

Emitting `NEXT_PUBLIC_HOMEPAGE_HERO_BANNER_CONFIG` or `NEXT_PUBLIC_COLOR_THEME_OVERRIDES` without updating the file in the same change lets the two drift: the next colour tweak regenerates from a stale base and silently reverts everything since. Those variables always take this branch, even for a one-colour change.

Regenerate with the configs repo's converter:

```bash
node ./tools/json-converter/index.js <path-to-file>
```

## Colour sources

Two configs, overlapping vocabulary; the request usually covers only one of them in text. Reconcile both before writing anything.

- **Message text → hero banner.** background, text colour, button default/hover, light and dark.
- **Figma sheet → colour theme overrides.** These tokens typically exist *only* in Figma.

A `background` in the message text is not the theme's `bg.primary`.

Read fills off a rendered frame (`get_screenshot`). Bound-variable lookup (`get_variable_defs`) returns design-system defaults for per-instance raw fills. Both need the Figma plugin in Claude Code or Cursor. To tell which tokens are actually part of the request, diff each swatch against `DEFAULT_THEME_COLORS` in `src/toolkit/theme/foundations/colors.ts`: a token sitting at the default is not part of the request; one that differs is.

**If those tools are absent or fail, or Figma is unreachable, stop.** A half-applied skin reaching DevOps is worse than a blocked request.

Hero banner values are `Array<string | undefined>` with index `[0]` = light, `[1]` = dark (`[1] || [0]` fallback).

## Assets

Optimise SVGs with the configs repo's `svgo.config.cjs` — it strips dimensions, keeps `viewBox`, and applies `prefixIds` per file so light and dark variants do not collide. Favicon: square PNG, ≥180×180. OG image: 1200×600.

Directories: `configs/network-logos/`, `configs/network-icons/`, `configs/favicons/`, `configs/og-images/`, `configs/hero-banner/`, `configs/network-skins/` (hero backgrounds), `configs/color-themes/`, `configs/homepage-highlights/`. Navigation promo banner is inlined and has no file in this repo.

While the configs PR is open, asset URLs are the **PR branch's** raw GitHub URLs, not `main`.

## Demo mechanics

The **repo-root** `.env.extra` is committed and is the **only** channel that carries env overrides into a review deploy. An instance not in the registry: add it as `tools/dev-server/CONTEXT.md` says for a new preset, then commit `.env.extra` and the three files that step changes **on the demo branch**. They die with that branch.

Hostname: `review-<branch-slug>.k8s-dev.blockscout.com`. Follow the `deploy-demo` skill.

Verify the theme by **computed values** — read the resolved CSS custom properties in both light and dark. The first click after opening the theme settings pop-over is swallowed; click again. A demo also confirms two things a local run cannot: that the favicon bundle is generated at container start from `FAVICON_MASTER_URL`, and that the envs-validator accepts the inline JSON blobs.

## Phase 1 — demo

**Phase 1 runs to the demo link without stopping.** No gate — designer's or developer's — on the branch, the commits, the configs PR, the demo deploy, or the demo-link post. The PR is open but unmerged and the demo dies with its branch, so nothing here can touch a production instance. The demo *is* the review surface, and a confirmation asked before it exists is asked of someone who cannot yet see what they are confirming.

The requester (designer) is the gatekeeper for phase 2. Do not hand the session back to the developer to monitor: **subscribe to the designer's replies on the source thread with the `slack-subscribe` skill** as the last action of phase 1, then stop.

1. Produce the assets and JSON configs from the thread and Figma.
2. Open a PR on `frontend-configs` (target `main` branch). `create-pr` exceptions: [Fetched configs](SKILL.md#fetched-configs).
3. Point the demo at the PR-branch raw URLs (see [Demo mechanics](#demo-mechanics)). Deploy it.
4. Verify on the live demo, then post the demo link to the requester. Post it without asking — the named exception to the approve-before-sending rule of home's `AGENTS.md`, "Slack: messages, people and channels".
5. Subscribe to the designer's replies on the source thread with `slack-subscribe`, then **stop**. This is the run's only stop; the forwarded reply is what resumes it — see [On the designer's reply](#on-the-designers-reply). Before stopping, state the branch, the PR link, and the demo URL in the session: a resumed run has only the transcript.

**Done when:** the configs PR is open, the demo is live, the requester has the link, the thread is subscribed, and this run has stopped (run by Honk: `STATUS: awaiting_designer`).

## On the designer's reply

The reply arrives as a cross-session message from Honk. Read it and act on it directly:

- **Approval** (the designer signs off) → go to [Phase 2](#phase-2--ship).
- **Change request** → stay in phase 1: apply the asked changes using the same technique as for the initial request; redeploy the demo and re-post the refreshed demo link; then stop exactly as step 5 did — restate branch, PR, demo URL, `STATUS: awaiting_designer` under Honk, end the turn. The subscription stays; the next reply is a new turn.
- **A question, or anything turning on intent you cannot pin** → stop and ask the developer, not the designer, as [Sure](SKILL.md#sure) says.

Each reply is one turn; repeat until approval. The subscription is removed in phase 2.

## Phase 2 — ship

Starts when the designer approves.

1. Merge the configs PR using exactly this command:
   ```bash
   gh pr merge -R blockscout/frontend-configs <number> --merge --delete-branch
   ```
2. Swap every branch URL to `main` and confirm each returns 200 — that is when instances can fetch them.
3. For inlined vars (hero banner, colour theme), regenerate the strings from the merged files (the converter above). URL vars (homepage highlights, asset URLs): the env value is the `main` raw URL. Navigation promo: the inlined string produced in phase 1.
4. Run the parent skill from [Read current state](SKILL.md#3-read-current-state-nameable-instance) through [Send, then hand over](SKILL.md#6-send-then-hand-over).
5. **Teardown** — checkable, they fail silently when skipped:
   - demo destroyed: `gh workflow run cleanup.yml --ref <branch>`; hostname returns 404
   - temporary frontend branch deleted, local and remote
   - `git status` clean
   - the source thread unsubscribed (`slack-subscribe --remove`)

The review-image cleanup is broken ([frontend#3638](https://github.com/blockscout/frontend/issues/3638)); hostname 404 is the bar, not image deletion.

**Done when:** the DevOps message is sent, the handover reply is posted, and every teardown box above is true.
