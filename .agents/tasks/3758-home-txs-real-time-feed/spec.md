# Home page: transactions real-time feed toggle

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3758 |
| Feature branch | `issue-3758` |
| PM | Nikita S. |
| Designer | Tatyana |
| Backend | Victor |
| Minimum API version | Core API v12.2.0 (ships blockscout/blockscout#15175) |
| Slack channel | — |

## Context & goal

The home page "Latest transactions" widget shows five transactions fetched once, plus a notice line
("scanning new transactions…" / "N more transactions have come in") driven by a websocket counter. A
user who wants to watch the chain live has to reload or follow the link. The goal is a "Real-time feed"
switch on the widget, mirroring the one on the Flashblocks page: when on, newly validated transactions
slide into the list as they arrive, newest first, and the counter line disappears.

## Functional requirements

1. A new env var `NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED` with values `off` (toggle shown, off by
   default), `on` (toggle shown, on by default) and `hidden` (no toggle; current behaviour). Default `off`.
   Documented, validated, mocked and listed like the other homepage envs.
2. The toggle is a switch labelled "Real-time feed" with an info hint reading "See the latest
   transactions in real time, ordered chronologically." It sits in the tab row's right slot when the
   widget renders tabs on desktop, and on the title row when there are no tabs or on mobile. Match the
   Flashblocks page switch.
3. The toggle applies to the main "Latest txn" tab only. Other tabs (deposits, watchlist, cross-chain,
   ZetaChain) keep their current counter behaviour and never show the switch.
4. Toggle off: current behaviour, unchanged — five items, counter notice line, "View all" link.
5. Toggle on: the notice line is hidden, except to show the socket error alert when the feed connection
   closes or errors; the transactions of each message received from the transaction
   feed socket topic are inserted at the top of the list with the fade-in animation used by the latest
   blocks widget; the list keeps the five newest items, dropping the oldest; no refetch of the list
   resource. A message carries a batch (up to 100 transactions, oldest first), so one message can
   replace the whole list.
6. The user's toggle choice persists across reloads in a cookie. The env default applies only when the
   cookie is absent.
7. Toggle changes log an analytics event with the new state, through the shared analytics facade, so
   it reaches every enabled provider (Mixpanel, PostHog).
8. The RPC-degraded variant of the widget supports the same toggle: when on, new transactions from each
   polled block are prepended with the same fade-in animation, keeping the five newest, and the overflow
   counter line is hidden.
9. When the env is `off` or `on` but the backend does not broadcast transaction objects — the backend
   config's `transaction_broadcast_type` is not `transaction`, or the field is absent (older backend) —
   the toggle is hidden as if the env were `hidden`. Support is per-instance and off by default. While
   the backend config is loading, the toggle shows as a loading skeleton.

## Data & API

- List: `core:homepage_txs` (exists). Unchanged, used for the initial five items.
- Socket, toggle off: `transactions:new_transaction` topic, `transaction` event, count-only payload
  (`{ transaction: N }`). Unchanged.
- Socket, toggle on: new `transactions:new_transaction_feed` topic, `transaction` event, payload
  `{ transactions: [...] }` with items in the per-address channel shape (blockscout/blockscout#15175).
  Every transaction is pushed; a block is split into messages of at most 100 transactions (backend
  default), oldest first. Joining is rejected with `{ reason: "disabled" }` when the feed is off.
- Capability: `core:config_backend` (exists) gains `transaction_broadcast_type` (`"count"` |
  `"transaction"`), the signal for FR9. The field's type ships in `@blockscout/api-types` 12.2.0
  (published); the repo's pin has to move to it.
- Staging with the feed on: https://eth-sepolia.k8s-dev.blockscout.com.
- RPC fallback: the home RPC data context already receives every block's transactions via the public
  client; FR8 is a change in how it retains them, not a new data source.
- Env var: `NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED` (FR1), in the homepage slice config.
- Cookie: a new name in the shared cookie registry for the persisted toggle state (FR6).

## UI inventory

- Home page `/`, "Latest transactions" widget, main tab. Mockups are the inline images on the issue:
  toggle off (counter line present), toggle on (counter line hidden). No Figma node.
- Switch + hint: match the Flashblocks page's "Real-time feed" switch.
- No new routes, navigation entries, or cross-links.

## Implementation decisions

- **Socket objects, no refetch.** Live mode inserts the socket payload directly into the list resource's
  React Query cache, the way the latest blocks widget does for `blocks:new_block`. In live mode the
  widget subscribes to the feed topic and not to the count topic. Refetching on count was considered
  and rejected.
- **Scope held to the main tab** even though deposits and multichain-local widgets also have count
  sockets; those channels carry counts only and are out of scope.
- **Env is a three-value enum**, not a boolean, so operators can hide the toggle entirely.
- **Backend capability gate** (FR9): read `transaction_broadcast_type` from the backend config
  endpoint. The join rejection (`disabled`) is not used as the signal; it would show the toggle and
  then remove it.
- **Degraded view** (FR8): a real-time flag in the home RPC data context switches its transaction
  retention from "first five, count the rest" to "newest five". Small change, no refactor.
- **Counter line in live mode is hidden** (issue option a), not shown disabled (option b).
- **Live list size stays at five**; it does not grow like the Flashblocks table.
- **Analytics**: one custom event for the toggle, logged via the shared facade.

## Out of scope

- Any backend change (done in blockscout/blockscout#15175).
- Pending transactions feed (`transactions:new_pending_transaction_feed`); the live list shows
  validated transactions only.
- Real-time mode for deposits, watchlist, cross-chain, ZetaChain tabs, and the multichain explorer home.
- The transactions list page `/txs`.
