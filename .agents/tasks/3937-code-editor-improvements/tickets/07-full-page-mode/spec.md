# 07 — Full-page mode

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 07 of #3937 |
| Blocked by | T02 |

## What to build

On desktop a toggle at the right end of the side bar header row, on both the Explorer and the Search tab,
switches the editor between its in-page size and a full-page view that fills the browser viewport. The
editor state survives the switch in both directions. In full-page mode the page behind does not scroll, the
toggle shows the "exit" icon, and Escape leaves the mode unless Monaco's find widget is open. The side bar
keeps its width and stays resizable. The toggle is absent on mobile. Covers requirements 21–25.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified multi-file contract

- [x] The toggle is the rightmost icon of the side bar header row, after the active tab's own action
      buttons, on both tabs; it is built like `CodeEditorActionButton` with the codicons `screen-full` and
      `screen-normal`, their glyphs set explicitly
- [x] The editor is not remounted on enter or leave: the container switches to fixed positioning over the
      viewport
- [x] In full-page mode the page behind does not scroll, and the scroll lock is released on leave and on
      unmount
- [x] Escape leaves the mode; with Monaco's find widget open it closes the widget and the mode stays
- [x] The side bar split of T02 works in full-page mode with the same persisted width
- [x] Below `lg` the toggle is not rendered
- [x] `(human)` The full-page view covers the whole viewport, above the page header and any sticky element,
      in both color modes. If an ancestor keeps it from covering, stop: the parent spec's dialog fallback
      applies and needs the developer's go-ahead
- [x] `(human)` Entering and leaving keeps open tabs, the active file, scroll position and cursor, the side
      bar tab, the search query and results

## Details

- The toolkit dialog is not used: it renders into a portal and would remount the editor. The fallback is in
  the parent spec's Implementation decisions.
- The Outline section is not a blocker: it lives inside the side bar and keeps its state because nothing
  remounts. Requirement 24's outline part is checked at the T08 human check.
- No CSP change. The browser Fullscreen API is out of scope.
- Outer padding and card styling in full-page mode belong to T08.

## Leaf worklist

- [x] 1 `[agent]` Add the full-page toggle to the side bar header row
- [x] 2 `[agent]` Switch the editor container to a fixed full-viewport view, with the page scroll lock
- [x] 3 `[agent]` Handle Escape, yielding to Monaco's find widget
