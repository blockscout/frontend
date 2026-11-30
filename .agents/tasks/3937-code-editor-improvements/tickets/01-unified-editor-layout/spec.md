# 01 — Unified editor layout

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 01 of #3937 |
| Blocked by | none |

## What to build

A contract with a single source file opens in the same layout as a multi-file one: a tab row with one tab,
breadcrumbs and the side bar, whose Explorer lists the one file. This holds for every language. The editor
has one height for every contract, equal to the height of the loading skeleton. Covers requirements 1–2.

This is the prefactor of the task: it removes the single-file branch of `CodeEditor`, so every later ticket
changes one layout.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified flattened single-file contract
and of a multi-file one

- [ ] `CodeEditor` has no branch on the number of files; one render path serves every contract
- [ ] The editor container has the same height for a single-file and a multi-file contract, and the
      loading skeleton has that height too
- [ ] A single-file contract shows one tab whose close button is disabled, breadcrumbs, and the side bar
      with the one file in the Explorer
- [ ] The Search tab works for a single-file contract
- [ ] `(human)` A single-file Solidity contract and a single-file non-Solidity contract show the full
      layout on desktop and mobile widths, and the page does not jump when the editor replaces the skeleton

## Details

- Replaces requirement 12 of the task 3904 spec, as the parent spec's Implementation decisions state.
- `ContractCode.pw.tsx` renders the editor; if a baseline of it changes, the diff is explained by
  requirements 1–2.

## Leaf worklist

- [ ] 1 `[agent]` Remove the single-file branch of `CodeEditor` and settle the one editor height
- [ ] 2 `[agent]` Check the Explorer and Search tabs with a one-file `data` and fix what assumed several files
