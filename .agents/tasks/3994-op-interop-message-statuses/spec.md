# Show new statuses and expiration for OP interop messages on the cross-chain message page

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3994 |
| Feature branch | `issue-3994` |
| PM | Ulyana |
| Designer | Tatyana |
| Backend | Evgenii |
| Minimum API version | Interchain Indexer v1.14.0+ |
| Slack channel | #dev-interchain |
| Demo | optimism_sepolia · unichain_sepolia |

## Context & goal

OP interop messages are shown as soon as they are sent, before either block is final, so their state can
move backwards: a block that held the send or the relay can be replaced, and a message that nobody relays
expires after its deadline. The interchain indexer now reports this with three more message statuses and
with per-side finality data. The cross-chain message page still knows only the old statuses and treats the
presence of a destination transaction as "delivered".

The goal is that a user opening an OP interop message sees its real state: which side is final, which is
still waiting for finality, which block was replaced, and until when the message can still be relayed. The
lifecycle keeps its two steps, Initiated and Completed; the new information appears as the message status,
a label on a step, and an expiration time.

## Functional requirements

Statuses

1. The message status tag shows the three new statuses: Pending finality (neutral, like Initiated),
   Expired (red) and Invalidated (red). Expired has no icon of its own; it uses the error icon.
2. A status the app does not know renders as a neutral tag instead of rendering nothing.
3. The new statuses appear everywhere the cross-chain status tag is used: the message page, the cross-chain
   transactions list, the cross-chain token transfers list, the home page widget and the transaction page.

Lifecycle of an OP interop message

4. The step names stay "Initiated" and "Completed". The extra state is a label beside the step name.
5. Each step is rendered from the finality of its own side, and the eight scenarios of the issue table
   come out as described there:
   - a final side: done (green), no label;
   - a side waiting for finality: on Initiated, done (green) with the label "Waiting for finality"; on
     Completed, not done (grey) with the label "Message relayed. Waiting for finality";
   - a replaced side: failed (red), with "Source block replaced" on Initiated and "Destination block
     replaced" on Completed;
   - no relay recorded: Completed is not done (grey) with the label "No relay recorded".
6. A step that waits for finality has no spinner.
7. A replaced step shows its chain and the number of the replaced block followed by "(replaced)", and
   hides the transaction hash. The block number links to that block on its chain's explorer, addressed by
   block hash. Without an explorer for the chain it is plain text.
8. A replaced Initiated step keeps its Timestamp row. A replaced Completed step has no Timestamp row.
9. While the status is Initiated, an expiration time is shown beside the Completed step: a relative time
   ("Expires in 2h") with the absolute date in its tooltip, and no toggle. It does not tick, has no urgency
   colouring, and the page never switches the status to Expired by itself. A deadline already in the past
   reads as a time in the past. For every other status the expiration is hidden.
10. An expired message whose relay was replaced shows "No relay recorded" on Completed, like one that was
    never relayed.

All bridges

11. Both lifecycle steps are expanded by default, for messages of every bridge.
12. Apart from requirement 11 and the status tag, messages of other bridges keep their current lifecycle
    view.

Cross-chain users page

13. On every chain with cross-chain transactions, "ICTT users" reads "Cross-chain users": the navigation
    item, the page title, the browser tab title and description, the column header, the sort options and
    the empty state.
14. The page moves from `/ictt-users` to `/cross-chain-users`. The old URL redirects to the new one
    permanently.

The above holds on desktop and mobile.

## Data & API

- **No new endpoints or resources.** `interchainIndexer:message` and the list resources already return
  what is needed; only values change.
- **Types.** `@blockscout/interchain-indexer-types` moves from 1.11.0 to 1.14.0, which adds
  `MESSAGE_STATUS_PENDING_FINALITY`, `MESSAGE_STATUS_INVALIDATED` and `MESSAGE_STATUS_EXPIRED`.
- **`extra.op_interop`** is present on every OP interop message and on no other. It is typed only as a
  free-form object in the package, so the app declares its shape:
  - `source`, and `destination` once a relay was read: `block_number`, `block_hash`, `log_index`,
    `safety` (`provisional` | `confirmed` | `retracted`). A retracted destination also carries `tx_hash`.
  - `expiry_deadline`: an RFC 3339 timestamp.
  - `nonce`, `executing_message`, and on expired messages `message_expired` and `refund`: not used here.
  - Integers are decimal strings. A missing part is an absent key, never `null`.
