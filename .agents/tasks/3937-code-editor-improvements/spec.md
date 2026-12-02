# Code editor: resizable side bar, outline, scrollable tabs, full-page mode and a style refresh

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3937 |
| Feature branch | `issue-3937` |
| PM | Ulyana |
| Designer | Tatyana |
| Demo | none |

## Context & goal

The code editor on the Contract tab is where a user reads verified sources. Reading a large contract in it
is cramped:

- The side bar has a fixed width, so long file names and paths are cut and cannot be widened.
- There is no way to see what a file declares or to jump to a declaration. This hurts most in flattened
  single-file contracts, which today have no side bar at all.
- Open tabs wrap onto a second row when they do not fit, which pushes the editor out of its fixed-height
  layout.
- The editor is locked to a small fixed height inside the page.

The task adds a resizable side bar, an outline of the open file, a single scrollable tab row and a
full-page mode. It also refreshes the editor's look to follow the current VS Code styling: panes as
separate rounded cards, rounded active tab, regular-case side bar labels.

## Functional requirements

Terms used below:

- **Code pane** — the tab row, the breadcrumbs and the editor.
- **Side bar** — the pane with the Explorer and Search tabs.
- **Desktop** — the `lg` breakpoint and wider. **Mobile** — narrower than `lg`, where the side bar is a
  drawer.

### Unified layout

1. A contract with a single source file gets the same layout as a multi-file one: a tab row with one tab,
   breadcrumbs and the side bar. The Explorer lists the one file. This holds for every language. The
   compiler settings and ABI views are not source files and keep the bare editor, with no tab row,
   breadcrumbs or side bar.
2. The editor has one height for every contract, equal to the height of the loading skeleton.

### Resizable side bar

3. On desktop the user drags the edge between the code pane and the side bar to change the side bar width.
   The width stays between 200px and half of the editor width.
4. The width is persisted in the browser and applies to every contract and later visit.
5. The editor content re-lays out to the new width during and after the drag; no horizontal clipping or
   blank area appears.
6. On mobile the side bar is not resizable; the drawer keeps its current fixed width.

### Outline

7. For a Solidity file the Explorer tab shows an Outline section under the file tree or list. For any
   other language the section is absent. The Search tab has no Outline section.
8. The outline lists the declarations of the file in the active tab and updates when the active tab
   changes.
9. Top-level entries are contracts, interfaces and libraries, plus declarations made at file level. Inside
   a contract, interface or library the members are grouped by kind, each group with a heading. Kinds
   cover at least: constructor, function, modifier, event, error, struct, enum, state variable. User-defined
   value types (`type … is …;`) are not listed, at file level or inside a contract. The groups follow the
   order of layout of the Solidity style guide. Top-level entries, and the entries within a group, follow
   source order.
10. Every entry has an icon for its kind.
11. Selecting an entry reveals the declaration in the editor and places the cursor on it.
12. The entry that contains the editor cursor is highlighted, and the highlight follows the cursor.
13. The section header has a collapse-all button that collapses every top-level entry.
14. A Solidity file with no declarations shows "No symbols found".
15. The section is collapsible by its header. It is expanded by default and takes about 40% of the side bar
    height.
16. The user drags the edge between the file list and the Outline section to change the section's height.
17. The section's height and its collapsed state are persisted in the browser, like the side bar width.
18. Monaco's own "Go to Symbol" command lists the same symbols for a Solidity file.

### Scrollable tabs

19. The tab row is always a single row. When tabs do not fit, the row scrolls horizontally. The breadcrumbs
    also stay on one line and scroll horizontally, with the file name in view.
20. Selecting or opening a file scrolls its tab into view.

### Full-page mode

21. On desktop a toggle at the right end of the side bar header row, visible on both the Explorer and the
    Search tab, switches the editor between its in-page size and a full-page view that fills the browser
    viewport.
22. Entering and leaving full-page mode keeps the editor state: open tabs, the active file, the scroll
    position and cursor, the side bar tab, the search query and results, the outline state.
23. In full-page mode the page behind does not scroll. The toggle shows the "exit" icon, and Escape leaves
    the mode unless Monaco acts on it — closing the find widget or the Go to Symbol list, or clearing a
    text selection — in which case Monaco's action runs and the mode stays.
24. In full-page mode the side bar keeps its width and stays resizable; the Outline section behaves the
    same.
25. The toggle is absent on mobile.

### Style refresh

26. On desktop the code pane and the side bar are two separate cards: each has four rounded corners and no
    border, with a 4px gap between them through which the page background shows. The gap is the drag
    handle of requirement 3.
27. The active tab has rounded top corners and reads as one surface with the editor below it. Inactive
    tabs have no background of their own and no separators between them. No accent line marks the active
    tab.
