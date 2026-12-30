# Activity tab on the address page

| | |
| --- | --- |
| Issue | https://github.com/blockscout/frontend/issues/3961 |
| Feature branch | `issue-3961` |
| PM | Nikita S. |
| Designer | Tatyana |
| Backend | Nikita P. |
| Minimum API version | Core API: the release that ships the address activity endpoint (Q06) |
| Demo | staging |

## Context & goal

What an address did is spread over three lists: transactions, token transfers and internal transactions. A
transaction with many token transfers fills a page of the transfers list, and the actions of a smart
account, which someone else sends on chain, are not in its transactions at all. Goal: one list on the
address page with one row per thing that happened to the address, worded by the transaction interpretation
where there is one, so a viewer reads the address's history top to bottom without opening each transaction.

## Functional requirements

**The tab**

1. The address page of a single-chain explorer has an "Activity" tab, id `activity`. It comes after Details
   and, when the address has one, after Contract, and before Transactions. The default tab stays Details.
2. The tab is shown only when the transaction interpretation provider is `blockscout` and the API says the
   address has an activity feed (Q01). The frontend does not work out availability from the address type.
3. The tab's title has no counter.

**The list**

4. The list shows the feed's items in the API's order, one row per item, in every status the API returns.
   It has no filters, no sorting, no CSV export and no scam toggle of its own.
5. The columns are Action, Hash and the item's time, with the time-format toggle in the header. It is one
   table on every viewport.
6. The list is paginated with the standard page controls. A page that comes back empty while the feed has
   more keeps the controls, so the next page stays reachable.
7. An empty feed and a failed request show the standard empty and error states of the address lists.

**Rows of a transaction, a Safe transaction and a user operation**

8. The row starts with the generic interpretation icon.
9. When the item has an interpretation the template renderer accepts, the row shows the first one, rendered
   exactly as the transaction page renders it.
10. When the item has more than one interpretation, a `+N actions` link follows the first, N being the
    number of the others. It opens the actions block of the transaction page, or the user operation page
    for a user operation.
11. In every other case (no interpretation, an empty list, a timed-out one, a template the renderer rejects)
    the row shows the text "No interpretation available". The list does not request the interpretation
    again.
12. The Hash cell holds the transaction hash, linked to the transaction page. For a user operation it holds
    the user operation hash, linked to the user operation page.

**Rows of a bare transfer: received coin, an internal transaction, a token transfer**

13. The row starts with a direction icon: out when the address sent, in when it received. A transfer the
    address sent to itself counts as out.
14. The row reads: the signed amount (`+` in, `−` out), the asset, then `from` and the sender for an incoming
    transfer, or `to` and the receiver for an outgoing one. The zero address of a mint or a burn is shown as
    any other address.
15. The row of an internal transaction adds "via internal" and the call type.
16. An NFT transfer shows the amount, the NFT instance and the token the way the token transfers table does.
17. The Hash cell holds the hash of the transfer's transaction.

**Scam**

18. A row carries a scam badge on its leading icon when any token transfer the item holds is of a token
    with the scam reputation. This holds for every kind of row. The badge appears only where the token scam
    marker does: on an instance with the hide-scam-tokens setting.
19. Whether scam transfers are in the list at all follows the global hide-scam-tokens setting, through the
    header the app already sends to the core API.

## Data & API

**Endpoint** — `GET /api/v2/addresses/{hash}/activity`, to be declared as `core:address_activity`. It is
on the staging instance only, the `staging` preset; the backend change is
https://github.com/blockscout/blockscout/pull/15258.

- **Item** — discriminated by `type`. The nested objects have the fields of the existing lists.

  | `type` | Fields beside `type` | Nested object as in |
  | --- | --- | --- |
  | `transaction`, `safe_transaction` | `transaction`, `summary`, `summary_timed_out` | address transactions |
  | `coin_transfer` | `transaction` | address transactions |
  | `user_operation` | `user_operation`, `token_transfers`, `token_transfers_overflow`, `summary`, `summary_timed_out` | user operations list |
  | `token_transfer` | `token_transfer` | address token transfers |
  | `internal_transaction` | `internal_transaction` | address internal transactions |

- **Token transfers inside an item** — only those from or to the address, up to 10, with an overflow flag.
  They are in `transaction.token_transfers` for a transaction and a Safe transaction, and at the item's top
  level for a user operation. In a `coin_transfer` both fields of `transaction` are `null`.
- **Safe transaction** — `transaction.from` is an owner or a relayer, not the Safe.
- **Interpretation** — `summary` has the format of `core:tx_interpretation`. It can be an object with
  interpretations, an object with an empty list, or `null`; `summary_timed_out: true` comes with `null`.
  An empty list is common. Requirement 11 covers all but the first.
- **Pagination** — `next_page_params` goes whole into the next request's query, and its keys differ from
  page to page. A page holds up to 50 items. A short or an empty page is not the end: only
  `next_page_params: null` is. No filter or sorting params.
- **Errors** — 404 for an address without a feed, 422 for a bad param, 503 when the database query times
  out (it can pass on a retry), 403 for a restricted address.
- **Response time** — the response waits for the interpretations of the whole page: 0.3–2.7 s on staging,
  about 30 s at the worst by the backend's limits.

