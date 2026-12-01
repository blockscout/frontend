// SPDX-License-Identifier: LicenseRef-Blockscout

import { Splitter } from '@chakra-ui/react';
import React from 'react';

import { FILES_PANEL_ID, OUTLINE_PANEL_ID, useResizableOutline } from './utils/useResizableOutline';

interface Props {
  readonly files: React.ReactNode;
  readonly outline: React.ReactNode;
  readonly isOutlineExpanded: boolean;
}

const CodeEditorExplorerSplitLayout = ({ files, outline, isOutlineExpanded }: Props) => {
  const { rootRef, ...splitterProps } = useResizableOutline(isOutlineExpanded);

  return (
    <Splitter.Root ref={ rootRef } orientation="vertical" { ...splitterProps }>
      <Splitter.Panel id={ FILES_PANEL_ID }>
        { files }
      </Splitter.Panel>
      <Splitter.ResizeTrigger
        id={ `${ FILES_PANEL_ID }:${ OUTLINE_PANEL_ID }` }
        aria-label="Resize outline"
        disabled={ !isOutlineExpanded }
        zIndex="docked"
      >
        { null }
      </Splitter.ResizeTrigger>
      <Splitter.Panel id={ OUTLINE_PANEL_ID }>
        { outline }
      </Splitter.Panel>
    </Splitter.Root>
  );
};

export default CodeEditorExplorerSplitLayout;
