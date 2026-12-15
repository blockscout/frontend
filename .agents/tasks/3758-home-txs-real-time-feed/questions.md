# Open questions — Home page: transactions real-time feed toggle

### Q01 — Will the global transaction socket channel carry transaction objects, and how does the frontend detect that support on an instance?

- Owner: Backend (Victor)
- Status: `answered`
- Resolved when: (1) decision whether `transactions:new_transaction` will push full transaction objects
  (same shape as the per-address channel) and in which core API release; (2) whether it is configurable
  per instance; (3) if configurable, the signal the frontend reads to know support is present (config
  endpoint flag, channel join reply, or other).
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1791539492113039
- Answer (Victor, 2026-12-08, https://blockscout.slack.com/archives/C03MMUTQDNU/p1796729863391819;
  backend PR blockscout/blockscout#15175, merged, expected in v12.2.0):
  1. No — `transactions:new_transaction` stays count-only. Transaction objects come on new topics of
     `/socket/v2`: `transactions:new_transaction_feed` (event `transaction`) and
     `transactions:new_pending_transaction_feed` (event `pending_transaction`). Payload is
     `{ transactions: [...] }`, items in the per-address channel shape. Every transaction is pushed; a
     block is split into messages of at most `TRANSACTION_BROADCAST_BATCH_SIZE` (default 100), oldest
     first.
  2. Yes, per instance: backend env `TRANSACTION_BROADCAST_TYPE` = `count` (default) | `transaction`.
     The feed is off by default.
  3. `GET /api/v2/config/backend` returns `transaction_broadcast_type` (`"count"` | `"transaction"`).
     Joining a feed topic when the feed is off is rejected with `{ reason: "disabled" }`.
  Staging to try it on: https://eth-sepolia.k8s-dev.blockscout.com (`transaction_broadcast_type` is
  `transaction` there).