**Types** — the `AddressActivityItem` schema is not in the published `@blockscout/api-types`. The task
needs a beta of the package until the backend change is released.

**Config** — no new variable. The task reads `NEXT_PUBLIC_TRANSACTION_INTERPRETATION_PROVIDER` for the
tab and `NEXT_PUBLIC_VIEWS_TOKEN_SCAM_TOGGLE_ENABLED` for the badge.

**Not in the API today**

- The availability flag of requirement 2 (Q01). An instance on a backend without it shows no tab.
- The number of items in the feed (Q03).
- The interpretation's category (https://github.com/blockscout/tx-summary/issues/12, Q09).
- A scam flag of the item: requirement 18 derives it from the tokens.

**Staging addresses**

| Address | Feed |
| --- | --- |
| `0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045` | EOA: received coin, token transfers, internal transactions |
| `0x6Cd01c0F55ce9E0Bf78f5E90f72b4345b16d515d` | EOA: transactions, failed ones among them |
| `0xF4acDB2aD717896aDeFA3656d48C8f15Ccf88D76` | EIP-7702: user operations and transactions, with and without an interpretation |
| `0x142263EcBee57759504AD043257F406359123Aae` | ERC-4337 account: a feed of one page |
| `0x817FFB83E25BE24e6435EaF36775b56e02c88209` | Safe: Safe transactions with 10 transfers and the overflow flag |
| `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238` | Contract without a feed: 404 |

Staging has no sample of these, so they are mocked: `summary_timed_out: true`, an item with several
interpretations, a failed user operation, an empty page with a non-null `next_page_params`, a scam token.

## UI inventory

Route: `/address/[hash]`, tab `activity`. No new route or navigation entry.

| Screen | Mockup |
| --- | --- |
| Activity tab, desktop | https://www.figma.com/design/CEgxqWOzVulwfTUHhs0gUC/?node-id=6749-8878 |
| Activity tab, mobile | https://www.figma.com/design/CEgxqWOzVulwfTUHhs0gUC/?node-id=6784-23243 |

- **The interpretation template wins.** The mockups' interpreted rows illustrate the categories; where a
  row's wording or parts differ from what the renderer produces, the renderer's output stays.
- **Rows the mockups draw**: the interpreted row, and the incoming token transfer (`+100 <token> from …`),
  which is the bare-transfer row.
- **Rows without a mockup**, agreed with the designer:
  - the outgoing bare transfer mirrors the incoming one;
  - received coin and an internal transaction use the same row with the native coin;
  - the NFT transfer matches the NFT cell of the token transfers table;
  - the `+N actions` link after an interpretation takes the style of the mockup's `+N actions`;
  - the scam badge the mockup draws on the incoming arrow goes on any leading icon.
- **Deliberate deviations**
  - The tab has no counter: the API has no count.
  - Every interpreted row gets the generic interpretation icon. The category icons wait for Q09.
  - The mockup's row without an interpretation (caller, method, a transfer, `+N actions`) and the transfer
    drawn after an interpretation are not built. Requirement 11's placeholder stands in until Q08.
  - The hash column's header is "Hash", not "Txn hash": it also holds user operation hashes.
  - The CSV button of the mobile mockup is not built.
- **Existing code to lean on**: `TxInterpretation` renders a template; `NftEntity` and the token transfers
  table's NFT cell; `TimeWithTooltip` and `TimeFormatToggle`; `DataList` and `Pagination`.
- **Assets**: the direction icon is `arrows/north-east` in the sprite, turned for the incoming direction.
  The interpretation and the scam icons exist.

## Implementation decisions

- **Naming.** A row's subject is an "activity item" in code and docs. "Operation" is taken in the glossary
  by TAC operations, and "User Op" by ERC-4337.
- **Availability comes from the backend.** The frontend holds no copy of the rule for which addresses have
  a feed: it would drift from the backend's. Until Q01 names the flag, the tab's condition cannot be
  finished.
- **The row decides before it renders.** `TxInterpretation` returns nothing for a template it rejects, so
  the row checks the interpretation first and picks the placeholder itself.
- **The renderer's template handling is not changed.** `TxInterpretation` may gain what a list row needs
  around the template, such as a way to give the leading icon; how a template and its variables render
  stays as it is.
- **Three row kinds over one item union**: the interpreted row, the bare-transfer row, and a switch on
  `type` that picks between them. Rows compose the entity components of the slices that own them.
- **Pagination** is the standard paginated query with page controls, not infinite scroll.
- **Glossary.** "Tx Interpretation" is defined as shown on detail pages; the entry is updated for the list.
- **Analytics.** No new custom events.

## Out of scope

- The final content of a row without an interpretation: caller, method, movement of funds, `+N actions`
  for transfers (Q08).
- Category icons for interpreted rows (Q09).
- A status mark on failed or pending items, until Q02 settles which statuses the feed has.
- The Multichain explorer's address page (Q07).
- A counter in the tab's title, until the API has a count (Q03).
- Filters, sorting, CSV export.
- Requesting a timed-out interpretation again.
- Any change to the interpretation templates, their variables or how they render.
- A client-side rule for which addresses have a feed, and a new environment variable for the tab.
