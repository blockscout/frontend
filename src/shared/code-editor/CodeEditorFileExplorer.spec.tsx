// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { noop } from 'es-toolkit';
import React from 'react';

import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from 'vitest/lib';
import type { RenderResult } from 'vitest/lib';

import CodeEditorFileExplorer from './CodeEditorFileExplorer';
import * as codeEditorMock from './mocks';

function renderExplorer(): RenderResult {
  return render(
    <CodeEditorFileExplorer
      data={ codeEditorMock.filesWithoutConflict }
      isTreePossible
      hasOutline
      editor={ undefined }
      onFileSelect={ noop }
      onSymbolSelect={ noop }
      onFilesScroll={ noop }
      selectedFile={ codeEditorMock.selectedFileWithoutConflict.key }
      mainFile={ codeEditorMock.mainFileWithoutConflict.key }
      isActive={ false }
      setActionBarRenderer={ noop }
    />,
  );
}

const getOutlineHeader = (): HTMLElement => screen.getByRole('button', { name: /Outline/ });

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

it('collapses the outline by its header and expands it back', () => {
  renderExplorer();

  fireEvent.click(getOutlineHeader());

  expect(getOutlineHeader().getAttribute('aria-expanded')).toBe('false');
  expect(screen.getByRole('separator', { name: 'Resize outline' }).getAttribute('data-disabled')).not.toBeNull();

  fireEvent.click(getOutlineHeader());

  expect(getOutlineHeader().getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByRole('separator', { name: 'Resize outline' }).getAttribute('data-disabled')).toBeNull();
});

it('keeps the outline collapsed on the next mount', () => {
  const { unmount } = renderExplorer();
  fireEvent.click(getOutlineHeader());
  unmount();

  renderExplorer();

  expect(getOutlineHeader().getAttribute('aria-expanded')).toBe('false');
});

it('outlines the selected file', () => {
  renderExplorer();

  expect(screen.getByTitle('Tick')).toBeTruthy();
  expect(screen.queryByTitle('Pool')).toBeNull();
});

it('opens the outline expanded when nothing is saved', () => {
  renderExplorer();

  expect(getOutlineHeader().getAttribute('aria-expanded')).toBe('true');
});
