// SPDX-License-Identifier: LicenseRef-Blockscout

import { groupBy, sortBy, uniq } from 'es-toolkit';

import type { SoliditySymbol, SoliditySymbolKind, SourceRange } from './scan-solidity-symbols';

export interface SourcePosition {
  readonly lineNumber: number;
  readonly column: number;
}

export interface SymbolGroup {
  readonly kind: SoliditySymbolKind;
  readonly label: string;
  readonly symbols: ReadonlyArray<SoliditySymbol>;
}

interface GroupDefinition {
  readonly rank: number;
  readonly label: string;
}

// The order of layout inside a contract - https://docs.soliditylang.org/en/latest/style-guide.html#order-of-layout
const GROUPS: Record<SoliditySymbolKind, GroupDefinition> = {
  struct: { rank: 0, label: 'Structs' },
  'enum': { rank: 1, label: 'Enums' },
  stateVariable: { rank: 2, label: 'State variables' },
  event: { rank: 3, label: 'Events' },
  error: { rank: 4, label: 'Errors' },
  modifier: { rank: 5, label: 'Modifiers' },
  constructor: { rank: 6, label: 'Constructor' },
  'function': { rank: 7, label: 'Functions' },
  fileLevelConstant: { rank: 8, label: 'Constants' },
  fileLevelFunction: { rank: 9, label: 'Functions' },
  contract: { rank: 10, label: 'Contracts' },
  'interface': { rank: 11, label: 'Interfaces' },
  library: { rank: 12, label: 'Libraries' },
};

export function groupMembersByKind(members: ReadonlyArray<SoliditySymbol>): Array<SymbolGroup> {
  const membersByKind = groupBy(members, (member) => member.kind);
  const groups = uniq(members.map((member) => member.kind))
    .map((kind) => ({ kind, label: GROUPS[kind].label, symbols: membersByKind[kind] }));

  return sortBy(groups, [ (group) => GROUPS[group.kind].rank ]);
}

export function findVisibleSymbolAtPosition(
  symbols: ReadonlyArray<SoliditySymbol>,
  position: SourcePosition,
  collapsedSymbols: ReadonlySet<SoliditySymbol>,
): SoliditySymbol | undefined {
  const symbol = symbols.find((item) => containsPosition(item.range, position));

  if (!symbol || collapsedSymbols.has(symbol)) {
    return symbol;
  }

  return findVisibleSymbolAtPosition(symbol.children, position, collapsedSymbols) ?? symbol;
}

function containsPosition(range: SourceRange, { lineNumber, column }: SourcePosition): boolean {
  const isAfterStart = lineNumber > range.startLineNumber || (lineNumber === range.startLineNumber && column >= range.startColumn);
  const isBeforeEnd = lineNumber < range.endLineNumber || (lineNumber === range.endLineNumber && column <= range.endColumn);

  return isAfterStart && isBeforeEnd;
}
