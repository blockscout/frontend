# Add PostHog as an alternative error monitoring provider

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3936 |
| Feature branch | `issue-3936` |
| Demo | none |

## Context & goal

Client-side errors go to Rollbar only, and the Rollbar module *is* the app's monitoring API: the early
error listeners, the report queue, the noise filters and every call site are Rollbar-specific. The team
wants to evaluate PostHog error tracking on a live instance, against a self-hosted PostHog deployment,
before deciding whether it replaces Rollbar. The goal is PostHog as a second, optional, env-configured
monitoring provider that receives exactly the same stream of reports Rollbar receives, so the trial
compares the two tools and not two filter sets.

## Functional requirements

1. PostHog error monitoring is enabled by a new opt-in boolean env var and only when
   `NEXT_PUBLIC_POSTHOG_API_KEY` is set. With the PostHog key set and the flag absent, no error is sent
   to PostHog. The flag is documented, validated and mocked.
2. Each provider is enabled independently: Rollbar alone, PostHog alone, both, or neither all work.
3. With only Rollbar configured, what reaches Rollbar is unchanged: the same reports, with the same
   level, message, custom data and context, and the same reports dropped. Exceptions, each a case where
   Rollbar's own checks missed an item through the shape of its payload:
   - An uncaught error with a `cause` is matched against the ignored error classes and the Monaco CDN
     frames like any other uncaught error. Rollbar skipped both checks for it.
   - An uncaught error whose message names the Monaco CDN is dropped even when no stack frame does.
   - The error class is the error's `name`; Rollbar's fallback to the constructor name is gone.
   - Rollbar's own "maxItems has been hit" notice is no longer sent in place of the 11th report.
   - The page URL and the user agent a filter reads are those at the time of the call, not at the time
     a buffered report is replayed.
   - On a page served from a host other than `NEXT_PUBLIC_APP_HOST`, uncaught reports that Rollbar's
     `hostSafeList` drops still count toward the 10-report cap (FR6).
4. Every report that reaches Rollbar from the browser also reaches PostHog error tracking when it is
   enabled: uncaught errors from the app's own bundle, page crashes caught by the error boundary, and
   every explicit report made by app code.
5. Every noise filter applies to both providers identically. A report dropped for one is dropped for
   the other; no filter is defined per provider. Exception: Rollbar's `hostSafeList` stays in its config.
   It drops an uncaught error with no stack frame on `NEXT_PUBLIC_APP_HOST`, which differs from the
   own-bundle gate only on a page served from another host; there PostHog receives uncaught errors that
   Rollbar drops.
6. At most 10 reports are sent per page load, counted once for all providers.
7. A PostHog report carries the severity of the original call (warning, error, critical), the app
   environment, the code version and the app instance.
8. A report built from a real `Error` reaches PostHog as that error, with its type, message and stack.
   A message-only report reaches PostHog as an exception whose message is that text.
9. PostHog error monitoring follows the gating of PostHog analytics: off in private mode, and off when
   Usercentrics is configured and the user has not consented to the "PostHog" service.
10. Errors go to the same PostHog project and host as analytics, through one SDK instance. The host
    stays configurable through `NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES`, which is how a self-hosted
    deployment is addressed.
11. The PostHog SDK's own exception autocapture stays off; the app decides what is reported. Operator
    overrides in `NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES` win over this default `capture_exceptions: false`.
12. Reports made before a provider's SDK has loaded are buffered and replayed to it. A provider whose
    SDK fails to load is disabled for the page load without affecting the other.
13. No call site imports a vendor module to report an error; all go through a provider-neutral
    monitoring API.

## Data & API

No backend API involved. Environment variables:

- `NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED` — new, boolean, opt-in; requires
  `NEXT_PUBLIC_POSTHOG_API_KEY`. Ships in the next release.
- `NEXT_PUBLIC_POSTHOG_API_KEY`, `NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES` — existing, unchanged.
- `NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN` — existing, unchanged.

Third-party references:

- Capturing and filtering exceptions - https://posthog.com/docs/error-tracking/capture
- The `posthog-js` config - https://posthog.com/docs/libraries/js/config
- Issue statuses and suppression - https://posthog.com/docs/error-tracking/managing-issues

## UI inventory

No user-facing UI. The existing "Test error" control on the login page keeps working and reports through
the neutral API, which makes it the manual check that a report reaches each enabled provider.

## Implementation decisions

- **Provider-neutral monitoring layer under `src/shared/monitoring/`**, mirroring `src/shared/analytics/`.
  It owns the provider interface, the registry of enabled providers, the early window error listener, the
  report queue, the filters and the per-page cap. Its hook replaces `useRollbar` at every call site and
  keeps the three levels: `warn`, `error`, `critical`.
- **Providers are thin sinks under `src/services/`**: the Rollbar module reduced to one, a PostHog
  monitoring provider as the other. A sink only translates a neutral report into its SDK's call.
- **Filters are rewritten against a neutral report**: error class, message, stack frames, user agent and
  page URL. They run once, before fan-out. Today's filters are split between the queue (own-bundle gate,
  resource-load skip) and Rollbar's config (`checkIgnore`, `ignoredMessages`), and several read Rollbar's
  payload shape; all move, with their reason comments, and Rollbar's config keeps no filter of its own.
  The existing filter specs are ported and are the guard for FR3.
- **The neutral API takes the `Error` where the call site has one.** The error boundary and the code
  editor pass a message plus `cause` and `stack` today; they pass the error instead. The Rollbar sink maps
  it back to the shape it sends today (FR3); the PostHog sink calls `captureException` with the error.
- **Severity** is sent to PostHog as the `$exception_level` property. Whether PostHog's UI makes use of
  it is one of the things the trial judges.
- **No release tag.** The installed SDK has no release option, and PostHog's own releases need a
  source-map upload; the code version on each event identifies the build.
- **One PostHog SDK init, shared by analytics and monitoring.** Whichever of the two inits first starts
  it, so a page that crashes before analytics inits still reports to PostHog. A report sent before
  analytics has identified the user is anonymous.
- **`advanced_disable_flags` stays on**, so the SDK fetches no remote config and applies no suppression
  rules in the browser. Rules and suppressed issues defined in PostHog still drop events at ingestion.
- **No unhandled-rejection listener and no SDK autocapture**: the coverage decisions of the current
  queue carry over unchanged to both providers.
- **CSP and Usercentrics are untouched**: the existing PostHog policy and consent entry already cover
  the same host and service.
- **Server-side error page** keeps its own Rollbar instance and its filter on ignored exception
  classes; it is outside the neutral layer.

## Out of scope

- Removing or deprecating Rollbar; the keep-or-replace decision follows the trial.
- Server-side reporting to PostHog (`posthog-node`); SSR crashes stay Rollbar-only.
- Source-map upload to PostHog.
- Breadcrumbs through `addExceptionStep`, as a stand-in for Rollbar's telemetry trail.
- Suppression rules applied in the browser (needs the remote config fetch).
- A PostHog provider doc for the `triage-monitoring-event` skill.
- Enabling error tracking in the PostHog project, its alerts, and rolling the flag out to deployed
  instances.
