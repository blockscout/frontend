# 03 — Live mode in the RPC-degraded widget

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 03 of #3758 |
| Blocked by | T01 |

## What to build

When the list resource fails and the widget falls back to RPC data, the "Real-time feed" switch keeps
working. Switch on: the transactions of each polled block are put on top with the fade-in of ticket 02, the
list keeps the five newest, and the overflow counter line is hidden. Switch off: the degraded widget is what
it is today — the first five transactions stay and the rest are counted. Covers FR8.

## Acceptance criteria

How to verify: `pnpm dev:preset staging`, block the `/api/v2/main-page/transactions` request in DevTools,
open `/`

- [x] The home RPC data context takes a real-time flag. Off: retention is unchanged (first five, total
      counted). On: each block's transactions are prepended and the list is trimmed to the five newest.
- [x] `LatestTxsDegraded` sets the flag from ticket 01's toggle state.
- [x] Switch on: the overflow counter line is not rendered.
- [x] Switch on: the rows a block brings in fade in; the rows already in the list do not.
- [x] Switch off: the counter adds each block's overflow once, not the running total again.
- [x] Receipt statuses still resolve for the transactions currently in the list after it rotates.
- [x] The other consumers of the context (latest blocks, stats widgets) are unaffected.
- [x] `LatestTxsDegraded.spec.tsx` covers both retention modes, the hidden counter line, the fade-in and the
      counter across blocks.
- [x] `(human)` In the degraded view with the switch on, new transactions fade in on top every polled block,
      the list stays at five and the counter line is hidden; with the switch off it behaves as before, with
      the counter growing by each block's transactions.

## Details

- The change is in `HomeRpcDataContextProvider`'s transaction retention only, per the spec's "Degraded
  view" decision: small change, no refactor.
- The capability gate of ticket 01 reads `core:config_backend`. If that request fails together with the
  list resource, the switch is hidden and the degraded widget stays in count mode; nothing to handle here.
- Within one block, order the transactions so the newest is on top, consistent with ticket 02.
- Flipping the switch mid-session behaves as in ticket 02: on continues from the five items shown; off
  keeps the list and restarts the counter from zero.
- `LatestTxsDegradedNewItems` used to feed the whole overflow to `useGradualIncrement` on every block, so
  the count-mode counter added the running total again each time. It now adds only the growth since the
  last block. Fixed here at the developer's request.

## Leaf worklist

- [x] 1 `[agent]` Real-time flag in the home RPC data context: newest-five retention when on
- [x] 2 `[agent]` `LatestTxsDegraded`: pass the toggle state, hide the overflow counter line when on
- [x] 3 `[agent]` Extend `LatestTxsDegraded.spec.tsx` for both modes
- [x] 4 `[agent]` `LatestTxsDegraded`: fade in the rows a block brings in, as `LatestTxs` does
- [x] 5 `[agent]` `LatestTxsDegradedNewItems`: count each block's overflow once
