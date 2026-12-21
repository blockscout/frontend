// SPDX-License-Identifier: LicenseRef-Blockscout

import { expect, it } from 'vitest';

import { scanSoliditySymbols } from './scan-solidity-symbols';

const lines = (...items: Array<string>): string => items.join('\n');

it('lists several contracts of one file in source order, with their ranges and name ranges', () => {
  const source = lines(
    'contract A {',
    '  constructor() {}',
    '}',
    '',
    'abstract contract B {',
    '  uint256 public x;',
    '}',
  );

  expect(scanSoliditySymbols(source)).toEqual([
    {
      name: 'A',
      kind: 'contract',
      range: { startLineNumber: 1, startColumn: 1, endLineNumber: 3, endColumn: 2 },
      nameRange: { startLineNumber: 1, startColumn: 10, endLineNumber: 1, endColumn: 11 },
      children: [
        {
          name: 'constructor',
          kind: 'constructor',
          range: { startLineNumber: 2, startColumn: 3, endLineNumber: 2, endColumn: 19 },
          nameRange: { startLineNumber: 2, startColumn: 3, endLineNumber: 2, endColumn: 14 },
          children: [],
        },
      ],
    },
    {
      name: 'B',
      kind: 'contract',
      range: { startLineNumber: 5, startColumn: 1, endLineNumber: 7, endColumn: 2 },
      nameRange: { startLineNumber: 5, startColumn: 19, endLineNumber: 5, endColumn: 20 },
      children: [
        {
          name: 'x',
          kind: 'stateVariable',
          range: { startLineNumber: 6, startColumn: 3, endLineNumber: 6, endColumn: 20 },
          nameRange: { startLineNumber: 6, startColumn: 18, endLineNumber: 6, endColumn: 19 },
          children: [],
        },
      ],
    },
  ]);
});

it('counts CRLF and CR line breaks as one line each, as Monaco does', () => {
  const symbols = scanSoliditySymbols('contract A {}\r\n\rcontract B {}');

  expect(symbols[1].range).toEqual({ startLineNumber: 3, startColumn: 1, endLineNumber: 3, endColumn: 14 });
});

it('nests the members of an interface and a library under them', () => {
  const source = lines(
    'interface IToken {',
    '  event Transfer(address indexed from, address indexed to, uint256 value);',
    '  error Unauthorized();',
    '  function transfer(address to, uint256 amount) external returns (bool);',
    '}',
    '',
    'library SafeMath {',
    '  struct Counter { uint256 value; }',
    '  function add(uint256 a, uint256 b) internal pure returns (uint256) {',
    '    return a + b;',
    '  }',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    {
      name: 'IToken',
      kind: 'interface',
      children: [
        { name: 'Transfer', kind: 'event' },
        { name: 'Unauthorized', kind: 'error' },
        { name: 'transfer', kind: 'function' },
      ],
    },
    {
      name: 'SafeMath',
      kind: 'library',
      children: [
        { name: 'Counter', kind: 'struct', children: [] },
        { name: 'add', kind: 'function' },
      ],
    },
  ]);
});

it('lists file-level declarations at the top level, and skips pragmas, imports, user-defined types and using directives', () => {
  const source = lines(
    '// SPDX-License-Identifier: MIT',
    'pragma solidity ^0.8.24;',
    '',
    'import { Helper } from "./Helper.sol";',
    'import "./Other.sol";',
    '',
    'type Price is uint128;',
    'using { add } for Price global;',
    '',
    'uint256 constant MAX_SUPPLY = 1_000_000;',
    'struct Point { uint256 x; uint256 y; }',
    'enum Status { Active, Paused }',
    'event Deployed(address indexed at);',
    'error InvalidPoint(Point point);',
    '',
    'function add(Price a, Price b) pure returns (Price) {',
    '  return Price.wrap(Price.unwrap(a) + Price.unwrap(b));',
    '}',
    '',
    'contract Registry {}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    { name: 'MAX_SUPPLY', kind: 'fileLevelConstant' },
    { name: 'Point', kind: 'struct', children: [] },
    { name: 'Status', kind: 'enum', children: [] },
    { name: 'Deployed', kind: 'event' },
    { name: 'InvalidPoint', kind: 'error' },
    { name: 'add', kind: 'fileLevelFunction' },
    { name: 'Registry', kind: 'contract', children: [] },
  ]);
});

it('lists every kind of contract member, and skips using directives and user-defined types', () => {
  const source = lines(
    'contract Vault {',
    '  using SafeERC20 for IERC20;',
    '  using { add } for Price;',
    '  type Shares is uint256;',
    '',
    '  uint256 public constant FEE = 30;',
    '  address public immutable owner;',
    '  mapping(address => mapping(address => uint256)) private allowances;',
    '  uint256[2] public limits;',
    '  string public name = "Vault";',
    '',
    '  struct Position { uint256 amount; }',
    '  enum State { Open, Closed }',
    '  event Deposited(address indexed from, uint256 amount);',
    '  error NotOwner(address caller);',
    '',
    '  modifier onlyOwner() {',
    '    if (msg.sender != owner) revert NotOwner(msg.sender);',
    '    _;',
    '  }',
    '',
    '  modifier whenOpen {',
    '    _;',
    '  }',
    '',
    '  constructor(address initialOwner) {',
    '    owner = initialOwner;',
    '  }',
    '',
    '  receive() external payable {}',
    '',
    '  fallback() external payable {}',
    '',
    '  function deposit(uint256 amount) external onlyOwner whenOpen {',
    '    limits[0] = amount;',
    '  }',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    {
      name: 'Vault',
      kind: 'contract',
      children: [
        { name: 'FEE', kind: 'stateVariable' },
        { name: 'owner', kind: 'stateVariable' },
        { name: 'allowances', kind: 'stateVariable' },
        { name: 'limits', kind: 'stateVariable' },
        { name: 'name', kind: 'stateVariable' },
        { name: 'Position', kind: 'struct', children: [] },
        { name: 'State', kind: 'enum', children: [] },
        { name: 'Deposited', kind: 'event' },
        { name: 'NotOwner', kind: 'error' },
        { name: 'onlyOwner', kind: 'modifier' },
        { name: 'whenOpen', kind: 'modifier' },
        { name: 'constructor', kind: 'constructor' },
        { name: 'receive', kind: 'function' },
        { name: 'fallback', kind: 'function' },
        { name: 'deposit', kind: 'function' },
      ],
    },
  ]);
});

