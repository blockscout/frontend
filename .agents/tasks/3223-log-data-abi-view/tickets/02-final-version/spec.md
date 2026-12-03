# 02 — Structured event and the final "Data" row

| | |
| --- | --- |
| Parent spec | the task's `spec.md` → linked as `../../spec.md`, ticket 02 of #3223 |
| Blocked by | T01 |

## What to build

A log item resolves its event once: from the ABI in the response when it is usable, otherwise from the
call signature. The "Data" row takes its final form on top of that. A log with a known event that has
non-indexed inputs offers "ABI" and "Hex", also when the response carries only the call signature. Every
view of "Data" is held to one height and scrolls beyond it, and a log with empty data shows no "Data" row.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open
`/tx/0x1f2ff3e83a940adaee84ee765ba1dd9058fe57cebda8b8d804e8e4988d3cf062?tab=logs`

- [ ] One util in the log slice resolves a log's event from `decoded.abi`, and from `decoded.method_call`
      when the ABI is absent or does not narrow to an event ABI. It returns a result type and never
      throws.
- [ ] An event whose selector differs from topic 0, or whose topics or data do not decode with it, is
      reported as no known event for the whole log.
- [ ] The util has a Vitest spec that covers: an event from the ABI, an event from the call signature, a
      null call signature, an unparsable call signature, a selector mismatch, data that does not decode,
      topics that do not decode, an anonymous event, and the tuple array and nested tuple cases the
      prototype's spec holds.
- [ ] The "ABI" view of "Data" reads the resolved event. The prototype's decode util and its spec are
      gone or folded into the new one: no second decoding path is left.
- [ ] A log whose response has a parsable `method_call` and no usable `abi` offers "ABI".
- [ ] "ABI" is the default when offered. Without it the default is the data type the log list passes,
      otherwise "Hex".
- [ ] "UTF-8" is offered only when the log list passes a default data type.
- [ ] A log with a single display type shows no select.
- [ ] The "ABI" view has no copy button. "Hex" and "UTF-8" copy the shown text.
- [ ] The "ABI", "Hex" and "UTF-8" views share one height limit and scroll beyond it.
- [ ] A log whose data is empty (`0x`) shows neither the "Data" header nor its content.
- [ ] `(human)` On the reference transaction the "ABI" view of the `OrderFulfilled` and `OrdersMatched`
      logs reads correctly and scrolls, and switching between "ABI" and "Hex" works on the transaction
      "Logs" tab and the address "Logs" tab.
- [ ] `(human)` The "Data" row matches the mockup at every breakpoint, apart from the deviations the task
      spec's UI inventory lists.

## Details

- **Event util.** It is the "One structured event per log" decision of the task spec. Its result carries
  what the three rows need: the event, the decoded non-indexed inputs for "Data", and the decoded indexed
  inputs for "Topics" (T03). "Name" (T04) reads the event alone.
- **Parsing the call signature**: viem's human-readable ABI parser, given the signature as an event
  declaration.
- **Height.** The limit is the one the text views of the prototype's "Data" row already have; the
  exemption of the "ABI" view is dropped.
- **Empty data.** The "Data" row header is rendered by `LogItem`, so the condition covers both the header
  and `LogItemData`.
- **The "ABI" tree** stays as the prototype built it, from the `Item` parts of `ContractMethodOutput`.
- **Visual tests.** No baseline is regenerated here: T04 does it once for the whole log item. Add to the
  log mocks what the later `LogItem.pw.tsx` cases need (a log with empty data).

## Leaf worklist

- [x] 1 `[agent]` Event util for a log's structured event, with its Vitest spec; the prototype's decode
      util folded into it
- [x] 2 `[agent]` "Data" row on the event util: option set, shared height limit, hidden on empty data
- [x] 3 `[agent]` Style the "Data" row to mockup —
      [Figma](https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-15350&m=dev)
