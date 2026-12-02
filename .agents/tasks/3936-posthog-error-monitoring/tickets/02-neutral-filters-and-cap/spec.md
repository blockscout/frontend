# 02 — Filters and the per-page cap move to the neutral layer

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 02 of #3936 |
| Blocked by | T01 |

## What to build

Every noise filter runs once in the monitoring layer, on the neutral report, before the report is fanned
out to the providers. The cap of reports per page load is counted there too, once for all providers. After
this ticket a provider receives only reports that should be sent, and Rollbar's client config defines no
filter and no cap of its own.

The filters to move are the ones in `buildClientConfig` (`checkIgnore` and `ignoredMessages`) and the two in
the early listener (the own-bundle gate and the resource-load skip). Those that read Rollbar's payload shape
are rewritten against what the neutral report offers: error class, message, stack frames, user agent and
page URL. Each filter keeps its reason comment. What reaches Rollbar, and what is dropped, does not change.

## Acceptance criteria

- [x] `buildClientConfig` has no `checkIgnore`, `ignoredMessages` or `maxItems`.
- [x] Each filter in today's `checkIgnore` and `ignoredMessages` has a counterpart in the layer with its
      reason comment, and a spec case that a matching report reaches no provider.
- [x] The cases of `src/services/rollbar/utils.spec.ts` are ported to the neutral filters; the ignored
      exception class and Monaco CDN cases run against an `Error` and against a message-only report.
- [x] A report the error boundary makes from a `NotFoundError` is dropped, as it is today through the
      message match.
- [x] The 11th report of a page load reaches no provider; a filtered report does not count toward the cap.
- [x] `pnpm lint:tsc`, `pnpm lint:eslint --changed`, `pnpm test:code-complexity --changed` and the touched
      Vitest specs pass.

## Details

- Rollbar matched `ignoredMessages` as substrings of the message and counted `maxItems` after its own
  filters; keep both semantics.
- `hostSafeList` is a Rollbar option on the trace's hosts, not one of the app's filters. Check what it drops
  today next to the own-bundle gate: keep it in the Rollbar config only if removing it changes what reaches
  Rollbar, and record the finding in `notes.md`.
- `isIgnoredExceptionClass` is also used by the server-side error page on Rollbar's payload shape. That use
  stays in `src/services/rollbar/`; the layer gets its own check on the neutral report, and the list of
  ignored classes has one definition.
- The filters that read `window` (user agent, page URL) take those values as input, so the filter functions
  are pure and the specs need no globals.
- `.agents/skills/triage-monitoring-event/rollbar.md` and `SKILL.md` may point at the filter locations;
  update any pointer the move breaks.

## Leaf worklist

- [x] 1 `[agent]` Neutral filters in `src/shared/monitoring/`, with their reason comments, run before fan-out
- [x] 2 `[agent]` Per-page cap in the layer
- [x] 3 `[agent]` Strip the filters and `maxItems` from the Rollbar client config and its utils
- [x] 4 `[agent]` Port the filter specs, add the cap spec, fix doc pointers
