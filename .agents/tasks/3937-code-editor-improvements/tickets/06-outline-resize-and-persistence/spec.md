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

- [ ] The file list and the Outline section are a vertical split built with Chakra's `Splitter`, as in T02
- [ ] Dragging the edge changes the section height; neither region can be dragged to nothing
- [ ] The height and the collapsed state are saved and restored through the same persistence as the side
      bar width
- [ ] A collapsed section shows only its header and gives its space to the file list; expanding restores
      the saved height
- [ ] Without a saved value the section is expanded at about 40% of the side bar height
- [ ] Unit tests cover the persistence of the height and the collapsed state
- [ ] `(human)` The drag is smooth, and the height and collapsed state survive a reload and apply to
      another contract

## Leaf worklist

- [ ] 1 `[agent]` Turn the two Explorer regions into a vertical split with a drag handle above the Outline header
- [ ] 2 `[agent]` Persist the section height and collapsed state
- [ ] 3 `[agent]` Unit tests for the persistence
