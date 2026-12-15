# 01 — New statuses in the cross-chain status tag, and the demo setup

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 01 of #3994 |
| Blocked by | none |

## What to build

A user sees the real status of a cross-chain message wherever the status tag appears: Pending finality,
Expired and Invalidated are shown, and a status the app does not know still shows a tag instead of
nothing. Because every surface renders the same `CrossChainTxsStatusTag`, the message page, the cross-chain
transactions list, the cross-chain token transfers list, the home page widget and the transaction page all
change together.

The ticket also makes the feature runnable against real data: a `unichain_sepolia` dev-server preset, and
the cross-chain envs for bridge `1004` in `.env.extra`, so `optimism_sepolia` and `unichain_sepolia` show
OP interop messages locally and on the demo deploys.

## Acceptance criteria

- [ ] `@blockscout/interchain-indexer-types` is pinned to 1.14.0 and `pnpm lint:tsc` passes.
- [ ] `CrossChainTxsStatusTag` maps Pending finality to the neutral look of Initiated, and Expired and
  Invalidated to the error look with the error icon.
- [ ] A status with no mapping renders a neutral tag, never `null`, with its text derived from the status
  value in the form of the other statuses (`MESSAGE_STATUS_FOO_BAR` reads "Foo bar").
- [ ] A unit spec covers every status of the mapping and the unknown one.
- [ ] `pnpm dev:preset unichain_sepolia` starts, and both presets serve the cross-chain pages for bridge
  `1004` from the testnet indexer.

## Details

- The new statuses map onto the existing looks of `StatusTag`; nothing is styled here, so the ticket has no
  style leaf. The tag is checked against the mockup legend on the message page in ticket 03.
- The text of an unknown status is the status value with the `MESSAGE_STATUS_` prefix dropped, underscores
  replaced by spaces, and the casing of the other statuses ("Ready to claim"). The spec fixes only that
  the tag is neutral.
- The env values for bridge `1004` are derived, not supplied: the indexer host is in the spec's Data & API
  ("Readiness"), and the shape of the cross-chain config is read from `src/features/cross-chain-txs/config.ts`
  and an instance that already has the feature configured. How `.env.extra` is layered is in
  `tools/dev-server/CONTEXT.md`.
- No env var is added or changed, so `add-env-var` does not run.

## Leaf worklist

- [ ] 1 `[agent]` Bump `@blockscout/interchain-indexer-types` to 1.14.0 and fix what the new enum members break
- [ ] 2 `[agent]` Map the three new statuses and the unknown-status fallback in `CrossChainTxsStatusTag`, with a unit spec
- [ ] 3 `[agent]` Add the `unichain_sepolia` preset to the dev-server registry and the bridge `1004` cross-chain envs to `.env.extra`
