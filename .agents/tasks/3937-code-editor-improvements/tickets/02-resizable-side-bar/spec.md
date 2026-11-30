# 02 — Resizable side bar

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 02 of #3937 |
| Blocked by | T01 |

## What to build

On desktop the user drags the edge between the code pane and the side bar to change the side bar width.
The width stays between 200px and half of the editor width, is persisted in the browser, and applies to
every contract and later visit. The editor content re-lays out during and after the drag. On mobile nothing
changes: the side bar is the fixed-width drawer. Covers requirements 3–6.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified multi-file contract

- [ ] The toolkit has a `Splitter` wrapper next to the other Chakra wrappers, exported from the package
- [ ] `CodeEditor` no longer computes the editor width from a side bar constant; the editor follows its
      container
- [ ] The side bar width cannot go below 200px or above half of the editor width, at any container width
- [ ] The width is saved on resize end and restored on the next mount; a browser with storage disabled
      still resizes within the session
- [ ] Below `lg` there is no drag handle and the drawer keeps its current width
- [ ] Unit tests cover the pixel-to-percentage conversion of the bounds and the persistence read/write
- [ ] `(human)` Dragging feels smooth: the editor re-lays out during the drag, with no horizontal clipping
      and no blank area, in both color modes
- [ ] `(human)` The width survives a reload and applies to another contract

## Details

- Decisions are in the parent spec's Implementation decisions: Chakra's `Splitter`, percentages inside and
  pixel bounds outside, controlled sizes saved on resize end.
- `column-storage` in `src/shared/lists/columns/` is the precedent for a storage read/write that survives a
  browser with storage disabled.
- The drag handle is unstyled here beyond being usable; T08 turns it into the 4px gap between the cards.
- Read `src/toolkit/CONTEXT.md` before adding the wrapper.

## Leaf worklist

- [ ] 1 `[agent]` Add the `Splitter` wrapper to the toolkit
- [ ] 2 `[agent]` Put the code pane and the side bar into a horizontal split on desktop, with the bounds
- [ ] 3 `[agent]` Persist the side bar width
- [ ] 4 `[agent]` Unit tests for the bounds conversion and the persistence
