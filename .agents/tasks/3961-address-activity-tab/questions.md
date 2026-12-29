# Open questions — Activity tab on the address page

### Q01 — Can the API tell that an address has an activity feed, outside the feed's own 404?

- Owner: Backend (Nikita P.)
- Status: `pending`
- Resolved when: the resource and the field that carry the flag are named, or the request is declined; and
  whether an available address with an empty feed has the flag set
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q02 — Which statuses does the feed hold: are failed items removed, and are pending transactions in it?

- Owner: Backend (Nikita P.), PM (Nikita S.)
- Status: `pending`
- Resolved when: PM confirms whether the list is for successful items only; backend says whether failed
  transactions and user operations stay in the feed; backend says whether pending transactions are in it
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q03 — Can the API give the number of items in the feed, for the tab's counter?

- Owner: Backend (Nikita P.)
- Status: `pending`
- Resolved when: the resource and the field with the count are named, or the request is declined
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q04 — How often is a page empty or short while the feed has more, and can a page be guaranteed an item?

- Owner: Backend (Nikita P.)
- Status: `pending`
- Resolved when: how common such a page is on a real address; whether the backend will guarantee at least
  one item per page until the feed ends
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q05 — Does the feed hide transfers of scam tokens unless the `show-scam-tokens` header is sent?

- Owner: Backend (Nikita P.)
- Status: `pending`
- Resolved when: yes or no; if yes, whether it covers the transfers inside an item as well as the
  standalone ones
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q06 — Which backend release ships the activity endpoint?

- Owner: Backend (Nikita P.)
- Status: `pending`
- Resolved when: the Core API version is named
- Slack: https://blockscout.slack.com/archives/C03MMUTQDNU/p1798543833718099
- Answer:

### Q07 — Does the Activity tab go to the Multichain explorer's address page?

- Owner: Frontend (tom)
- Status: `pending`
- Resolved when: yes or no; if yes, whether it is this task or its own, and whether it is the same list
  with a chain selector
- Slack:
- Answer:

### Q08 — What does a row without an interpretation show in its final form?

- Owner: Frontend (tom), for the team discussion
- Status: `pending`
- Resolved when: the row's parts are listed for each case (caller, method, movement of funds, the
  `+N actions` counter); the mockup node of each case is linked
- Slack:
- Answer:

### Q09 — Which interpretation categories exist, and which icon does each get?

- Owner: Frontend (tom), for the team discussion; depends on https://github.com/blockscout/tx-summary/issues/12
- Status: `pending`
- Resolved when: the API field with the category is named; the list of categories is fixed; each category
  has an icon
- Slack:
- Answer:
