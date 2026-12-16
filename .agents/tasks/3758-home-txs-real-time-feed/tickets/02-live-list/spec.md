# 02 — Live list on the main tab

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 02 of #3758 |
| Blocked by | T01 |

## What to build

With the "Real-time feed" switch on, the main "Latest txn" tab becomes a live list: every message from the
transaction feed socket topic puts its transactions at the top, newest first, with the fade-in the latest
blocks widget uses; the list keeps the five newest and drops the rest; the counter line is gone. With the
switch off, the widget is exactly what it is today. Covers FR4 and FR5.

## Acceptance criteria

How to verify: `pnpm dev:preset staging`, open `/`, flip the switch

- [x] Switch on: the widget joins `transactions:new_transaction_feed` and does not join
      `transactions:new_transaction`. Switch off: the reverse.
- [x] Each feed message's transactions are written into the `core:homepage_txs` query cache, newest first,
      trimmed to five. The list resource is not refetched.
- [x] A message is a batch ordered oldest first: after a batch of five or more, the list holds that batch's
      five newest, the newest on top.
- [x] A transaction already in the list is not duplicated.
- [x] Switch on: the counter notice line is not rendered, except to show the socket error alert when the
      feed channel closes or errors.
- [x] Switch off: five items, counter notice line and "View all transactions" link behave as before.
- [x] Rows inserted by the feed carry the fade-in animation; the initial five do not.
- [x] Unit tests cover the cache update: prepend order within a batch, trim to five, a batch larger than
      five, a duplicate hash.
- [x] A `LatestTxs` component spec covers the switch: the topic joined in each mode, feed batches on top
      newest first, no counter line when on, fade-in on feed rows only, and the counter restarting from
      zero when switched off. No new Playwright case.
- [x] `(human)` On staging with the switch on, transactions slide in as blocks arrive, the list stays at
      five and the counter line is hidden; flipping the switch off and on again behaves sensibly.
- [x] `(human)` No visible stutter or runaway re-rendering on a busy block (a 100-transaction batch).

## Details

- Topic `transactions:new_transaction_feed`, event `transaction`, payload `{ transactions: [...] }`, items
  in the per-address channel shape. Type the message next to the existing socket message types
  (`SocketMessage` in `src/api/socket/types.ts`).
- Pattern to match: the latest blocks widget — socket payload into the React Query cache, and
  `useInitialList` for the fade-in (`LatestBlocks`, `useHomeBlocksData`).
- The count subscription today is `useTxsSocketTypeAll` with type `txs_home`; live mode disables it and
  does not change it for the `/txs` page.
- Toggle state and availability come from ticket 01's hook. When the switch is hidden the widget runs in
  count mode.
- Flipping the switch mid-session: on continues from the five items currently cached; off restarts the
  counter from zero and leaves the list as it is.

## Leaf worklist

- [x] 1 `[agent]` Type the feed topic and its `transaction` message in the socket types
- [x] 2 `[agent]` Feed subscription that writes batches into the `core:homepage_txs` cache, newest five kept
- [x] 3 `[agent]` `LatestTxs`: switch between count mode and live mode, notice line rule, fade-in on new rows
- [x] 4 `[agent]` Unit tests for the cache update
- [x] 5 `[agent]` Component spec for `LatestTxs` with the switch (`LatestTxs.isolated.spec.tsx`)