- **Meaning of `safety`:** `provisional` — the block can still be replaced; `confirmed` — final;
  `retracted` — the block was replaced.
- **Top-level fields of a replaced side.** `source_transaction_hash` and `send_timestamp` are still
  returned for a replaced source. `destination_transaction_hash` and `receive_timestamp` are empty for a
  replaced relay, and no timestamp of that relay is served (Q01).
- **An Invalidated message can still carry an active relay** and its destination transaction hash (Q02).
  The Completed step then renders from its own side, as for any other status.
- **A destination transaction hash no longer means "delivered".** It is also set for Pending finality.
  Completion is read from `status` only; the app does not compute the status from `safety` or from the
  deadline.
- **Lists.** The message lists return the same `extra.op_interop`; transfers carry their message's status
  and no `extra`.
- **Env vars.** None are added. The feature stays behind the existing cross-chain transactions config.
- **Readiness.** Deployed on the testnet indexer, `https://interchain-indexer-testnet.k8s-dev.blockscout.com`,
  as bridge `1004` (OP Sepolia and Unichain Sepolia). Not on mainnet yet.

## UI inventory

- **Cross-chain message page** — `/bridge/[bridgeId]/cross-chain-tx/[id]`, the Status and Lifecycle rows.
  All eight states, the status tags and the step labels:
  https://www.figma.com/design/CEgxqWOzVulwfTUHhs0gUC/%F0%9F%94%A5-RESEARCH-DRAFTs?node-id=6552-27
  The mockup is final and wins over the issue text where they differ, with one exception: in the card
  "The relay block was replaced" the block number is drawn without a link, and it is a link as in the
  other cards.
- **Status tag on the other surfaces** — the cross-chain transactions list, the cross-chain token
  transfers list, the home page widget, the cross-chain messages on the transaction page. No mockup; the
  tag follows the legend of the node above.
- **Cross-chain users page** — `/cross-chain-users`, formerly `/ictt-users`: the renamed navigation
  item, title, column, sort options and empty state. No mockup.
- No new navigation entries. The one new cross-link is the replaced block number, to the block page of
  the chain's explorer.
- There is no mobile mockup; the existing lifecycle layout on mobile is kept.

## Implementation decisions

- **Which lifecycle to render** is decided by the presence of `extra.op_interop` on the message, not by
  the bridge id or a bridge type lookup.
- **One lifecycle component renders both kinds of message** from a per-step model: status, label,
  expiration, and which rows the step shows. Two pure functions build the model, one with the current
  rules for the other bridges and one from `safety` for OP interop.
- **Steps are derived per side from `safety`; the tag and the expiration line from `status`.** This gives
  the eight rows of the issue table and a defined result for the combinations the table does not list: a
  sent message whose source block is not final yet, and a relayed message whose destination became final
  before its source.
- **The shape of `extra.op_interop` is declared in the feature's API types** and read through a guard, as
  the generated type leaves `extra` untyped.
- **The replaced block link is a new interchain block entity**, built like the interchain transaction and
  address entities. Chain data has no block route of its own, so the link is the explorer URL plus the
  block page path with the block hash.
- **The step trigger of the shared lifecycle accordion gains a slot** for the label and the expiration
  line, as both sit in the step header row.
- **The expiration time is computed at render** with the shared date and time components; no timer.
- **Demo.** A `unichain_sepolia` preset is added to the dev server registry. The cross-chain envs for
  bridge `1004` were committed to `.env.extra` for the demo deploys, as neither instance has the feature
  configured, and removed after the demo.

## Out of scope

- Refreshing the page on its own while the status is not final.
- The ETH refund and the on-chain expiry record of an expired message (Q03).
- Showing the real sender and recipient of an ETH transfer in the Sender and Target rows instead of the
  bridge contract (Q03).
- The transaction of a replaced relay.
- The history of relay attempts.
- Any change to the lists beyond the status tag.
