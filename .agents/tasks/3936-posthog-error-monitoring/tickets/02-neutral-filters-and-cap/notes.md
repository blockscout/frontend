# 02 — implementation findings

Read from the Rollbar SDK source in `node_modules/rollbar/src/` (`predicates.js`, `rateLimiter.js`,
`queue.js`, `errorParser.js`, `browser/transforms.js`, `browser/core.js`).

## `hostSafeList` stays in the Rollbar config

`urlIsSafeListed` reads only an item built from a stack trace, which after ticket 01 is an uncaught `Error`.
It passes the item when any frame's filename matches the configured app host, and drops it otherwise. An
item with no frames, a message item and an empty list all pass.

The own-bundle gate tests something else: that the event's filename contains `/_next/`, on any host. The
two agree whenever the page is served from `NEXT_PUBLIC_APP_HOST`, since the bundle URLs are relative to the
page origin (`next.config.js` sets no `assetPrefix`). On a page served from another host (an alias domain, a
proxy) the gate lets an uncaught error through and `hostSafeList` drops it.

So removing it changes what reaches Rollbar, and it stays. The cost: on such a host PostHog will receive
uncaught errors that Rollbar drops. This is the one filter left that is defined per provider (FR5).

## How Rollbar matched, and what the layer keeps

- `ignoredMessages` entries are compiled to `new RegExp(entry, 'gi')`, so the match is a case-insensitive
  substring match for the entries we have (none holds a regex metacharacter). The layer lower-cases both
  sides.
- The message Rollbar matched is the item's title: the string for a message item, the error's message for a
  trace. For an uncaught `Error` with a `cause`, Rollbar builds a `trace_chain` and matches the message of
  every error in the chain. The layer does the same: the title, plus the cause messages of an uncaught error.
- An error that app code reports reached Rollbar as a message item, so only its title was ever matched:
  never its class, its stack or its causes. The layer keeps that, which is what lets the code editor's
  render crash through the Monaco filter and what drops the error boundary's `NotFoundError` by message.
- `maxItems` is counted in `Queue._makeApiRequest`, after the predicates. The layer counts after its filters.
- The buffer cap of 100 per provider is gone: the cap of 10 per page load bounds every buffer.

## Where the layer differs from Rollbar's behaviour

Each is a case where Rollbar's check missed an item through the shape of its payload, not by intent.

1. **An uncaught `Error` with a `cause`.** Rollbar put it under `body.trace_chain`, while `checkIgnore`
   read `body.trace`, so neither the ignored classes nor the Monaco frame check applied. The layer applies
   both. Now dropped: an uncaught `AbortError` / `NotFoundError` that has a cause, and an uncaught error
   with a cause and a frame in the Monaco CDN bundle.
2. **The Monaco CDN path in the message of an uncaught `Error`.** Rollbar read `body.message.body`, which a
   trace item does not have. The layer matches the title of every report, and V8 repeats the message at the
   top of `error.stack`. Now dropped: an uncaught error whose message names the Monaco CDN while no frame
   does.
3. **The error class.** Rollbar took `error.name`, and `error.constructor.name` when the name is `Error`.
   The layer takes `error.name`. A production build minifies constructor names, so the fallback could match
   only in development.
4. **The notice at the cap.** On the 11th item Rollbar sent a "maxItems has been hit, ignoring errors until
   reset." message item in its place (`rateLimiter.js`). With the cap in the layer, Rollbar receives the 10
   reports and no notice.
5. **The page URL and the user agent** are read when the report is made. Rollbar read them when the item
   was logged, which for a buffered report is after its SDK loaded.
