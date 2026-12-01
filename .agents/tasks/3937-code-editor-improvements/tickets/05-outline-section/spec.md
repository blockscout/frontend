# 05 — Outline section

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 05 of #3937 |
| Blocked by | T01, T04 |

## What to build

For a Solidity file the Explorer tab shows an Outline section under the file tree or list. It lists the
declarations of the file in the active tab, grouped by kind inside each contract, interface or library,
each entry with an icon for its kind. Selecting an entry reveals the declaration in the editor and places
the cursor on it; the entry that contains the editor cursor is highlighted and the highlight follows the
cursor. The header collapses the section and carries a collapse-all button. A file with no declarations
shows "No symbols found". Covers requirements 7–15.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified multi-file Solidity contract, a
flattened single-file one and a non-Solidity one

- [x] The section renders in the Explorer tab for Solidity only; it is absent for other languages and on
      the Search tab
- [x] It shows the symbols of the active tab's file, from the scanner of T04, and updates when the active
      tab changes
- [x] Members are grouped by kind under a text heading per group; entries follow source order
- [x] Every entry has the icon of its kind from [`../../outline-icons.md`](../../outline-icons.md)
- [x] Selecting an entry reveals its declaration and puts the cursor on the name; on mobile it also closes
      the drawer
- [x] The entry containing the cursor is highlighted and follows cursor moves
- [x] The collapse-all button collapses every top-level entry
- [x] A Solidity file with no declarations shows "No symbols found"
- [x] The section is collapsible by its header, expanded by default, and takes about 40% of the side bar
      height; the file list and the outline scroll independently
- [x] Unit tests cover the grouping of members by kind and the lookup of the entry that contains a position
- [x] `(human)` The `modifier` and `error` icons proposed in `outline-icons.md` read well in both color
      modes; swap them if not, keeping `error` different from `event`
- [x] `(human)` Selection, the cursor-follow highlight and collapse-all behave as in VS Code on a real
      multi-contract file

## Details

- The section is a custom component: standalone Monaco has no outline view, and the symbols come straight
  from the scanner.
- Rows match the `CodeEditorFileTree` rows in height, font, hover and selection.
- The icons are the `codicon-symbol-*` classes of Monaco's stylesheet, colored by the active Monaco theme.
  Group headings have no icon.
- If the developer swaps an icon at the `(human)` check, update `outline-icons.md` and the `SymbolKind`
  mapping of T04 together. The icon class is derived from that mapping, so the outline follows it.
- The side bar scrolls as a whole today (`CodeEditorSideBar`); the Explorer tab needs a fixed-height layout
  for the two regions. The edge between them is not draggable here, T06 adds that.
- The label is written "Outline" in the casing the other side bar labels have; T08 changes them together.

Decisions taken during implementation, for the `(human)` check:

- Groups follow the order of layout of the Solidity style guide: structs, enums, state variables, events,
  errors, modifiers, constructor, functions.
- Clicking a row reveals the declaration; only the chevron expands or collapses a contract.
- The highlight stops at a collapsed contract that holds the cursor, and the outline scrolls to keep the
  highlighted row in view.
- The collapsed state of the entries resets when the active file changes.

## Leaf worklist

- [x] 1 `[agent]` Give the Explorer tab a two-region layout and scaffold the Outline section with its header
- [x] 2 `[agent]` Render the symbol tree: groups, kind icons, collapse state, collapse-all, empty state
- [x] 3 `[agent]` Wire selection to the editor and the cursor position to the highlight
- [x] 4 `[agent]` Unit tests for the grouping and the position lookup
