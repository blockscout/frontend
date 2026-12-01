// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import React from 'react';

import { readOutlineSize, writeOutlineSize } from './layout-storage';
import { getOutlineBounds, getOutlineSize } from './outline-size';

export const FILES_PANEL_ID = 'files';
export const OUTLINE_PANEL_ID = 'outline';

const UNMEASURED_PANELS: Array<Splitter.PanelData> = [ { id: FILES_PANEL_ID }, { id: OUTLINE_PANEL_ID } ];

interface ResizableOutline extends Required<Pick<Splitter.RootProps, 'panels' | 'onResize' | 'onResizeEnd'>> {
  readonly rootRef: React.RefCallback<HTMLDivElement>;
  readonly size: Array<number> | undefined;
}

export function useResizableOutline(isExpanded: boolean): ResizableOutline {
  const [ outlineSize, setOutlineSize ] = React.useState(readOutlineSize);
  const [ containerHeight, setContainerHeight ] = React.useState(0);

  const rootRef = React.useCallback((node: HTMLDivElement) => {
    // The Explorer tab is hidden while the Search tab is open; its zero height is not a size to lay out against.
    const measure = () => {
      const { height } = node.getBoundingClientRect();
      height > 0 && setContainerHeight(height);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const panels = React.useMemo(() => {
    if (containerHeight === 0) {
      return UNMEASURED_PANELS;
    }

    const { minSize, maxSize } = getOutlineBounds(containerHeight, isExpanded);
    return [ { id: FILES_PANEL_ID }, { id: OUTLINE_PANEL_ID, minSize, maxSize } ];
  }, [ containerHeight, isExpanded ]);

  const size = React.useMemo(() => {
    if (containerHeight === 0) {
      return undefined;
    }

    const visibleOutlineSize = getOutlineSize(outlineSize, containerHeight, isExpanded);
    return [ 100 - visibleOutlineSize, visibleOutlineSize ];
  }, [ containerHeight, isExpanded, outlineSize ]);

  const onResize = React.useCallback(({ size: [ , nextOutlineSize ] }: Splitter.ResizeDetails) => {
    setOutlineSize(nextOutlineSize);
  }, []);

  const onResizeEnd = React.useCallback(({ size: [ , nextOutlineSize ] }: Splitter.ResizeEndDetails) => {
    writeOutlineSize(nextOutlineSize);
  }, []);

  return React.useMemo(() => ({
    rootRef,
    panels,
    size,
    onResize,
    onResizeEnd,
  }), [ rootRef, panels, size, onResize, onResizeEnd ]);
}
