# 04 — Solidity symbol scanner and Go to Symbol

| | |
| --- | --- |
| Parent spec | [`../../spec.md`](../../spec.md), ticket 04 of #3937 |
| Blocked by | none |

## What to build

A pure function from Solidity source text to a tree of symbols with ranges, and its registration with
Monaco as the document symbol provider for Solidity. With the provider present, Monaco's own "Go to Symbol"
command lists the declarations of the open file and jumps to them. Covers requirement 18, and produces the
data the Outline section of T05 renders.

## Acceptance criteria

How to verify: `pnpm dev:preset eth`, open the Contract tab of a verified Solidity contract, focus the
editor and run "Go to Symbol" from the command palette (F1)

- [x] The scanner is a pure function with no Monaco import; it returns a tree where each symbol has a name,
      a kind, a full range and a name range
- [x] Top-level symbols are contracts, interfaces, libraries and file-level declarations; members are
      children of their contract, interface or library; order is source order
- [x] Kinds cover: contract, interface, library, constructor, function, modifier, event, error, struct,
      enum, state variable, file-level function, file-level constant
- [x] Unit tests cover: several contracts in one file, an interface and a library, file-level declarations,
      every member kind, comments and strings that contain declaration-like text, an empty file
- [x] The provider is registered once for Solidity and maps each kind to the Monaco `SymbolKind` of
      [`../../outline-icons.md`](../../outline-icons.md)
- [x] `(human)` "Go to Symbol" lists the symbols of a real multi-contract file and jumps to the picked one

## Details

Decisions the developer settled for the cases the parent spec and the icon table leave open:

- `receive` and `fallback` are listed as functions.
- A pre-0.5 constructor, a function named after its contract, is a constructor under its written name.
- A pre-0.6 unnamed fallback, `function () …`, is a function named `fallback`.
- A struct, enum, error or event declared at file level has the same kind as the member one.
- A constant or immutable state variable is a state variable. The file-level constant kind is for file
  level only.
- `type X is …` and `using … for` are not symbols.
- No Solidity parser package is added.

## Leaf worklist

- [x] 1 `[agent]` Write the scanner and its symbol types
- [x] 2 `[agent]` Unit tests for the scanner
- [x] 3 `[agent]` Register the scanner as the Solidity document symbol provider in `CodeEditor`
