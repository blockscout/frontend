# 08 — Style refresh and visual tests

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 08 of #3937 |
| Blocked by | T02, T03, T05, T07 |

## What to build

The editor takes the current VS Code look. On desktop the code pane and the side bar are two separate
cards with rounded corners and no border, and a 4px gap between them that is the side bar drag handle.
The active tab has rounded top corners and reads as one surface with the editor; inactive tabs have no
background and no separators. The side bar labels are in regular casing. Full-page mode keeps the cards
with an outer padding equal to the gap. On mobile the code pane is a single full-width card under the
drawer. The loading skeleton and the error screen follow the new radius. Colors do not change. Covers
requirements 26–32, and carries the human check of requirement 33.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a multi-file Solidity contract, a flattened
single-file Solidity contract and a non-Solidity contract, in both color modes, on desktop and mobile widths

- [x] The panes have no border and the pane radius is the `base` radius token
- [x] The gap between the cards is 4px, shows the page background and is the drag handle of the side bar
      split
- [x] The active tab has rounded top corners and no accent line; inactive tabs have no background of their
      own and no separators
- [x] "Explorer", "Search" and "Outline" are in regular casing
- [x] In full-page mode the cards keep their radii and gap, with an outer padding equal to the gap
- [x] Below `lg` the code pane is one full-width card and the drawer overlays it as before
- [x] `CodeEditorLoading` and the error screen of `CodeEditor` have the new radius
- [x] The Monaco theme definitions are unchanged
- [x] `CodeEditorSideBar.pw.tsx` covers the Outline section, and a visual test covers the new tab row
- [x] `(human)` The two-card layout, the tab shape and the labels read as the current VS Code look in both
      color modes; tune the label size and weight here if needed
- [x] `(human)` Requirement 33: the whole task checked with the three contract kinds, both color modes,
      desktop and mobile widths, including the Outline section in full-page mode
- [x] `(human)` Regenerated baselines reviewed

## Details

- No mockups: the reference is the current VS Code styling, so there is no Figma node and no readout.
- Geometry only: the Monaco theme definitions keep their colors.
- Out of scope: bottom corner rounding of the active tab, an accent line, a palette change.
- Visual tests: extend `CodeEditorSideBar.pw.tsx` for the Outline section and pack per
  `.agents/rules/tests-visual.md`. A tab row case is justified because `CodeEditorTabs` owns layout no
  existing screenshot covers.

## Leaf worklist

- [x] 1 `[agent]` Style the two cards, the gap handle and the mobile single card
- [x] 2 `[agent]` Restyle the tab row and the active tab
- [x] 3 `[agent]` Regular-case side bar labels; new radius on the skeleton and the error screen
- [x] 4 `[agent]` Full-page mode padding and cards
- [x] 5 `[agent]` Scaffold the visual tests: the Outline section in the side bar suite, and the tab row
- [x] 6 `[human]` Generate the baselines in Docker and review them
