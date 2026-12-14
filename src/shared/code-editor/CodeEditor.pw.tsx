import type { Page } from '@playwright/test';
import path from 'node:path';
import React from 'react';

import { test, expect } from 'playwright/lib';

import CodeEditor from './CodeEditor';
import * as codeEditorMock from './mocks';

const MONACO_CDN_URL = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/';
const MONACO_LOCAL_DIR = path.resolve('node_modules/monaco-editor/min/vs');

// A focused editable field is what makes a phone raise its on-screen keyboard
const isEditableFieldFocused = (page: Page) => page.evaluate(() => {
  const element = document.activeElement;
  return (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) && !element.readOnly;
});

test('picking a file or a symbol in the side bar does not focus an editable field -@default +@mobile', async({ render, page }) => {
  await page.route(`${ MONACO_CDN_URL }**`, (route) => {
    return route.fulfill({ path: path.join(MONACO_LOCAL_DIR, route.request().url().slice(MONACO_CDN_URL.length)) });
  });

  await render(
    <CodeEditor
      data={ codeEditorMock.filesWithoutConflict }
      hasFileNavigation
      isTreePossible
      language="solidity"
      mainFile={ codeEditorMock.mainFileWithoutConflict.key }
    />,
  );
  await expect(page.getByRole('textbox', { name: 'Editor content' })).toBeAttached();

  await page.getByLabel('Open sidebar').click();
  await page.getByText('IPool.sol', { exact: true }).click();
  await expect(page.getByRole('code')).toContainText('interface IPool {}');
  expect(await isEditableFieldFocused(page)).toBe(false);

  await page.getByLabel('Open sidebar').click();
  await page.getByText('Tick.sol', { exact: true }).click();
  await page.getByLabel('Open sidebar').click();
  await page.getByRole('complementary', { name: 'Side bar' }).getByText('cross', { exact: true }).click();
  await expect(page.getByLabel('Open sidebar')).toBeVisible();
  expect(await isEditableFieldFocused(page)).toBe(false);
});
