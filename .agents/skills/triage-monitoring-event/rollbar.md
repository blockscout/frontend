# Rollbar

The provider part of the `triage-monitoring-event` skill.

Rollbar is reached through its MCP server (`@rollbar/mcp-server`, tools prefixed `mcp__rollbar__`).
The tool schemas are the manual for names and parameters; this file holds only what they cannot say.

## Precheck

Call the cheapest read: list the projects. Three ways it fails, each a stop with its remedy:

- **No `mcp__rollbar__*` tools in the session** — the server is not configured. Add it to the MCP
  config with the token in its environment:
  `claude mcp add rollbar -e ROLLBAR_ACCOUNT_ACCESS_TOKEN=<token> -- npx -y @rollbar/mcp-server`.
- **Auth error** — `ROLLBAR_ACCOUNT_ACCESS_TOKEN` is missing or wrong in the server's environment. It
  is an account access token (Rollbar → account settings → Account Access Tokens) with **read and
  write** scope; read-only cannot mute.
- **Project list without `Frontend`** — the token belongs to another account. Same remedy.

Other token sources the server accepts (`ROLLBAR_ACCESS_TOKEN`, `.rollbar-mcp.json`) are in its README;
the variable above is the one this skill expects.

## Reading an event

- An event is an **item**. The URL ends `/item/Frontend/<counter>`; the counter, plus the project
  `Frontend`, is what the read tools take.
- Fetch the item details, then list occurrences with a limit of five or so. A full occurrence nests its
  payload under `data`: the page is `data.request.url`, the user agent `data.client.javascript.browser`,
  the release `data.code_version` and the console trail `data.body.telemetry`.
- The list is budgeted by `max_tokens`. When the response carries a top-level `_truncation`, some
  occurrences came back below `full` (`_tier` says which): the `compact` tier keeps only level,
  environment, `code_version` and the exception message, so page, user agent and telemetry are gone.
  Raise `max_tokens` or lower the limit until the ones to read are `full`.
- A **group item** answers `group_item_not_supported` instead of a list: its occurrences are on its
  constituent items, which the response does not name — the skill stops there and asks for one.
- **Frames name the source only in a trace of a final release.** Source maps are uploaded when a
  `vX.Y.Z` release is published, and Rollbar applies them to `data.body.trace` or
  `data.body.trace_chain`: an uncaught error, or one from the error page. Everywhere else frames are
  minified, and file, line and column name nothing: on an alpha or a commit-SHA `code_version`, on a
  release older than the upload, on a release whose upload failed, and in the `custom.stack` of an error
  the app reported itself. There only the message, the page, the telemetry and the release locate the
  code.
- A frame's file is on the placeholder host `dynamichost`, which the app puts in place of its own host so
  that one upload serves every instance. The real host is in `data.request.url`.

## Muting

Update the item to status `muted`. The update tool takes the item's numeric **`id`** from the details
response (the long one, `1806137227`-shaped) — **not** the counter from the URL. They are different numbers.

An already-fixed event is **not** resolved here: `resolvedInVersion` reactivates only on a semver `>=` or,
when both sides are SHAs, on commit ancestry, and the deployed `code_version` is a release tag while the
fix is a commit SHA, so the item would never reopen. Leave it active.