it('reads a pre-0.5 constructor named after its contract and an unnamed fallback function', () => {
  const source = lines(
    'contract Token {',
    '  function Token() public {}',
    '  function () public payable {}',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    {
      name: 'Token',
      children: [
        { name: 'Token', kind: 'constructor' },
        { name: 'fallback', kind: 'function' },
      ],
    },
  ]);
});

it('reads a function-type state variable by its name, and an unnamed function as the fallback', () => {
  const source = lines(
    'contract Router {',
    '  function (uint256) external returns (uint256) public callback;',
    '  function (uint256) internal pure returns (uint256) transform = double;',
    '  function () external payable { received += 1; }',
    '}',
    '',
    'interface ILegacy {',
    '  function () external payable;',
    '}',
    '',
    'contract Abstract {',
    '  function ();',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    {
      name: 'Router',
      children: [
        {
          name: 'callback',
          kind: 'stateVariable',
          nameRange: { startLineNumber: 2, startColumn: 56, endLineNumber: 2, endColumn: 64 },
        },
        { name: 'transform', kind: 'stateVariable' },
        { name: 'fallback', kind: 'function' },
      ],
    },
    {
      name: 'ILegacy',
      children: [
        { name: 'fallback', kind: 'function' },
      ],
    },
    {
      name: 'Abstract',
      children: [
        { name: 'fallback', kind: 'function' },
      ],
    },
  ]);
});

it('reads a function named after its library or interface as a function, not a constructor', () => {
  const source = lines(
    'library Math {',
    '  function Math() internal pure {}',
    '}',
    '',
    'interface Vault {',
    '  function Vault() external;',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    { name: 'Math', children: [ { name: 'Math', kind: 'function' } ] },
    { name: 'Vault', children: [ { name: 'Vault', kind: 'function' } ] },
  ]);
});

it('ends a state variable initialised with a struct literal at its semicolon', () => {
  const [ contract ] = scanSoliditySymbols(lines(
    'contract Grid {',
    '  Point public origin = Point({ x: 0, y: 0 });',
    '}',
  ));

  expect(contract.children).toMatchObject([
    { name: 'origin', range: { startLineNumber: 2, startColumn: 3, endLineNumber: 2, endColumn: 47 } },
  ]);
});

it.each([
  [ 'after a declaration keyword', 'contract A {}\ncontract' ],
  [ 'after abstract', 'contract A {}\nabstract' ],
  [ 'inside a contract body', 'contract A {\n  function f() public {}' ],
  [ 'before a semicolon', 'contract A {}\nuint256 constant LIMIT = 1' ],
])('reads a file cut off %s without failing', (_, source) => {
  expect(scanSoliditySymbols(source)[0]).toMatchObject({ name: 'A', kind: 'contract' });
});

it('ignores declaration-like text in comments and strings', () => {
  const source = lines(
    '// contract LineComment {}',
    '/* contract BlockComment {',
    '  function hidden() public {}',
    '} */',
    '/// @notice contract NatSpec {}',
    'contract Real {',
    '  string public constant NOTE = "contract InString { function f() {} }";',
    '  string public constant ESCAPED = "quote \\" contract Escaped {";',
    '  bytes1 public constant BRACE = \'}\';',
    '  // function commented() public {}',
    '',
    '  function first() public pure returns (string memory) {',
    '    return "}{ function inString() {";',
    '  }',
    '',
    '  /** function docComment() */',
    '  function second() public {}',
    '}',
  );

  expect(scanSoliditySymbols(source)).toMatchObject([
    {
      name: 'Real',
      children: [
        { name: 'NOTE' },
        { name: 'ESCAPED' },
        { name: 'BRACE' },
        { name: 'first' },
        { name: 'second' },
      ],
    },
  ]);
});

it.each([
  [ 'LF', '\n' ],
  [ 'CRLF', '\r\n' ],
  [ 'CR', '\r' ],
])('reads past a string literal continued with a backslash before a %s line break', (_, lineBreak) => {
  const source = [
    'contract A {',
    '  string public s = "a\\',
    'b"; function f() public {}',
    '  string public t = \'c\\',
    'd\'; function g() public {}',
    '}',
  ].join(lineBreak);

  expect(scanSoliditySymbols(source)).toMatchObject([
    { name: 'A', children: [ { name: 's' }, { name: 'f' }, { name: 't' }, { name: 'g' } ] },
  ]);
});

it('finds no symbols in an empty file or a file without declarations', () => {
  expect(scanSoliditySymbols('')).toEqual([]);
  expect(scanSoliditySymbols(lines('// SPDX-License-Identifier: MIT', 'pragma solidity ^0.8.0;', 'import "./A.sol";'))).toEqual([]);
});
