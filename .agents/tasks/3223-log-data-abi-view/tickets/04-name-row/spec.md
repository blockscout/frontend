# 04 — "Name" row with the coloured event signature

| | |
| --- | --- |
| Parent spec | the task's `spec.md` → linked as `../../spec.md`, ticket 04 of #3223 |
| Blocked by | T02, T03 |

## What to build

A log with decoded data shows a "Name" row where "Decode input data" was: the event signature on one
line, with the event name, the types, the `indexed` keyword and the parameter names told apart by colour.
The decoded parameters table leaves the log item. When the event cannot be structured, the row shows the
call signature as plain text, and a log with nothing to show has no "Name" row.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open
`/tx/0x1f2ff3e83a940adaee84ee765ba1dd9058fe57cebda8b8d804e8e4988d3cf062?tab=logs`

- [ ] A log item has no "Decode input data" row and no decoded parameters table.
- [ ] A log with a known event shows a "Name" row with the event signature, in which the event name, the
      types, the `indexed` keyword and the parameter names each have their own colour.
- [ ] The colours come from theme tokens and differ between the light and the dark theme as the two
      mockups show.
- [ ] A tuple parameter is written in the signature as the mockup writes it: its component types in
      parentheses, with the array suffix when it is an array.
- [ ] A log with decoded data, no known event and a non-null `method_call` shows that signature in "Name"
      as plain text.
- [ ] A log with no decoded data, or with no known event and a null `method_call`, shows no "Name" row.
- [ ] The "verify the contract" alert is shown as today.
- [ ] `LogDecodedInputData`, its header and its table are not changed, and their other consumers render
      as before.
- [ ] The part that turns an event into the signature's coloured segments has a Vitest spec that covers
      an indexed parameter, a tuple, an array of tuples and an unnamed parameter.
- [ ] `LogItem.pw.tsx` covers, with the fewest cases that keep them apart: a log with a known event (named
      topics, "ABI" data, the coloured "Name", in light and dark), a log without decoded data, a log with
      the plain-text "Name", a log with empty data, and the "UTF-8" default.
- [ ] `(human)` On the reference transaction the "Name" row of the `OrderFulfilled` log reads as the
      mockup does, in the light and the dark theme, and wraps on a narrow screen.
- [ ] `(human)` The "Name" row matches the mockup at every breakpoint.
- [ ] `(human)` The baselines of `LogItem.pw.tsx` and `LogTopic.pw.tsx` are regenerated and show the final
      log item.

## Details

- **Source.** The event comes from the event util of T02. "Name" needs the event only, not its match
  against the topics and data: follow the task spec's requirements 2–4, where a log without a *known*
  event falls to the plain-text signature.
- **Method id.** No element for it is built here, and the "Method id" badge of the old header is not
  carried over. Its presentation is open (`../../questions.md`, Q02); the answer comes as a ticket of its
  own.
- **Why this ticket is last.** T02 and T03 leave the baselines of the log item stale on purpose. This
  ticket regenerates them once, when the item has its final look, which is why it waits for T03.
- **Row order** in the log item: the task spec's UI inventory.

## Leaf worklist

- [ ] 1 `[agent]` Event signature component with its coloured segments, and the Vitest spec of the
      segment builder
- [ ] 2 `[agent]` "Name" row in `LogItem` in place of "Decode input data", with the plain-text and
      no-row cases
- [ ] 3 `[agent]` Style the "Name" row to mockup —
      [Figma, light](https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-15350&m=dev)
      · [Figma, dark](https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-16573&m=dev)
- [ ] 4 `[agent]` `LogItem.pw.tsx` cases and their mocks for the final log item
- [ ] 5 `[human]` Regenerate the baselines of `LogItem.pw.tsx` and `LogTopic.pw.tsx`
