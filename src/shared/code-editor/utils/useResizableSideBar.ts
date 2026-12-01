// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import React from 'react';

import { readSideBarWidth, writeSideBarWidth } from './layout-storage';
import { PANE_GAP, getSideBarBounds, getSideBarSize, getSideBarWidth } from './side-bar-size';

export const CODE_PANE_ID = 'code-pane';
export const SIDE_BAR_ID = 'side-bar';

const UNMEASURED_PANELS: Array<Splitter.PanelData> = [ { id: CODE_PANE_ID }, { id: SIDE_BAR_ID } ];

interface ResizableSideBar extends Required<Pick<Splitter.RootProps, 'panels' | 'onResize' | 'onResizeEnd'>> {
  readonly rootRef: React.RefCallback<HTMLDivElement>;
  readonly size: Array<number> | undefined;
}

export function useResizableSideBar(): ResizableSideBar {
  const [ width, setWidth ] = React.useState(readSideBarWidth);
  const [ containerWidth, setContainerWidth ] = React.useState(0);

  const rootRef = React.useCallback((node: HTMLDivElement) => {
    // The panel sizes are percentages of the width the panels share, which leaves out the gap between them
    const measure = () => setContainerWidth(Math.max(node.getBoundingClientRect().width - PANE_GAP, 0));
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const panels = React.useMemo(() => {
    if (containerWidth === 0) {
      return UNMEASURED_PANELS;
    }

    const { minSize, maxSize } = getSideBarBounds(containerWidth);
    return [ { id: CODE_PANE_ID }, { id: SIDE_BAR_ID, minSize, maxSize } ];
  }, [ containerWidth ]);

  const size = React.useMemo(() => {
    if (containerWidth === 0) {
      return undefined;
    }

    const sideBarSize = getSideBarSize(width, containerWidth);
    return [ 100 - sideBarSize, sideBarSize ];
  }, [ width, containerWidth ]);

  const onResize = React.useCallback(({ size: [ , sideBarSize ] }: Splitter.ResizeDetails) => {
    setWidth(getSideBarWidth(sideBarSize, containerWidth));
  }, [ containerWidth ]);

  const onResizeEnd = React.useCallback(({ size: [ , sideBarSize ] }: Splitter.ResizeEndDetails) => {
    writeSideBarWidth(getSideBarWidth(sideBarSize, containerWidth));
  }, [ containerWidth ]);

  return React.useMemo(() => ({
    rootRef,
    panels,
    size,
    onResize,
    onResizeEnd,
  }), [ rootRef, panels, size, onResize, onResizeEnd ]);
}
