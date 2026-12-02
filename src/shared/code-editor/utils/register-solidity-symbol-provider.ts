// SPDX-License-Identifier: LicenseRef-Blockscout

import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';

import type { Monaco } from '../types';

import type { SoliditySymbol } from './scan-solidity-symbols';
import { scanSoliditySymbols } from './scan-solidity-symbols';
import { SYMBOL_KINDS } from './solidity-symbol-kinds';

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
