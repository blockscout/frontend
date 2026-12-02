# 03 — PostHog monitoring sink behind the new flag

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 03 of #3936 |
| Blocked by | T01, T02 |

## What to build

With `NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED=true` and a PostHog API key, every report the monitoring
layer sends also reaches PostHog error tracking, in the same project and through the same SDK instance as
analytics. Without the flag, PostHog receives no error. Rollbar and PostHog are enabled independently.

The PostHog sink is a second provider in the monitoring registry. It shares one SDK init with the analytics
provider: whichever of the two inits first starts it, and reports made before it completes are replayed by
the layer's queue. A report built from an `Error` goes to `captureException` as that error; a message-only report goes
as an exception whose message is the text. Each carries the severity of the call as `$exception_level`, the
custom data, and the app environment, code version and app instance. The SDK init keeps exception
autocapture off.

## Acceptance criteria

How to verify: `pnpm dev:preset <alias>` with `NEXT_PUBLIC_POSTHOG_API_KEY`,
`NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED=true` and `NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN` in `.env.local`,
open `/login`, press "Test error"

- [x] The flag is documented in `docs/ENVS.md`, validated with a rule that it requires
      `NEXT_PUBLIC_POSTHOG_API_KEY`, and present in the validator mocks.
- [x] The PostHog sink is enabled only when the flag is `true` and the gated API key is present; a spec
      covers key without flag, flag with key, and the key removed by private mode or missing consent.
- [x] A spec pins the `captureException` call for an `Error` report and for a message-only report: the
      error, the level property for each of the three levels, the custom data, and the environment, code
      version and instance.
- [x] The SDK init leaves exception autocapture off and `advanced_disable_flags` on;
      `NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES` still wins over the defaults. No release tag is sent.
- [x] `posthog.init` is called once per page load with analytics and monitoring both enabled, whichever
      inits first.
- [x] A page crash is reported to PostHog on a page where analytics never inits.
- [x] A report made before the SDK init is replayed to PostHog after it; a failed PostHog init leaves
      Rollbar reporting.
- [x] `pnpm lint:tsc`, `pnpm lint:eslint --changed`, `pnpm test:code-complexity --changed` and the touched
      Vitest specs pass.
- [x] `(human)` "Test error" appears in PostHog error tracking and in Rollbar, with its level, code version and
      custom data in PostHog.
- [x] `(human)` With only Rollbar configured, the Rollbar occurrence of "Test error" and of a page crash
      matches what production sends today.

## Details

- Environment, code version and instance are derived in `src/services/rollbar/config.ts` today. They are
  app facts, not Rollbar's: both sinks read them from one place.
- The sink lives in `src/services/posthog/` beside the analytics provider and shares its SDK handle; the
  ESLint allowlist for `posthog-js` already covers that folder.
- The monitoring provider's `init` starts or joins the shared init of the PostHog SDK, resolves when it
  has completed and rejects when it fails, so the layer's own rules for replay and for a failed provider apply unchanged.
- Whether the release option can be set at init without source maps, and the exact property names PostHog
  reads, are in the spec's third-party references; check them against the installed `posthog-js` version.
- No change to the CSP policy or to the Usercentrics services.

## Skill inputs

### `add-env-var`

- Variable: `NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED`
- Value type: primitive boolean, opt-in (`=== 'true'`), optional, default `false`
- External URL: no; Steps 4 and 5 do not apply
- Mode: default and multichain, through the shared `deploy/tools/envs-validator/schemas/services.ts`
- Companion rule: requires `NEXT_PUBLIC_POSTHOG_API_KEY`, as `NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES` does
- Config area: existing, `src/services/posthog/config.ts`
- Private mode: nothing new to gate; the sink is enabled only when the already-gated `apiKey` is present
- `docs/ENVS.md`: the PostHog rows under External services, Version `upcoming`

## Leaf worklist

- [x] 1 `[agent]` Add `NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED` — skill: `add-env-var`
- [x] 2 `[agent]` Shared SDK init: release tag and autocapture off in the PostHog init, a handle the monitoring sink can wait on
- [x] 3 `[agent]` PostHog monitoring sink and its registration
- [x] 4 `[agent]` Specs for the sink, the init options and the enabled check
