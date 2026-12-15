# 04 — The replaced block on a lifecycle step

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 04 of #3994 |
| Blocked by | T03 |

## What to build

When the block that held the send or the relay of an OP interop message was replaced, the step shows which
block it was: its chain, and the block number followed by "(replaced)". The number links to that block on
its chain's explorer, addressed by block hash, so the user can look at the replaced block itself. Where the
chain has no explorer the number is plain text. A replaced Initiated step keeps its Timestamp row; a
replaced Completed step has none.

## Acceptance criteria

How to verify: `pnpm dev:preset optimism_sepolia`, open an OP interop message with a replaced source and
one with a replaced relay under `/bridge/1004/cross-chain-tx/<id>`

- [x] A new interchain block entity exists, built like `TxEntityInterchain` and `AddressEntityInterchain`:
  linked when the chain is linkable, plain text otherwise.
- [x] Its link is the chain's explorer URL plus the block page path with the block hash.
- [x] A replaced step shows the Chain row and the block row with "(replaced)", and no transaction hash.
- [x] A replaced Initiated step keeps its Timestamp row; a replaced Completed step has no Timestamp row.
- [x] A unit spec covers the entity's link and its no-explorer fallback.
- [x] `TxCrossChainDetailsLifecycle.pw.tsx` is extended with packed OP interop cases; no new `*.pw.tsx`
  file.
- [x] `(human)` A replaced step matches the mockup at every breakpoint.
- [x] `(human)` The block link opens the replaced block on the other chain's explorer.

## Details

- The mockup card "The relay block was replaced" draws the block number without a link. It is a link, as
  in the other cards (the spec's UI inventory).
- Entity contract and the chain rule: `src/shared/entities/CONTEXT.md`. Who owns the block entity's
  rendering: `src/slices/CONTEXT.md`.
- Pack the visual cases per `.agents/rules/tests-visual.md`: states that can sit side by side share a
  screenshot.

## Leaf worklist

- [x] 1 `[agent]` Add the interchain block entity, with a unit spec
- [x] 2 `[agent]` Render the replaced-block row and the Timestamp rule in the lifecycle steps
- [x] 3 `[agent]` Style the replaced step to mockup — [Figma](https://www.figma.com/design/CEgxqWOzVulwfTUHhs0gUC/%F0%9F%94%A5-RESEARCH-DRAFTs?node-id=6552-27)
- [x] 4 `[agent]` Extend `TxCrossChainDetailsLifecycle.pw.tsx` with packed OP interop cases
- [x] 5 `[human]` Generate and review the screenshot baselines, once the lifecycle matches the mockup
