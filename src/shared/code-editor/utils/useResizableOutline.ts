// SPDX-License-Identifier: LicenseRef-Blockscout

import { identity } from 'es-toolkit';
import React from 'react';

import { readOutlineSize, writeOutlineSize } from './layout-storage';
import { getOutlineBounds, getOutlineSize } from './outline-size';
import type { ResizableSplit, ResizableSplitModel } from './useResizableSplit';
import { useResizableSplit } from './useResizableSplit';

const PANEL_IDS: ResizableSplitModel['panelIds'] = [ 'files', 'outline' ];

// The Explorer tab is hidden while the Search tab is open; its zero height is not a size to lay out against.
function measureVisibleHeight(node: HTMLElement): number | undefined {
  const { height } = node.getBoundingClientRect();
  return height > 0 ? height : undefined;
}

export function useResizableOutline(isExpanded: boolean): ResizableSplit {
  const model = React.useMemo<ResizableSplitModel>(() => ({
    orientation: 'vertical',
    panelIds: PANEL_IDS,
    measureContainer: measureVisibleHeight,
    getEndPanelBounds: (containerHeight) => getOutlineBounds(containerHeight, isExpanded),
    toEndPanelSize: (size, containerHeight) => getOutlineSize(size, containerHeight, isExpanded),
    fromEndPanelSize: identity,
    readStoredValue: readOutlineSize,
    writeStoredValue: writeOutlineSize,
  }), [ isExpanded ]);

  return useResizableSplit(model);
}
