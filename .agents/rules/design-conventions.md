---
description: Layout conventions the Blockscout frontend follows when a design is turned into markup
paths:
  - "src/**/*.tsx"
globs: "src/**/*.tsx"
alwaysApply: false
---
# Design conventions

Layout questions the repo has already answered. A convention holds even where a mockup draws it differently, unless the line names an exception.

## Tables

- A numeric cell (an amount, a price, a fee, a count, a percentage) is right-aligned, and so is its column header: `isNumeric` on both. Not an identifier made of digits, such as a block number or a nonce.
- Rows are separated by the row's bottom border, which the table's default variant draws. No separate divider element.

## Lists

- Pagination controls sit in the `ActionBar`, unless the mockup puts them in the tabs row.

## Label and value rows

- When the value can wrap to a second line, the label and the value align by their first line (`alignItems="flex-start"`), not by the center.
