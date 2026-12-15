// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import React from 'react';

import CodeEditorResizableSplit from './CodeEditorResizableSplit';
import { PANE_GAP } from './utils/side-bar-size';
import { useResizableSideBar } from './utils/useResizableSideBar';

// The gap between the panes itself is the handle
const RESIZE_TRIGGER_PROPS: Omit<Splitter.ResizeTriggerProps, 'id'> = {
  'aria-label': 'Resize side bar',
  display: { base: 'none', lg: 'block' },
  minW: `${ PANE_GAP }px`,
  mx: 0,
};

// Below lg the side bar is a drawer positioned over the code pane, so its panel must not take a place in the row
const SIDE_BAR_PANEL_PROPS: Omit<Splitter.PanelProps, 'id'> = {
  display: { base: 'contents', lg: 'block' },
};

interface Props {
  readonly codePane: React.ReactNode;
  readonly sideBar: React.ReactNode;
}

const CodeEditorSplitLayout = ({ codePane, sideBar }: Props) => {
  const split = useResizableSideBar();

  return (
    <CodeEditorResizableSplit
      split={ split }
      start={ codePane }
      end={ sideBar }
      resizeTriggerProps={ RESIZE_TRIGGER_PROPS }
      endPanelProps={ SIDE_BAR_PANEL_PROPS }
    />
  );
};

export default CodeEditorSplitLayout;
