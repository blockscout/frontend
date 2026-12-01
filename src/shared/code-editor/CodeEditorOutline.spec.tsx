// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { noop } from 'es-toolkit';
import type * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import React from 'react';

import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from 'vitest/lib';
import type { RenderResult } from 'vitest/lib';

import CodeEditorOutline from './CodeEditorOutline';
import type { SourcePosition } from './utils/outline-symbols';

const FILE_KEY = '/contracts/Pool.sol';

const SOURCE = [
  'pragma solidity ^0.8.0;',
  '',
  'contract Pool {',
  '  uint256 public reserve;',
  '',
  '  function deposit() public {',
  '    reserve = 1;',
  '  }',
  '}',
  '',
  'library Math {',
  '  function max() internal pure {}',
  '}',
].join('\n');

interface FakeEditor {
  readonly editor: monaco.editor.IStandaloneCodeEditor;
  readonly moveCursor: (modelKey: string, position: SourcePosition) => void;
}

function createFakeEditor(modelKey: string, position: SourcePosition): FakeEditor {
  const listeners = new Set<() => void>();
  let cursor = { modelKey, position };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return { dispose: () => listeners.delete(listener) };
  };

  const editor = {
    getModel: () => ({ uri: { path: cursor.modelKey } }),
    getPosition: () => cursor.position,
    onDidChangeCursorPosition: subscribe,
    onDidChangeModel: subscribe,
  };

  return {
    // The fake has only the members the outline reads, which is all a test of it needs.
    editor: editor as unknown as monaco.editor.IStandaloneCodeEditor,
    moveCursor: (nextModelKey, nextPosition) => {
      cursor = { modelKey: nextModelKey, position: nextPosition };
      act(() => listeners.forEach((listener) => listener()));
    },
  };
}

function renderOutline(source: string, editor?: monaco.editor.IStandaloneCodeEditor, onSymbolSelect = noop, isExpanded = true): RenderResult {
  return render(
    <CodeEditorOutline
      fileKey={ FILE_KEY }
      source={ source }
      editor={ editor }
      isExpanded={ isExpanded }
      onExpandedToggle={ noop }
      onSymbolSelect={ onSymbolSelect }
    />,
  );
}

const getHighlightedEntry = (): string | null | undefined => document.querySelector('[aria-current]')?.getAttribute('title');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('lists the members under a heading for their kind', () => {
  renderOutline(SOURCE);

  expect(screen.getByTitle('reserve')).toBeTruthy();
  expect(screen.getByText('State variables')).toBeTruthy();
  expect(screen.getAllByText('Functions')).toHaveLength(2);
});

it('shows "No symbols found" for a file without declarations', () => {
  renderOutline('pragma solidity ^0.8.0;\n\nimport "./Pool.sol";\n');

  expect(screen.getByText('No symbols found')).toBeTruthy();
});

it('collapses every top-level entry with the collapse-all button, and a chevron expands one again', () => {
  renderOutline(SOURCE);

  fireEvent.click(screen.getByLabelText('Collapse all'));

  expect(screen.queryByTitle('deposit')).toBeNull();
  expect(screen.queryByTitle('max')).toBeNull();
  expect(screen.getByLabelText('Collapse all').getAttribute('aria-disabled')).toBe('true');

  fireEvent.click(screen.getByLabelText('Expand Pool'));

  expect(screen.getByTitle('deposit')).toBeTruthy();
  expect(screen.queryByTitle('max')).toBeNull();
});

it('disables the collapse-all button when no top-level entry has members', () => {
  renderOutline('uint256 constant LIMIT = 1;\n\nfunction clamp() pure {}');

  expect(screen.getByLabelText('Collapse all').getAttribute('aria-disabled')).toBe('true');
});

it('shows only its header while collapsed', () => {
  renderOutline(SOURCE, undefined, noop, false);

  expect(screen.getByRole('button', { name: /Outline/ }).getAttribute('aria-expanded')).toBe('false');
  expect(screen.queryByTitle('Pool')).toBeNull();
  expect(screen.queryByLabelText('Collapse all')).toBeNull();
});

it('reports the selected entry, and toggling a chevron selects nothing', () => {
  const onSymbolSelect = vi.fn();
  renderOutline(SOURCE, undefined, onSymbolSelect);

  fireEvent.click(screen.getByLabelText('Collapse Math'));
  fireEvent.click(screen.getByTitle('deposit'));

  expect(onSymbolSelect).toHaveBeenCalledOnce();
  expect(onSymbolSelect.mock.calls[0][0]).toMatchObject({
    name: 'deposit',
    nameRange: { startLineNumber: 6, startColumn: 12 },
  });
});

it('highlights the entry that contains the editor cursor and follows the cursor', () => {
  const { editor, moveCursor } = createFakeEditor(FILE_KEY, { lineNumber: 7, column: 5 });
  renderOutline(SOURCE, editor);

  expect(getHighlightedEntry()).toBe('deposit');

  moveCursor(FILE_KEY, { lineNumber: 4, column: 3 });
  expect(getHighlightedEntry()).toBe('reserve');

  moveCursor(FILE_KEY, { lineNumber: 5, column: 1 });
  expect(getHighlightedEntry()).toBe('Pool');

  moveCursor(FILE_KEY, { lineNumber: 1, column: 1 });
  expect(getHighlightedEntry()).toBeUndefined();
});

it('scrolls the outline until the highlighted entry is in view', () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function(this: Element) {
    return this.hasAttribute('aria-current') ? new DOMRect(0, 300, 200, 22) : new DOMRect(0, 0, 200, 100);
  });
  const { editor } = createFakeEditor(FILE_KEY, { lineNumber: 12, column: 5 });

  renderOutline(SOURCE, editor);

  expect(getHighlightedEntry()).toBe('max');
  expect(screen.getByRole('region', { name: 'Outline' }).lastElementChild?.scrollTop).toBe(222);
});

it('highlights nothing while the editor shows another file', () => {
  const { editor } = createFakeEditor('/contracts/Other.sol', { lineNumber: 7, column: 5 });
  renderOutline(SOURCE, editor);

  expect(getHighlightedEntry()).toBeUndefined();
});
