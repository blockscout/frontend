# 02 — Prefactor: render the message lifecycle from a per-step model

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 02 of #3994 |
| Blocked by | none |

## What to build

The lifecycle on the cross-chain message page keeps looking the same for every bridge, with one visible
change: both steps, Initiated and Completed, are expanded when the page opens.

Underneath, `TxCrossChainDetailsLifecycle` stops deciding inline what each step looks like. A pure function
builds a per-step model from the message — the step status, and which rows the step shows — with exactly
today's rules, and the component renders that model. This is the seam the OP interop rules plug into in
ticket 03.

## Acceptance criteria

- [x] A pure function builds the step model from an `InterchainMessage` with the current rules, and
  `TxCrossChainDetailsLifecycle` renders only from that model.
- [x] The model has room for what ticket 03 adds — a label, an expiration, a replaced block — without those
  being produced here.
- [x] A unit spec covers the current cases: completed, initiated, no source transaction, failed with and
  without a destination transaction.
- [x] Both steps are expanded by default for every bridge; a step with no content stays a disabled trigger.
- [x] `TxCrossChainDetailsLifecycle.pw.tsx` no longer clicks the triggers to expand them, and its existing
  baselines pass unchanged.

## Details

- The function lives in the feature's `utils/`, next to `message-details-error.ts`.
- Model the step as a discriminated union where the shapes differ (`.agents/rules/typescript.md`), not a
  bag of optionals.
- `TacOperationLifecycleAccordion` shares `LifecycleAccordion`; it is not touched here.

## Leaf worklist

- [x] 1 `[agent]` Extract the step model and its builder for the current rules, with a unit spec
- [x] 2 `[agent]` Render `TxCrossChainDetailsLifecycle` from the model, both steps expanded by default
- [x] 3 `[agent]` Drop the expand clicks from `TxCrossChainDetailsLifecycle.pw.tsx` and confirm the baselines hold
