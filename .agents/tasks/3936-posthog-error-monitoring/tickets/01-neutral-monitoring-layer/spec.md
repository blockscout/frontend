# 01 — Neutral monitoring layer, Rollbar as its only sink

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 01 of #3936 |
| Blocked by | none |

## What to build

A prefactor: the app reports errors through a provider-neutral monitoring layer under
`src/shared/monitoring/`, and Rollbar becomes the one provider registered in it. What reaches Rollbar does
not change.

The layer mirrors `src/shared/analytics/`: a provider interface, a registry of enabled providers, the early
window error listener, the report queue with its replay on init, and a hook that replaces `useRollbar` and
keeps the three levels `warn`, `error` and `critical`. A report is a neutral value: level, an `Error` or a
message, custom data, and the time of the call. An `Error` may carry the call site's own title for it, and
the report says whether it was replayed and whether the window listener caught it: the Rollbar sink needs
all three to tell apart the calls it makes today. The Rollbar module under `src/services/rollbar/` is reduced
to a sink that loads its SDK and translates a neutral report into the SDK call it makes today, including the
client timestamp on a replayed report. The listener turns a thrown non-`Error` value into a message with the
value as custom data, which the sink passes on as it does today.

Each provider has its own buffer and init state, so one that is slow to load holds back no other.

Every call site moves to the neutral hook, and `_app.tsx` mounts the neutral provider. The error boundary
and the code editor pass the `Error` instead of a message with `cause` and `stack`; the Rollbar sink maps it
back to the message and custom data it sends today.

The filters stay where they are in this ticket: the own-bundle gate and the resource-load skip move with the
listener, and Rollbar's config keeps `checkIgnore`, `ignoredMessages` and `maxItems`. Ticket 02 moves them.

## Acceptance criteria

- [x] No file outside `src/services/rollbar/` and the monitoring registry imports `rollbar` or
      `src/services/rollbar`, except `src/pages/_error.tsx` for the server config; ESLint enforces it.
- [x] `useRollbar` and the Rollbar `Provider` no longer exist; all call sites use the neutral hook.
- [x] With only Rollbar configured, each call site produces the same Rollbar call as before: level, message,
      custom data. A spec on the Rollbar sink pins the error boundary and the code editor mappings.
- [x] The queue behaviours covered by the current `queue.isolated.spec.ts` are covered against the neutral
      layer: buffering and replay, the client timestamp, the queue cap, one shared init, the disabled state,
      a failed SDK load, and the early listener cases.
- [x] A provider whose init fails is dropped for the page load and the others keep receiving reports; with
      no provider enabled the hook reports nothing and no listener is installed.
- [x] `pnpm lint:tsc`, `pnpm lint:eslint --changed`, `pnpm test:code-complexity --changed` and the touched
      Vitest specs pass.

## Details

- The registry lists providers with an `isEnabled` check, as `src/shared/analytics/providers.ts` does. Init
  is per provider and independent, as in `src/shared/analytics/queue.ts`, so ticket 03 adds a provider
  without touching the queue.
- The ESLint ban follows the analytics vendor ban in `eslint.config.mjs` (`ANALYTICS_VENDOR_MESSAGE` and the
  allowlist beside it): the `rollbar` package and `src/services/rollbar` are importable only from the sink,
  the monitoring registry and `src/pages/_error.tsx`.
- The server-side error page, `serverConfig.ts` and its use of `isIgnoredExceptionClass` are out of the
  layer and stay as they are.
- `vitest/CONTEXT.md` names the Rollbar queue spec in its isolated-specs list; update the entries to the
  spec files that exist after the move.

## Leaf worklist

- [x] 1 `[agent]` Monitoring layer in `src/shared/monitoring/`: report type, provider interface, registry, queue, early listener, provider component and hook
- [x] 2 `[agent]` Reduce `src/services/rollbar/` to a sink and register it
- [x] 3 `[agent]` Move every call site and `_app.tsx` to the neutral API; pass the `Error` from the error boundary and the code editor
- [x] 4 `[agent]` ESLint ban on Rollbar imports outside the sink
- [x] 5 `[agent]` Port the queue spec to the layer, add the Rollbar sink spec, update `vitest/CONTEXT.md`
