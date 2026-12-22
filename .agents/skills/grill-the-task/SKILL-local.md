# Grill the task — what this repo adds

The local part of home's `grill-the-task` skill.

## Research

Each entry adds to the research step or the cross-check of the same name.

- **The codebase** — look for the `service:name` resources and the feature configs the task can build on.
- **The API** — the `resolve-api-url` skill resolves the request URL on an instance. Fetch the sample from that
  URL with `curl`.
- **Field propagation** — the proxy paths count too: BENS microservice data comes through the core API, and
  search results carry the same information as the entity pages.

## Interview domains

- **Env gating** — does the feature sit behind a new `NEXT_PUBLIC_*` env var or not. Settle the decision only.
  The mechanics belong to the `add-env-var` skill at implementation time.
- **Data & API** — the upcoming backend release that ships the API changes also goes into the spec header, as
  the minimum API version. The frontend release notes reference it.
- **Analytics & links** — custom Mixpanel events, only for a new interactive element worth tracking: page views
  are wired automatically. UTM query params on any hardcoded link to Blockscout or partner products.
