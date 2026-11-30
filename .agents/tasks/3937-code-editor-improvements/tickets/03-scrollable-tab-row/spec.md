# 03 — Scrollable tab row

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 03 of #3937 |
| Blocked by | none |

## What to build

The tab row is always a single row. When the open tabs do not fit, the row scrolls horizontally instead of
wrapping, so the editor keeps its fixed-height layout. Selecting or opening a file, from the tab row, the
Explorer, the Search results or an import link, scrolls its tab into view. Covers requirements 19–20.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified multi-file contract and open
more files than fit in the row

- [ ] `CodeEditorTabs` never wraps; overflow scrolls horizontally
- [ ] The active tab is scrolled into view whenever the active file changes or a tab is added
- [ ] The editor container height does not change with the number of open tabs
- [ ] `(human)` The row scrolls with a trackpad and by touch, shows no scrollbar that shifts the layout, and
      the active tab is fully visible after selecting a file from the Explorer

## Details

- Scrolling the row with a vertical mouse wheel is out of scope.
- The tab shape stays as it is here; T08 restyles it.

## Leaf worklist

- [ ] 1 `[agent]` Make the tab row a single horizontally scrollable row
- [ ] 2 `[agent]` Scroll the active tab into view on selection and on open
