# 06 — Outline resize and persistence

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 06 of #3937 |
| Blocked by | T02, T05 |

## What to build

The user drags the edge between the file list and the Outline section to change the section's height. The
height and the section's collapsed state are persisted in the browser, like the side bar width, and apply
to every contract and later visit. Covers requirements 16–17.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified Solidity contract

- [x] The file list and the Outline section are a vertical split built with Chakra's `Splitter`, as in T02
- [x] Dragging the edge changes the section height; neither region can be dragged to nothing
- [x] The height and the collapsed state are saved and restored through the same persistence as the side
      bar width
- [x] A collapsed section shows only its header and gives its space to the file list; expanding restores
      the saved height
- [x] Without a saved value the section is expanded at about 40% of the side bar height
- [x] Unit tests cover the persistence of the height and the collapsed state
- [x] `(human)` The drag is smooth, and the height and collapsed state survive a reload and apply to
      another contract

## Details

Decisions taken during implementation, for the `(human)` check:

- The height is saved as a share of the Explorer tab's height, not in pixels. In-page the two are the same,
  since the editor has one height; in the full-page mode of T07 both regions grow together.
- Each region keeps at least three 22px rows: the Outline header with two entries, or three rows of the file
  list.
- A collapsed section is not resizable: the handle is disabled until the section is expanded again.
- The handle is there on mobile too, in the drawer: requirement 16 is not limited to desktop, as requirement
  3 is. It looks like the handle of T02, Chakra's default, until T08 restyles both.

## Leaf worklist

- [x] 1 `[agent]` Turn the two Explorer regions into a vertical split with a drag handle above the Outline header
- [x] 2 `[agent]` Persist the section height and collapsed state
- [x] 3 `[agent]` Unit tests for the persistence
