# Open questions — Show new statuses and expiration for OP interop messages on the cross-chain message page

### Q01 — Can the API return the timestamp of a replaced relay?

- Owner: Backend (Evgenii)
- Status: `resolved`
- Resolved when: the reply says whether the timestamp will be added, and if so, the field name and the
  indexer version that ships it
- Slack: https://blockscout.slack.com/archives/C0A7SALNLPL/p1797278141710629, answered in
  https://blockscout.slack.com/archives/C0A7SALNLPL/p1797279362623229
- Answer: it will be added later, with no field name or version yet; ship without the Timestamp row on a
  replaced Completed step, and add the row as a follow-up once the field exists (2026-12-14)

### Q02 — Is the destination transaction hash set on an Invalidated message whose relay is still active?

- Owner: Backend (Evgenii)
- Status: `resolved`
- Resolved when: the reply says whether `destination_transaction_hash` can be non-empty with the status
  Invalidated, and which of the guide and the indexer code is right
- Slack: https://blockscout.slack.com/archives/C0A7SALNLPL/p1797278141710629, answered in
  https://blockscout.slack.com/archives/C0A7SALNLPL/p1797279362623229
- Answer: the indexer code is right: an Invalidated message can carry an active relay and its
  transaction hash; rare in practice, and the behaviour may change (2026-12-14)

### Q03 — Are the ETH refund and the real sender and recipient of an ETH transfer meant for the current version?

- Owner: Backend (Evgenii)
- Status: `resolved`
- Resolved when: the reply says, for the refund and for the real sender and recipient separately, whether
  it is expected on the page in V0 or described for a later version
- Slack: https://blockscout.slack.com/archives/C0A7SALNLPL/p1797278141710629, answered in
  https://blockscout.slack.com/archives/C0A7SALNLPL/p1797279362623229
- Answer: neither is needed in V0; both are groundwork for a later version (2026-12-14)
