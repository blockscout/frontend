# Project facts — this repo

The local part of home's `project.md`.

## Running the app

`pnpm dev:preset <alias>`, the first of the two ways in [Running locally](../../AGENTS.md#running-locally). A
ticket's **How to verify** line gives the command with its alias, and the route to open.

## Demo

- **The question.** Ask which preset(s) the demo deploys on. Offer the options that
  [The answer](../../skills/deploy-demo/demo-entries.md#the-answer) gives, and recommend one from the task:

  | Task | Recommend |
  | --- | --- |
  | a chain-type feature | that chain's preset |
  | multichain | `multichain` |
  | generic UI | `staging` |
  | nothing to deploy (agent instructions, tooling, CI) | `none` |

- **The `Demo` row** is written as [The row](../../skills/deploy-demo/demo-entries.md#the-row) says.
- **The deploy** follows [The runs](../../skills/deploy-demo/demo-entries.md#the-runs).

## Visual assets

An icon goes in `src/sprite/icons/`. Any other image goes in `public/static/`, in a subfolder for the feature
when it has several.
