// SPDX-License-Identifier: LicenseRef-Blockscout

import { Splitter } from '@chakra-ui/react';
import React from 'react';

import { PANE_GAP } from './utils/side-bar-size';
import { CODE_PANE_ID, SIDE_BAR_ID, useResizableSideBar } from './utils/useResizableSideBar';

interface Props {
  readonly codePane: React.ReactNode;
  readonly sideBar: React.ReactNode;
}

const CodeEditorSplitLayout = ({ codePane, sideBar }: Props) => {
  const { rootRef, ...splitterProps } = useResizableSideBar();

  return (
    <Splitter.Root ref={ rootRef } { ...splitterProps }>
      <Splitter.Panel id={ CODE_PANE_ID }>
        { codePane }
      </Splitter.Panel>
      <Splitter.ResizeTrigger
        id={ `${ CODE_PANE_ID }:${ SIDE_BAR_ID }` }
        aria-label="Resize side bar"
        display={{ base: 'none', lg: 'block' }}
        minW={ `${ PANE_GAP }px` }
        mx={ 0 }
      >
        { /* The gap itself is the handle: the separator line and the thumb Chakra renders by default are left out */ }
        { null }
      </Splitter.ResizeTrigger>
      { /* Below lg the side bar is a drawer positioned over the code pane, so its panel must not take a place in the row */ }
      <Splitter.Panel id={ SIDE_BAR_ID } display={{ base: 'contents', lg: 'block' }}>
        { sideBar }
      </Splitter.Panel>
    </Splitter.Root>
  );
};

export default CodeEditorSplitLayout;
