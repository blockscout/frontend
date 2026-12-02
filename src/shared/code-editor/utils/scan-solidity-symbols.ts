// SPDX-License-Identifier: LicenseRef-Blockscout

export type SoliditySymbolKind =
  'contract' | 'interface' | 'library' |
  'constructor' | 'function' | 'modifier' | 'event' | 'error' | 'struct' | 'enum' | 'stateVariable' |
  'fileLevelFunction' | 'fileLevelConstant';

export interface SourceRange {
  readonly startLineNumber: number;
  readonly startColumn: number;
  readonly endLineNumber: number;
  readonly endColumn: number;
}

export interface SoliditySymbol {
  readonly name: string;
  readonly kind: SoliditySymbolKind;
  readonly range: SourceRange;
  readonly nameRange: SourceRange;
  readonly children: ReadonlyArray<SoliditySymbol>;
}

interface Token {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

interface ScanContext {
  readonly tokens: ReadonlyArray<Token>;
  readonly lineStarts: ReadonlyArray<number>;
}

interface DeclarationBounds {
  readonly end: number;
  readonly bodyStart: number | undefined;
}

interface Declaration {
  readonly kind: SoliditySymbolKind;
  readonly name: string;
  readonly nameIndex: number;
}

type Container = Pick<Declaration, 'kind' | 'name'>;

const TOKEN = /\/\/.*|\/\*[\s\S]*?(?:\*\/|$)|"(?:[^"\\\r\n]|\\(?:\r\n|[\s\S]))*"?|'(?:[^'\\\r\n]|\\(?:\r\n|[\s\S]))*'?|[\w$]+|\S/g;
const TRIVIA = /^(?:\/[/*]|["'])/;
const IDENTIFIER = /^[A-Z_$][\w$]*$/i;
const LINE_BREAK = /\r\n|\r|\n/g;

const KEYWORD_KINDS = new Map<string, SoliditySymbolKind>([
  [ 'contract', 'contract' ],
  [ 'interface', 'interface' ],
  [ 'library', 'library' ],
  [ 'modifier', 'modifier' ],
  [ 'event', 'event' ],
  [ 'error', 'error' ],
  [ 'struct', 'struct' ],
  [ 'enum', 'enum' ],
]);

const CONTAINER_KINDS = new Set<SoliditySymbolKind>([ 'contract', 'interface', 'library' ]);
const BODILESS_KEYWORDS = new Set([ 'import', 'using' ]);
const FUNCTION_TYPE_KEYWORDS = new Set([
  'external', 'internal', 'public', 'private', 'payable', 'view', 'pure', 'constant', 'immutable', 'override', 'virtual', 'returns',
]);

export function scanSoliditySymbols(source: string): Array<SoliditySymbol> {
  const context: ScanContext = { tokens: tokenize(source), lineStarts: getLineStarts(source) };
  return scanScope(context, 0, context.tokens.length, undefined);
}

function tokenize(source: string): Array<Token> {
  return Array.from(source.matchAll(TOKEN))
    .filter(([ text ]) => !TRIVIA.test(text))
    .map((match) => ({ text: match[0], start: match.index, end: match.index + match[0].length }));
}

function getLineStarts(source: string): Array<number> {
  return [ 0, ...Array.from(source.matchAll(LINE_BREAK), (match) => match.index + match[0].length) ];
}

function scanScope(context: ScanContext, from: number, to: number, container: Container | undefined): Array<SoliditySymbol> {
  const symbols: Array<SoliditySymbol> = [];
  let start = from;

  while (start < to) {
    const bounds = findDeclarationBounds(context.tokens, start, to);
    const symbol = scanDeclaration(context, start, bounds, container);
    if (symbol) {
      symbols.push(symbol);
    }
    start = bounds.end + 1;
  }

  return symbols;
}

function findDeclarationBounds(tokens: ReadonlyArray<Token>, from: number, to: number): DeclarationBounds {
  const canHaveBody = !BODILESS_KEYWORDS.has(tokens[from].text);
  let depth = 0;

  for (let index = from; index < to; index++) {
    const { text } = tokens[index];

    if (depth === 0) {
      if (text === ';') {
        return { end: index, bodyStart: undefined };
      }
      if (text === '{' && canHaveBody) {
        return { end: findClosingBrace(tokens, index, to), bodyStart: index };
      }
    }
    depth = Math.max(depth + getBracketDepthChange(text), 0);
  }

  return { end: to - 1, bodyStart: undefined };
}

function findClosingBrace(tokens: ReadonlyArray<Token>, open: number, to: number): number {
  let depth = 0;

  for (let index = open; index < to; index++) {
    depth += getBraceDepthChange(tokens[index].text);
    if (depth === 0) {
      return index;
    }
  }

  return to - 1;
}

function getBracketDepthChange(text: string): number {
  switch (text) {
    case '(':
    case '[':
      return 1;
    case ')':
    case ']':
      return -1;
    default:
      return 0;
  }
}

function getBraceDepthChange(text: string): number {
  switch (text) {
    case '{':
      return 1;
    case '}':
      return -1;
    default:
      return 0;
  }
}

function scanDeclaration(
  context: ScanContext,
  start: number,
  { end, bodyStart }: DeclarationBounds,
  container: Container | undefined,
): SoliditySymbol | undefined {
  const { tokens, lineStarts } = context;
  const head = tokens[start].text === 'abstract' && start < end ? start + 1 : start;
  const declaration = container ? classifyMember(tokens, head, end, container) : classifyFileLevel(tokens, head, end);

  if (!declaration) {
    return undefined;
  }

  const nameToken = tokens[declaration.nameIndex];
  // Stryker disable next-line ConditionalExpression: the check narrows bodyStart; a container without a body has no members to scan either way
  const hasMembers = CONTAINER_KINDS.has(declaration.kind) && bodyStart !== undefined;

  return {
    name: declaration.name,
    kind: declaration.kind,
    range: toRange(lineStarts, tokens[start].start, tokens[end].end),
    nameRange: toRange(lineStarts, nameToken.start, nameToken.end),
    children: hasMembers ? scanScope(context, bodyStart + 1, end, declaration) : [],
  };
}

function classifyFileLevel(tokens: ReadonlyArray<Token>, head: number, end: number): Declaration | undefined {
  const { text } = tokens[head];

  if (text === 'function') {
    return named(tokens, 'fileLevelFunction', head + 1, end);
  }

  const kind = KEYWORD_KINDS.get(text);
  if (kind) {
    return named(tokens, kind, head + 1, end);
  }

  if (tokens.slice(head, end).some((token) => token.text === 'constant')) {
    return named(tokens, 'fileLevelConstant', findVariableNameIndex(tokens, head, end), end);
  }

  return undefined;
}

function classifyMember(tokens: ReadonlyArray<Token>, head: number, end: number, container: Container): Declaration | undefined {
  const { text } = tokens[head];

  switch (text) {
    case 'function':
      return classifyMemberFunction(tokens, head, end, container);
    case 'constructor':
      return { kind: 'constructor', name: text, nameIndex: head };
    case 'receive':
    case 'fallback':
      return { kind: 'function', name: text, nameIndex: head };
    case 'using':
    case 'type':
      return undefined;
    default: {
      const kind = KEYWORD_KINDS.get(text);
      return kind ? named(tokens, kind, head + 1, end) : named(tokens, 'stateVariable', findVariableNameIndex(tokens, head, end), end);
    }
  }
}

function classifyMemberFunction(tokens: ReadonlyArray<Token>, head: number, end: number, container: Container): Declaration {
  const nameIndex = head + 1;

  if (!isIdentifierAt(tokens, nameIndex, end)) {
    return classifyFunctionTypeVariable(tokens, nameIndex, end) ?? { kind: 'function', name: 'fallback', nameIndex: head };
  }

  const name = tokens[nameIndex].text;
  const isLegacyConstructor = container.kind === 'contract' && name === container.name;

  return { kind: isLegacyConstructor ? 'constructor' : 'function', name, nameIndex };
}

function classifyFunctionTypeVariable(tokens: ReadonlyArray<Token>, typeStart: number, end: number): Declaration | undefined {
  if (tokens[end].text !== ';') {
    return undefined;
  }

  const nameIndex = findVariableNameIndex(tokens, typeStart, end);
  if (nameIndex === undefined || FUNCTION_TYPE_KEYWORDS.has(tokens[nameIndex].text)) {
    return undefined;
  }

  return { kind: 'stateVariable', name: tokens[nameIndex].text, nameIndex };
}

function findVariableNameIndex(tokens: ReadonlyArray<Token>, head: number, end: number): number | undefined {
  let depth = 0;
  let nameIndex: number | undefined;

  // Stryker disable next-line EqualityOperator: a declaration of a verified source ends with its `;`, which is neither `=`, an identifier nor a bracket
  for (let index = head; index < end; index++) {
    const { text } = tokens[index];

    if (depth === 0) {
      if (text === '=') {
        break;
      }
      if (IDENTIFIER.test(text)) {
        nameIndex = index;
      }
    }
    depth = Math.max(depth + getBracketDepthChange(text), 0);
  }

  return nameIndex;
}

function named(tokens: ReadonlyArray<Token>, kind: SoliditySymbolKind, nameIndex: number | undefined, end: number): Declaration | undefined {
  // Stryker disable next-line ConditionalExpression,LogicalOperator: an undefined index fails isIdentifierAt too; verified code names every declaration
  if (nameIndex === undefined || !isIdentifierAt(tokens, nameIndex, end)) {
    return undefined;
  }

  return { kind, name: tokens[nameIndex].text, nameIndex };
}

function isIdentifierAt(tokens: ReadonlyArray<Token>, index: number, end: number): boolean {
  // Stryker disable next-line EqualityOperator: in a verified source the token at `end` closes its declaration with `;` or `}`, never an identifier
  return index <= end && IDENTIFIER.test(tokens[index].text);
}

function toRange(lineStarts: ReadonlyArray<number>, start: number, end: number): SourceRange {
  const [ startLineNumber, startColumn ] = toPosition(lineStarts, start);
  const [ endLineNumber, endColumn ] = toPosition(lineStarts, end);

  return { startLineNumber, startColumn, endLineNumber, endColumn };
}

function toPosition(lineStarts: ReadonlyArray<number>, offset: number): [ number, number ] {
  let low = 0;
  // Stryker disable next-line ArithmeticOperator: past-the-end entries read undefined and compare false, so the search lands on the same line
  let high = lineStarts.length - 1;

  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (lineStarts[middle] <= offset) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  return [ low + 1, offset - lineStarts[low] + 1 ];
}
