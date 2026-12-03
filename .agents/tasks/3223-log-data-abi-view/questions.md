# Open questions — Change tuple view in log list view

### Q01 — What does the final version change or add, compared with the prototype?

- Owner: PM (Nikita S.)
- Status: `resolved`
- Resolved when: the reply states (1) whether the "ABI" view of the "Data" section stays, and with which
  changes; (2) what happens to the "Decode input data" section; (3) whether indexed inputs belong in the
  view; (4) whether mockups will be provided
- Slack: not sent — asked with the prototype demo link
- Answer: (1) "Data" keeps two views, decoded and hex, no per-argument decode. (2) "Decode input data":
  method id and call signature stay, redesigned and renamed; the decoded params table is removed.
  (3) Indexed params move into "Topics": each topic shows the field name between index and value, and its
  format dropdown preselects the known type and offers that type and hex. (4) Mockups provided; max height
  with scroll for "Data", an empty "Data", the accordion and the "view source" link follow the mockups.
  — 2026-11-30 weekly, mockups 2026-12-03

### Q02 — How is the method id of a log's event presented?

- Owner: PM (Nikita S.)
- Status: `pending`
- Resolved when: the reply states whether the method id gets an element of its own in the log item, or its
  only presentation is the first four bytes of topic 0 in bold, as the mockup draws them
- Slack: —
- Answer:
