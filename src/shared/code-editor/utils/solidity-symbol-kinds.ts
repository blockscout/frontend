// SPDX-License-Identifier: LicenseRef-Blockscout

import { kebabCase } from 'es-toolkit';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

import type { SoliditySymbolKind } from './scan-solidity-symbols';

export const SYMBOL_KINDS: Record<SoliditySymbolKind, keyof typeof monaco.languages.SymbolKind> = {
  contract: 'Class',
  'interface': 'Interface',
  library: 'Namespace',
  constructor: 'Constructor',
  'function': 'Method',
  modifier: 'Operator',
  event: 'Event',
  error: 'Null',
  struct: 'Struct',
  'enum': 'Enum',
  stateVariable: 'Field',
  fileLevelFunction: 'Function',
  fileLevelConstant: 'Constant',
};

export function getSymbolIconClassName(kind: SoliditySymbolKind): string {
  // Monaco names the codicon of a symbol kind after the kind in kebab case, e.g. `symbol-enum-member` for `EnumMember`.
  return `codicon codicon-symbol-${ kebabCase(SYMBOL_KINDS[kind]) }`;
}
