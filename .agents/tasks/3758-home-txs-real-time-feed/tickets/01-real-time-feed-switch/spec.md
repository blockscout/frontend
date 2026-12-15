# 01 — "Real-time feed" switch: shown, gated, persisted, tracked

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 01 of #3758 |
| Blocked by | none |

## What to build

The home page "Latest transactions" widget gets a "Real-time feed" switch with an info hint, on the main
tab only. An operator controls it with `NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED` (`off` / `on` / `hidden`),
and it only appears on an instance whose backend broadcasts transaction objects. The user's choice survives
a reload, and every change is logged to analytics. In this ticket the switch holds its state and nothing
reads it yet: the list and the counter line behave as before in both positions. Covers FR1, FR2, FR3, FR6,
FR7 and FR9.

## Acceptance criteria

How to verify: `pnpm dev:preset staging` (backend feed on) and `pnpm dev:preset eth` (feed off), open `/`

- [x] `@blockscout/api-types` is pinned to `12.2.0` and `pnpm lint:tsc` passes.
- [x] `NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED` is documented, read in the home slice config, validated as
      `off` | `on` | `hidden` with default `off`, and present in the env mocks and presets the other
      homepage envs are in.
- [x] The switch is hidden when the env is `hidden`, and when `transaction_broadcast_type` from
      `core:config_backend` is not `transaction`, is absent, or the request failed.
- [x] While the env is `off` or `on` and the `core:config_backend` request is loading, the switch renders
      as a loading skeleton in its place.
- [x] When the env is `hidden`, nothing renders in the switch's place, no skeleton included, and
      `core:config_backend` is not requested for it.
- [x] The switch renders in the tab row's right slot when the widget renders tabs on desktop, and on the
      title row when it does not or on mobile.
- [x] The switch is not rendered while a tab other than the main one is selected.
- [x] The initial state is the cookie's value when the cookie exists, else the env default. A change writes
      the cookie.
- [x] A change logs `EventTypes.HOMEPAGE_TXS_REAL_TIME_FEED` with `{ Action: 'On' | 'Off' }` through the
      shared analytics facade.
- [x] Unit tests cover the visibility rule (env × backend capability, loading included) and the initial-state rule
      (cookie × env default).
- [x] `(human)` The switch and hint match the Flashblocks page switch and the issue mockups, in both
      placements (with tabs, without tabs) and on mobile.

## Details

- No Figma node. The mockups are the inline images on the issue; the reference component is the switch on
  the Flashblocks page (`Flashblocks`).
- Hint text: "See the latest transactions in real time, ordered chronologically."
- Capability: read `transaction_broadcast_type` from the existing `core:config_backend` resource. The
  field's type arrives with the 12.2.0 pin; no local type for it.
- The switch lives in `Transactions`, which owns the title row and the tabs. The toggle state has to be
  readable by `LatestTxs` and `LatestTxsDegraded` in tickets 02 and 03, so expose it from one hook or
  context in the home slice, not from local state in `Transactions`.
- Cookie: a new name in the shared cookie registry (`src/shared/storage/cookies`).
- Analytics: a new member of `EventTypes` with value `'Homepage txs real-time feed'` and its payload type,
  logged with `logEvent`.
- The effective visibility (env and capability combined) is what tickets 02 and 03 treat as "the feature is
  available": when the switch is hidden or still a skeleton, the state reads as off whatever the cookie
  says.

## Skill inputs

### `add-env-var`

- Value type: primitive, a string enum `off` | `on` | `hidden`. Optional, default `off`.
- External URL: no. Steps 4 and 5 do not apply.
- Mode: default mode only. The multichain home is out of scope, so the multichain validator schema is not
  touched.
- Config area: existing — the home slice config (`src/slices/home/config.ts`); docs row next to the other
  `NEXT_PUBLIC_HOMEPAGE_*` rows.
- Private mode: does not apply.

## Leaf worklist

- [x] 1 `[agent]` Pin `@blockscout/api-types` to `12.2.0`, reinstall, fix what `pnpm lint:tsc` surfaces
- [x] 2 `[agent]` Add `NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED` — skill: `add-env-var`
- [x] 3 `[agent]` Toggle state: backend capability gate, cookie persistence, env default, shared access for the widget's children
- [x] 4 `[agent]` Switch and hint in `Transactions` in both placements, hidden off the main tab, with the analytics event
- [x] 5 `[agent]` Unit tests for the visibility and initial-state rules
