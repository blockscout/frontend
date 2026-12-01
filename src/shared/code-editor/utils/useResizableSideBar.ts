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
  const widthRef = React.useRef(width);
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
    const nextWidth = getSideBarWidth(sideBarSize, containerWidth);
    widthRef.current = nextWidth;
    setWidth(nextWidth);
  }, [ containerWidth ]);

  // Not the event's size: on a click with no drag, or an arrow key at a bound, the splitter reports the size of
  // the previous drag, a percentage of a container width that may have changed since.
  const onResizeEnd = React.useCallback(() => {
    writeSideBarWidth(widthRef.current);
  }, []);

  return React.useMemo(() => ({
    rootRef,
    panels,
    size,
    onResize,
    onResizeEnd,
  }), [ rootRef, panels, size, onResize, onResizeEnd ]);
}
