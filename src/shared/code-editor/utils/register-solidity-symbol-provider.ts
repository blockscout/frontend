// SPDX-License-Identifier: LicenseRef-Blockscout

import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

import type { Monaco } from '../types';

import type { SoliditySymbol, SoliditySymbolKind } from './scan-solidity-symbols';
import { scanSoliditySymbols } from './scan-solidity-symbols';

const SYMBOL_KINDS: Record<SoliditySymbolKind, keyof typeof monaco.languages.SymbolKind> = {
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

const instancesWithProvider = new WeakSet<Monaco>();

export function registerSoliditySymbolProvider(instance: Monaco): void {
  if (instancesWithProvider.has(instance)) {
    return;
  }

  instancesWithProvider.add(instance);
  instance.languages.registerDocumentSymbolProvider('sol', {
    provideDocumentSymbols: (model) => scanSoliditySymbols(model.getValue()).map((symbol) => toDocumentSymbol(instance, symbol)),
  });
}

function toDocumentSymbol(instance: Monaco, symbol: SoliditySymbol): monaco.languages.DocumentSymbol {
  return {
    name: symbol.name,
    detail: '',
    kind: instance.languages.SymbolKind[SYMBOL_KINDS[symbol.kind]],
    tags: [],
    range: symbol.range,
    selectionRange: symbol.nameRange,
    children: symbol.children.map((child) => toDocumentSymbol(instance, child)),
  };
}
