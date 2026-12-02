// SPDX-License-Identifier: LicenseRef-Blockscout

import { readSideBarWidth, writeSideBarWidth } from './layout-storage';
import { PANE_GAP, getSideBarBounds, getSideBarSize, getSideBarWidth } from './side-bar-size';
import type { ResizableSplit, ResizableSplitModel } from './useResizableSplit';
import { useResizableSplit } from './useResizableSplit';

const SIDE_BAR_SPLIT: ResizableSplitModel = {
  orientation: 'horizontal',
  panelIds: [ 'code-pane', 'side-bar' ],
  // The panel sizes are percentages of the width the panels share, which leaves out the gap between them
  measureContainer: (node) => Math.max(node.getBoundingClientRect().width - PANE_GAP, 0),
  getEndPanelBounds: getSideBarBounds,
  toEndPanelSize: getSideBarSize,
  fromEndPanelSize: getSideBarWidth,
  readStoredValue: readSideBarWidth,
  writeStoredValue: writeSideBarWidth,
};

export function useResizableSideBar(): ResizableSplit {
  return useResizableSplit(SIDE_BAR_SPLIT);
}
