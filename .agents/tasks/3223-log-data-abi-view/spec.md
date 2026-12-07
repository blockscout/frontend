# Change tuple view in log list view

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3223 |
| Feature branch | `issue-3223` |
| PM | Nikita S. |
| Designer | Tatyana |
| Backend | Victor |
| Minimum API version | Core API v12.0.0+ |
| Demo | eth |

## Context & goal

A log whose event carries tuples or arrays of tuples is hard to read today. The "Decode input data" table
prints such a value as a flat positional list with no field names, so the user has to match each position
against the event signature by hand. A reference log list:
https://eth.blockscout.com/tx/0x1f2ff3e83a940adaee84ee765ba1dd9058fe57cebda8b8d804e8e4988d3cf062?tab=logs

The goal is a log item that reads without that matching: the event signature on one line, every indexed
value in "Topics" under its field name and in its own type, and the non-indexed values in "Data" as a
structured tree, nested the way the event declares them.

The task is phased. The prototype had no mockups and was assembled from existing components; the final
version follows the mockups listed in the UI inventory.

1. **Prototype** — the "ABI" view of the "Data" section, shown to colleagues to collect feedback.
2. **Final version** — scoped from that feedback (`questions.md`, Q01) and the mockups.

## Functional requirements

A log's **event** below is its structured event: name, inputs with their types, names and `indexed` flags.
A log has a **known event** when one can be obtained for it (see "Data & API") and it matches the log's
topics and data.

**Name**

1. A log with decoded data shows a "Name" row in place of the "Decode input data" row. The decoded
   parameters table is no longer shown in a log item.
2. For a log with a known event, "Name" shows the event signature with its parts told apart by colour:
   the event name, the types, the `indexed` keyword and the parameter names. It reads correctly in the
   light and the dark theme.
3. When the log has no known event but the response carries the call signature, "Name" shows that
   signature as plain text. That holds both when no event can be structured and when the event does not
   match the log's topics and data.
4. A log with no decoded data, or with neither an event nor a call signature, shows no "Name" row. The
   "verify the contract" alert is shown as today.
5. How the method id is presented is not decided yet (`questions.md`, Q02).

**Topics**

6. Topic 0 of a non-anonymous event shows its hex value with a copy button and no format select.
7. For a log with a known event, every topic that holds an indexed parameter shows the parameter's name
   next to its index.
8. Such a topic offers a format select chosen by the parameter's type:

   | Parameter type | Options | Default |
   | --- | --- | --- |
   | `address` | "Address", "Hex" | "Address" |
   | `uintN`, `intN` | "Number", "Hex" | "Number" |
   | `bool` | "Bool", "Hex" | "Bool" |
   | any other type | "Hex", "Address", "Text", "Number" | "Hex" |

9. An "Address" value links to that address page. Every topic value has a copy button.
10. In an anonymous event, topic 0 holds an indexed parameter and is treated as requirements 7–9 say.
11. A log without a known event shows its topics as today: the index only, and for every topic but the
    first the four-option select with "Hex" as the default.

**Data**

12. For a log with a known event that has non-indexed inputs, "Data" offers a display type select with
    "ABI" and "Hex", and "ABI" is the default.
13. The "ABI" view shows the event's non-indexed inputs only, each under its name and type, with tuples
    and arrays nested as the event declares them and tuple fields named. An address value links to that
    address page.
14. The "Hex" view shows the raw data.
15. "UTF-8" is offered only in a log list that offers it today (a Zilliqa Scilla transaction or contract),
    with the same default as today.
16. With a single display type, "Data" shows no select and no copy button, as today.
17. The copy button copies the shown text in the "Hex" and "UTF-8" views. The "ABI" view has no copy
    button.
18. The content of "Data" has one height limit in every view and scrolls beyond it.
19. A log with empty data shows no "Data" row.

**Surfaces**

20. All of the above holds on the transaction "Logs" tab, the address "Logs" tab and the multichain
    address "Logs" tab.

## Data & API

