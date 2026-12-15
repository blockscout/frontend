# 03 — OP interop lifecycle: finality labels and expiration

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 03 of #3994 |
| Blocked by | T01, T02 |

## What to build

A user opening an OP interop message sees the state of each side in the lifecycle. The steps are still
"Initiated" and "Completed"; a label beside the step name says whether that side is waiting for finality,
was replaced, or has no relay recorded, and the step's colour follows its own side. While the message is
Initiated, the Completed step also shows until when it can be relayed. Messages of other bridges keep the
lifecycle of ticket 02.

A replaced step is red, carries its label and hides the transaction hash. Its replaced-block row comes in
ticket 04.

## Acceptance criteria

How to verify: `pnpm dev:preset optimism_sepolia`, open OP interop messages under
`/bridge/1004/cross-chain-tx/<id>` in different statuses, and one message of another bridge

- [ ] The shape of `extra.op_interop` is declared in the feature's `types/api.ts` and read through a guard
  that checks what it claims; nothing reads `extra` unguarded.
- [ ] The OP interop lifecycle is chosen by the presence of `extra.op_interop`, not by the bridge id.
- [ ] A second pure function builds the step model from `safety` per side, and a unit spec covers the
  eight scenarios of the issue table plus the two the table does not list: a source that is not final
  yet, and a destination that became final before its source.
- [ ] Labels and step statuses follow requirement 5: "Waiting for finality", "Message relayed. Waiting for
  finality", "Source block replaced", "Destination block replaced", "No relay recorded".
- [ ] A step waiting for finality has no spinner.
- [ ] An expired message whose relay was replaced shows "No relay recorded" on Completed.
- [ ] The expiration line shows only while `status` is Initiated, is computed at render with no timer,
  has the relative / absolute toggle, and reads as a time in the past once the deadline has passed.
- [ ] The page never derives the message status from `safety` or from the deadline.
- [ ] `Trigger` of `LifecycleAccordion` has a slot for the label and the expiration line;
  `TacOperationLifecycleAccordion` renders as before.
- [ ] The feature mocks hold OP interop messages for the scenarios.
- [ ] `(human)` The lifecycle of an OP interop message and its status tag match the mockup at every
  breakpoint.
- [ ] `(human)` A message of another bridge shows the same lifecycle as before this ticket.

## Details

- Field meanings and what is absent or empty on each side: the spec's Data & API. Note the Invalidated
  message that still carries an active relay — its Completed step renders from its own side.
- The expiration line uses the shared date and time components (`.agents/rules/code-quality-local.md`,
  "Date and time"); it does not format the timestamp inline.
- There is no mobile mockup: the existing mobile lifecycle layout is kept, with the label and the
  expiration line fitted into it.

## Leaf worklist

- [ ] 1 `[agent]` Declare the `extra.op_interop` shape and its guard, and add OP interop message mocks
- [ ] 2 `[agent]` Build the step model from `safety`, with a unit spec over the ten scenarios
- [ ] 3 `[agent]` Add the label / expiration slot to `Trigger` and render the OP interop model in `TxCrossChainDetailsLifecycle`
- [ ] 4 `[agent]` Style the step labels and the expiration line to mockup — [Figma](https://www.figma.com/design/CEgxqWOzVulwfTUHhs0gUC/%F0%9F%94%A5-RESEARCH-DRAFTs?node-id=6552-27)
