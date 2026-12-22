# Project facts — this repo

The local part of home's `project.md`: the facts about this repo that several task skills need.

## Running the app

`pnpm dev:preset <alias>` starts the app with the config of a live instance. The aliases are in
`tools/dev-server/registry.json`. A ticket's **How to verify** line gives the command with its alias, and the
route to open.

## Demo

What an answer may hold, how the `Demo` row is written and how its entries deploy are in
`.agents/skills/deploy-demo/demo-entries.md`.

- **The question** is asked on every task, because `none` is a decision and the land step reads it. Ask which
  preset(s) the demo deploys on. Offer the options that file gives, and recommend one from the task:

  | Task | Recommend |
  | --- | --- |
  | a chain-type feature | that chain's preset |
  | multichain | `multichain` |
  | generic UI | `staging` |
  | nothing to deploy (agent instructions, tooling, CI) | `none` |

- **The `Demo` row** is always in the spec header, `none` included. The entries are positional, so the order
  rule of that file applies. A small task with no spec keeps the answer in session, for the demo offer of
  `create-pr` Mode C.
- **The deploy** is one `deploy-demo` run per entry, sequentially, with the inputs that file's table gives. Read
  a failed first run the way it describes. `none` deploys nothing.

## Visual assets

An icon goes in `src/sprite/icons/`.
