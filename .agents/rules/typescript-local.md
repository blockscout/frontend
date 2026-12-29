---
description: TypeScript in the Blockscout frontend — what this repo adds to the general conventions
paths:
  - "**/*.{ts,tsx}"
globs: "**/*.ts,**/*.tsx"
alwaysApply: false
---
# TypeScript in this repo

The local rule of home's `typescript` rule.

## Default exports

Next.js requires the default export for `src/pages/` files. The one exception to the default export of a
component is `src/toolkit/`, where components are named exports, the Chakra UI convention.

## Naming conventions

Casing is enforced by `@typescript-eslint/naming-convention`. The one convention it does *not* check is the
`T` prefix of type parameters. Before naming a file, read [Naming conventions](./architecture.md#naming-conventions).

## Window globals

The global declaration file is `global.d.ts`.

## Module type declarations

The declaration file for untyped third-party modules is `decs.d.ts`.

## API response types

For where a resource's response type comes from, read
[Where a resource's response types come from](../../src/api/CONTEXT.md#where-a-resources-response-types-come-from).
Derive from it, as "Schema-derived types" of home's `typescript` rule shows.
