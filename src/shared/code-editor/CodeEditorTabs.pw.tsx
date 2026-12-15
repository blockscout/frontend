import { Box } from '@chakra-ui/react';
import { noop } from 'es-toolkit';
import React from 'react';

import { test, expect } from 'playwright/lib';

import CodeEditorBreadcrumbs from './CodeEditorBreadcrumbs';
import CodeEditorTabs from './CodeEditorTabs';
import * as codeEditorMock from './mocks';

test('tab row with the breadcrumbs +@dark-mode', async({ render, page }) => {
  await render(
    <Box w="600px" data-testid="code-pane-header">
      <CodeEditorTabs
        tabs={ codeEditorMock.filesWithConflict }
        activeTab={ codeEditorMock.twinFileWithConflict.key }
        mainFile={ codeEditorMock.mainFileWithConflict.key }
        hasRawPaths
        onTabSelect={ noop }
        onTabClose={ noop }
      />
      <CodeEditorBreadcrumbs path={ codeEditorMock.twinFileWithConflict.display_path } hasRawPaths/>
    </Box>,
  );

  await expect(page.getByTestId('code-pane-header')).toHaveScreenshot();
});