28. The side bar labels "Explorer", "Search" and "Outline" are written in regular casing, not capitals.
29. In full-page mode the cards keep their radii and gap, with an outer padding equal to the gap.
30. On mobile the code pane is a single full-width card, and the drawer overlays it as today.
31. The loading skeleton and the error screen follow the new corner radius.
32. Colors of the editor, tabs and side bar backgrounds stay as they are in both color modes.

### Human check

33. The developer verifies the result locally in both color modes, on desktop and mobile widths, with a
    multi-file Solidity contract, a flattened single-file Solidity contract and a non-Solidity contract.
    The label size and weight of requirement 28 may be tuned at that point.

## Data & API

- No API change, no new resource, no env var, no analytics events.
- Persisted in browser storage: the side bar width, the Outline section height and its collapsed state.

## UI inventory

No mockups. The reference is the current VS Code look; the existing editor theme colors stay.

- **Contract tab → code editor** (`CodeEditor`): the two-card layout, the drag handle in the gap, the
  full-page view.
- **Tab row** (`CodeEditorTabs`, `CodeEditorTab`): the single scrollable row and the new tab shape.
- **Side bar header row** (`CodeEditorSideBar`): regular-case tab labels; the full-page toggle as the
  rightmost icon, after the active tab's own action buttons. It is built like the existing action buttons
  (`CodeEditorActionButton`) with the codicons `screen-full` and `screen-normal`.
- **Side bar → Explorer tab** (`CodeEditorFileExplorer`): the Outline section under the tree or list, with
  a header row (chevron, label, collapse-all button) and a drag handle above it. Outline rows match the
  file tree rows (`CodeEditorFileTree`) in height, font, hover and selection. The kind icons are the
  `codicon-symbol-*` icons of Monaco's own icon font, which the editor already loads; their colors come
  from the active Monaco theme. Nothing is drawn for this task.
- **Loading and error states** (`CodeEditorLoading`, the error screen of `CodeEditor`): the new radius.

Panes have no border. Pane radius is the `base` radius token.

## Implementation decisions

- **The single-file branch of the editor is removed.** One layout serves every contract. This replaces
  requirement 12 of the task 3904 spec ("a single source file has no side bar and no switcher").
- **Both splits use Chakra's `Splitter`**, imported from `@chakra-ui/react` as it is: the toolkit gets no
  wrapper, since nothing in the component is changed. `react-resizable-panels`, named in the issue, is
  not added: the Chakra component covers the horizontal and the vertical split with no new dependency.
- **The layout stops computing the editor width in JavaScript from a side bar constant.** The splitter
  owns the pane sizes and the editor follows its container.
- **The splitter works in percentages, the bounds are in pixels.** The 200px minimum is converted against
  the measured container width.
- **Persistence is written by the editor**, since the splitter has none built in: controlled sizes, saved
  on resize end.
- **Outline symbols come from a lightweight scanner of the model text** written for this task, not from a
  Solidity parser package. The Outline section consumes the scanner's result directly: standalone Monaco
  has no public way to read symbols back.
- **The same scanner is also registered with Monaco as a document symbol provider for Solidity.** That is
  all requirement 18 needs: the "Go to Symbol" command is in the Monaco build and is enabled by the
  presence of a provider.
- **The scanner is a pure function** from source text to a symbol tree with ranges, covered by unit tests:
  several contracts in one file, an interface and a library, file-level declarations, every member kind,
  comments and strings that contain declaration-like text, an empty file.
- **The Outline section is a custom component.** Standalone Monaco has no outline view.
- **Full-page mode keeps the editor in place** and switches its container to fixed positioning over the
  viewport, so nothing remounts and requirement 22 holds by construction. The scroll lock and the Escape
  handling are written by the editor. The toolkit dialog is not used: it renders into a portal, which
  would remount the editor and lose its state.
- **Fallback for full-page mode.** If an ancestor's stacking context or transform keeps the fixed
  container from covering the viewport, the full-size dialog is used instead, with the editor state
  lifted above it and the view state restored on remount.
- **Full-page icons need their glyph set explicitly**, as the existing workbench icons do: Monaco's font
  holds the glyphs but its stylesheet has no class for them. No CSP change is needed.
- **The style refresh changes geometry only.** The Monaco theme definitions keep their colors.
- **Visual tests of the side bar are regenerated**, and cover the Outline section and the new tab row.

## Out of scope

- Outline for languages other than Solidity.
- A Solidity parser dependency, and any semantic feature built on one (go to definition, references).
- Hiding the side bar completely.
- Resizing and full-page mode on mobile.
- The browser Fullscreen API.
- Scrolling the tab row with a vertical mouse wheel.
- A palette change for the editor themes.
- Bottom corner rounding of the active tab.
- An accent line on the active tab.
- Analytics events and env vars.
- Persisting the Explorer view choice (tree or list), which stays as task 3904 left it.
