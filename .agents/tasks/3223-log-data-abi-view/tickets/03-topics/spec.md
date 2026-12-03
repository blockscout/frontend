# 03 — Topics with field names and typed format selects

| | |
| --- | --- |
| Parent spec | the task's `spec.md` → linked as `../../spec.md`, ticket 03 of #3223 |
| Blocked by | T02 |

## What to build

In a log with a known event, every topic that holds an indexed parameter shows the parameter's name next
to its index, and its format select starts on the parameter's own type: an address is shown as an address,
a number as a number, a bool as a bool, with "Hex" as the only alternative. A topic whose type has no
reading of its own, and every topic of a log without a known event, keeps today's four-option select with
"Hex" as the default.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open
`/tx/0x1f2ff3e83a940adaee84ee765ba1dd9058fe57cebda8b8d804e8e4988d3cf062?tab=logs`

- [ ] In a log with a known event, a topic that holds an indexed parameter shows `<index>: <name>`.
- [ ] Topics map to the event's indexed inputs in their order, starting at topic 1, or at topic 0 for an
      anonymous event.
- [ ] The select of such a topic offers, by the parameter's type: "Address" and "Hex" for `address`;
      "Number" and "Hex" for `uintN` and `intN`; "Bool" and "Hex" for `bool`; "Hex", "Address", "Text" and
      "Number" for any other type. The default is the first option of each set.
- [ ] A "Bool" value reads `true` or `false`.
- [ ] An "Address" value links to that address page.
- [ ] Every topic value has a copy button.
- [ ] Topic 0 of a non-anonymous event shows its hex value with a copy button, no name and no select.
- [ ] A log without a known event shows its topics as today: the index only, and for every topic but the
      first the four-option select with "Hex" as the default.
- [ ] The rule that maps a parameter type to its options and default is a util with a Vitest spec that
      covers `address`, a `uintN`, an `intN`, `bool`, `bytes32`, an indexed `string`, an indexed array and
      an indexed tuple.
- [ ] The topic to parameter mapping has a Vitest spec that covers a regular event, an anonymous event
      and a log without a known event.
- [ ] `(human)` On the reference transaction the `OrderFulfilled` log shows `offerer` and `zone` as
      addresses under their names, and switching a topic to "Hex" and back works.
- [ ] `(human)` The "Topics" row matches the mockup at every breakpoint.

## Details

- **Source.** The event and its indexed inputs come from the event util of T02. No decoding is added to
  `LogTopic`.
- **Why "any other type" keeps four options.** A `bytesN` value is hex already, and an indexed `string`,
  `bytes`, array or tuple is stored as a hash. Neither has a reading of its own, and the generic options
  are the only way to read a `bytes32` that carries an address, a number or a short string.
- **The first four bytes of topic 0** are drawn in bold in the mockup. That is not built here: it is part
  of the method id presentation, which is open (`../../questions.md`, Q02).
- **Visual tests.** No baseline is regenerated here: T04 does it once for the whole log item. Extend the
  cases of `LogTopic.pw.tsx` so they cover a named topic of each option set.

## Leaf worklist

- [ ] 1 `[agent]` Utils for the topic to parameter mapping and the format options of a parameter type,
      with their Vitest specs
- [ ] 2 `[agent]` `LogTopic` and `LogItem` on those utils: the name, the option set and its default, the
      "Bool" reading
- [ ] 3 `[agent]` Style the "Topics" row to mockup —
      [Figma](https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-15350&m=dev)
