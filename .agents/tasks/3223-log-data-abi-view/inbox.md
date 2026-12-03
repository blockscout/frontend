# Inbox — Change tuple view in log list view

<!-- One section per outer-loop source (a meeting, a thread, a document), newest last. `debrief-meeting`
appends a section; `process-task-inbox` folds a `pending` section into questions, spec and tickets and
flips it to `folded`. A section holds decisions only, each with a link into its source: the deliberation
stays in the recording. -->

## 2026-11-30 Blockscout front-end weekly

- Source: https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF
- Status: `folded`

Decisions:

- Method id and call signature stay, redesigned and renamed. "метод и call это полезная информация" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1151)
- The decoded params table is removed; indexed params move into Topics. "Табличка после нее убирается. Вместо этого она переезжает в топики" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1157)
- Each topic shows the field name between the index and the value, as Etherscan does. "в топике надо добавить название поля" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1168)
- The topic format dropdown preselects the known type and offers two options: that type and hex. "оставалось всего два варианта" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1185)
- Data keeps only the decoded and hex views, no per-argument decode. "можно оставить просто вот hex и abi" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1351)
- Design draws the block before it is finished; max height with scroll for Data, hiding an empty Data, an accordion and a "view source" link are left to design. "Нужно прикинуть, да, как это показать" (https://app.fireflies.ai/view/01M8H3XEEMZ5EKVFCBFFD53BCF?t=1141)
