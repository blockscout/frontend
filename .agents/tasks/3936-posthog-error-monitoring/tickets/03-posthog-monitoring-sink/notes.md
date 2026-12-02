# 03 — implementation findings

Read from the installed `posthog-js` 1.454.0 (`node_modules/posthog-js/lib/src/posthog-core.js`,
`posthog-exceptions.js`, `extensions/exception-autocapture/index.js`, `types.d.ts`), `@posthog/types`
(`posthog-config.d.ts`) and `@posthog/core` (`error-tracking/release.mjs`), and from the PostHog docs the
main spec links.

## There is no `error_tracking.release` option

`ErrorTrackingOptions` holds `captureExtensionExceptions`, the rate limiter fields and `exception_steps`.
Nothing in it, and nothing else in `PostHogConfig`, names a release.

The one release hook in the SDK is `getInjectedReleaseId()`: it reads `globalThis._posthogReleaseId` (or
`process.env.POSTHOG_RELEASE_ID`) and sends it as `$release_id` on the exception event. The docs
(https://posthog.com/docs/error-tracking/releases) say a release is created by `posthog-cli sourcemap
upload`, and that exceptions "inherit the release information recorded during injection".

Hypothesis, not confirmed by a source: `$release_id` must be the id of a release record the CLI created,
so a string the app makes up would not show as a release in the PostHog UI. The docs do not say what the id
must equal, and the ingestion source was not read.

What the sink does instead: nothing. A plain `release` property, `blockscout-frontend@<code version>`, was
tried and dropped: it only repeated `code_version` behind a prefix that is the same on every event.

## How `captureException` builds the event

- `captureException(error, additionalProperties)` merges `additionalProperties` **over** the properties it
  builds from the error. The builder always sets `$exception_level: 'error'`, so the level has to go in
  through the second argument.
- The SDK's level vocabulary is `fatal`, `error`, `warning`, `log`, `info`, `debug`. The sink maps
  `warn` → `warning`, `error` → `error`, `critical` → `fatal`.
- A string is coerced to an exception of type `Error` whose value is the string, with a synthetic stack
  taken at the `captureException` call.
- `captureException` takes no timestamp. A replayed report carries `client_timestamp` in unix seconds, as
  the Rollbar sink does.
- `sendExceptionEvent` drops an exception with a frame from a browser extension, one that names an injected
  browser global, and one thrown from the PostHog bundle. These run in the browser with
  `advanced_disable_flags` on, and Rollbar has no counterpart. Not expected to matter: the own-bundle gate
  already keeps uncaught extension errors out of the layer.

## The SDK's bot filter is a filter Rollbar does not have

Seen in the browser check: with a `HeadlessChrome` user agent the SDK logged "Events are being dropped
because the user agent looks like a bot" and sent no `$exception`, while Rollbar received the same report.
The SDK option is `opt_out_useragent_filter`, off by default, and it covers analytics events too. The
layer's own bot and headless checks did not drop that report. This is a second case, beside `hostSafeList`,
where the two providers can differ (FR5). Left as it is: turning the option on would also change analytics.

## Browser check

`pnpm dev:preset gnosis_chiado`, `/login`, placeholder keys, every request to PostHog and Rollbar answered
locally so nothing left the machine. One click made before the SDK init and one after: each produced one
Rollbar item and one PostHog `$exception` of type `Error`, value `Test error`, with `$exception_level:
error`, `payload: foo`, `environment`, `code_version` and `app_instance` (and `release`, since removed); the first also carried
`client_timestamp`.

## Exception autocapture

`capture_exceptions` left undefined falls back to the remote config, which `advanced_disable_flags` never
fetches. The init sets `capture_exceptions: false` anyway, so an override that turns the remote config back
on does not also turn autocapture on.

## One init

`src/services/posthog/sdk.ts` owns the init. The analytics provider and the monitoring sink both call it;
the first call starts it and the other joins.

The first version had the sink only wait for the init the analytics provider makes. Found by the developer
with a `throw` in a mount effect on `/login`: Rollbar received the crash and PostHog did not. Cause, read
from the code and not confirmed in a running app: the analytics init is scheduled from the page wrapper,
which sits inside the error boundary, so a crash on mount unmounts it and cancels the init before it runs.
The sink then never became ready.

Because either side may start the init, it takes no options. The analytics debug flag is applied with
`set_config` after the init, so the SDK's own logs from the init itself are not shown in debug mode.
