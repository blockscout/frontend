// SPDX-License-Identifier: LicenseRef-Blockscout

import { describe, expect, it } from 'vitest';

import { findVisibleSymbolAtPosition, groupMembersByKind } from './outline-symbols';
import { scanSoliditySymbols } from './scan-solidity-symbols';

const lines = (...items: Array<string>): string => items.join('\n');

const NONE_COLLAPSED = new Set<never>();

describe('groupMembersByKind', () => {
  it('groups the members in the order of the Solidity style guide, each group in source order', () => {
    const [ contract ] = scanSoliditySymbols(lines(
      'contract A {',
      '  function first() public {}',
      '  uint256 x;',
      '  event Moved();',
      '  constructor() {}',
      '  function second() public {}',
      '  modifier guarded() { _; }',
      '  error Failed();',
      '  enum Mode { On }',
      '  struct Point { uint256 y; }',
      '  uint256 z;',
      '}',
    ));

    const groups = groupMembersByKind(contract.children).map((group) => [ group.label, group.symbols.map((symbol) => symbol.name) ]);

    expect(groups).toEqual([
      [ 'Structs', [ 'Point' ] ],
      [ 'Enums', [ 'Mode' ] ],
      [ 'State variables', [ 'x', 'z' ] ],
      [ 'Events', [ 'Moved' ] ],
      [ 'Errors', [ 'Failed' ] ],
      [ 'Modifiers', [ 'guarded' ] ],
      [ 'Constructor', [ 'constructor' ] ],
      [ 'Functions', [ 'first', 'second' ] ],
    ]);
  });

  it('gives no group to a kind the members do not have', () => {
    const [ contract ] = scanSoliditySymbols('interface I { function f() external; event E(); }');

    expect(groupMembersByKind(contract.children).map((group) => group.label)).toEqual([ 'Events', 'Functions' ]);
  });

  it('returns no groups for a container without members', () => {
    const [ contract ] = scanSoliditySymbols('library L {}');

    expect(groupMembersByKind(contract.children)).toEqual([]);
  });
});

describe('findVisibleSymbolAtPosition', () => {
  const symbols = scanSoliditySymbols(lines(
    'pragma solidity ^0.8.0;',
    '',
    'contract A {',
    '  uint256 x;',
    '',
    '  function f() public {',
    '    x = 1;',
    '  }',
    '}',
    '',
    'function g() pure {}',
  ));
  const [ contract, fileLevelFunction ] = symbols;

  it('finds the member whose body holds the position', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 7, column: 5 }, NONE_COLLAPSED)?.name).toBe('f');
  });

  it('finds the container when the position is inside it but outside every member', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 5, column: 1 }, NONE_COLLAPSED)).toBe(contract);
  });

  it('finds a file-level declaration', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 11, column: 10 }, NONE_COLLAPSED)).toBe(fileLevelFunction);
  });

  it('finds nothing outside every declaration', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 1, column: 1 }, NONE_COLLAPSED)).toBeUndefined();
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 10, column: 1 }, NONE_COLLAPSED)).toBeUndefined();
  });

  it('counts the position at the start of a declaration and the one right after its end as inside it', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 6, column: 3 }, NONE_COLLAPSED)?.name).toBe('f');
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 8, column: 4 }, NONE_COLLAPSED)?.name).toBe('f');
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 8, column: 5 }, NONE_COLLAPSED)).toBe(contract);
  });

  it('counts a position on the first line of a declaration but before its start as outside it', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 6, column: 2 }, NONE_COLLAPSED)).toBe(contract);
  });

  it('stops at a collapsed container, whose members are hidden', () => {
    expect(findVisibleSymbolAtPosition(symbols, { lineNumber: 7, column: 5 }, new Set([ contract ]))).toBe(contract);
  });
});