- Resources: the existing log list resources of the core API (transaction logs, address logs). No new
  resource, no new param.
- The log item's `decoded.abi` holds the ABI of the event. It shipped in Core API v12.0.0 and is deployed
  on production instances; `eth` returns it for both transaction logs and address logs.
- `decoded.abi` together with the log's `topics` and `data` is enough to decode the event on the client
  with viem: checked against the reference transaction and a page of Seaport address logs, including arrays
  of tuples, a nested tuple and an array of `bytes32`.
- The generated response type declares `decoded.abi` as an empty object, so the value has to be narrowed to
  an event ABI before use.
- `decoded.method_call` is the event's human-readable signature, with types, names and the `indexed`
  keyword. It is nullable. viem parses it into the same structured event, so it is the fallback source when
  `decoded.abi` is absent or unusable.
- A Zilliqa Scilla log carries no `decoded` data.
- No env var, no analytics event.

## UI inventory

- Affected component: `LogItem`. It renders on the transaction "Logs" tab, the address "Logs" tab and the
  multichain address "Logs" tab. No new route, no new navigation entry.
- Figma nodes:
  - light theme:
    https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-15350&m=dev
  - dark theme, event signature line:
    https://www.figma.com/design/ErLH8qySSkpprB87H0onWw/%F0%9F%96%A5%EF%B8%8F-Blockscout-desktop-pages?node-id=30976-16573&m=dev
- Rows of a log item, in order: "Address" or "Transaction" (unchanged), "Timestamp" (unchanged), "Name",
  "Topics", "Data".
- The mockup draws the "ABI" tree as plain text. The tree approved with the prototype is kept instead,
  inside the mockup's container: it links address values.
- The mockup draws a copy icon in the "ABI" view. It is not shown there (requirement 17).
- The mockup draws topic 0 with its first four bytes in bold. Whether that is the method id's whole
  presentation is Q02.
- The mockups draw no empty "Data" state: the row is hidden (requirement 19).

## Implementation decisions

- **One structured event per log.** A single util in the log slice resolves the log's event: from
  `decoded.abi` when it narrows to an event ABI, otherwise from `decoded.method_call` parsed with viem. It
  returns a result type and never throws to a component. "Name", "Topics" and "Data" all read this one
  event, so the three cannot disagree. It replaces the prototype's rule that the "ABI" view needs
  `decoded.abi`.
- **Decoding stays on the client**, with viem, from the event plus `topics` and `data`. The backend's
  `decoded.parameters` is not a source for any part of the log item.
- **Match check.** An event that does not match the log (the selector differs from topic 0, or the topics
  or data do not decode with it) counts as no known event for the whole item, not per section: "Topics"
  and "Data" show no event parts, and "Name" falls back to the call signature as plain text
  (requirement 3).
- **Topic to parameter mapping** follows the order of the event's indexed inputs, starting at topic 1, or
  at topic 0 for an anonymous event.
- **Topic format options** come from the parameter type by the table in requirement 8. An indexed
  `string`, `bytes`, array or tuple is stored as a hash, which is why it falls under "any other type" and
  gets no option of its own.
- **"Data" keeps the prototype's component**: the display type select, the option set built per log, and
  the tree built from the `Item` parts of `ContractMethodOutput`, imported from the contract slice as they
  are, with one change: an address value in the shared `ItemPrimitive` renders as an address entity with
  no icon. That also changes address values in the contract read and write method results.
- **Height.** The "ABI" view takes the same height limit the text views have; the prototype's exemption is
  dropped.
- **`LogDecodedInputData` is not changed.** `LogItem` stops using it; its other consumers keep it.

## Out of scope

- An accordion that collapses a log item, and a "view source" link.
- Per-argument format selection inside "Data".
- The other consumers of `LogDecodedInputData` (transaction details, the revert reason, the user operation
  call data, the Suave wrapped transaction): they show transaction input, not logs.
- Support for a backend below Core API v12.0.0. The `method_call` fallback exists for a log whose
  `decoded.abi` is unusable, not as a supported target.
