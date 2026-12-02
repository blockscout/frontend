// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import React from 'react';

import type { PanelBounds } from './panel-size';

type PanelIds = readonly [ start: string, end: string ];

// The stored value sizes the end panel, in the unit storage keeps it in. Pass stable functions: a new one
// re-measures the root or recomputes the layout.
export interface ResizableSplitModel extends Required<Pick<Splitter.RootProps, 'orientation'>> {
  readonly panelIds: PanelIds;
  readonly measureContainer: (node: HTMLElement) => number | undefined;
  readonly getEndPanelBounds: (containerSize: number) => PanelBounds;
  readonly toEndPanelSize: (value: number, containerSize: number) => number;
  readonly fromEndPanelSize: (endPanelSize: number, containerSize: number) => number;
  readonly readStoredValue: () => number;
  readonly writeStoredValue: (value: number) => void;
}

export interface ResizableSplit extends Required<Pick<Splitter.RootProps, 'orientation' | 'panels' | 'onResize' | 'onResizeEnd'>> {
  readonly panelIds: PanelIds;
  readonly rootRef: React.RefCallback<HTMLDivElement>;
  readonly size: Array<number> | undefined;
}

export function useResizableSplit({
  orientation,
  panelIds,
  measureContainer,
  getEndPanelBounds,
  toEndPanelSize,
  fromEndPanelSize,
  readStoredValue,
  writeStoredValue,
}: ResizableSplitModel): ResizableSplit {
  const [ value, setValue ] = React.useState(readStoredValue);
  const valueRef = React.useRef(value);
  const [ containerSize, setContainerSize ] = React.useState(0);

  const rootRef = React.useCallback((node: HTMLDivElement) => {
    const measure = () => {
      const nextContainerSize = measureContainer(node);
      nextContainerSize !== undefined && setContainerSize(nextContainerSize);
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ measureContainer ]);

  const panels = React.useMemo(() => {
    const [ startId, endId ] = panelIds;

    if (containerSize === 0) {
      return [ { id: startId }, { id: endId } ];
    }

    const { minSize, maxSize } = getEndPanelBounds(containerSize);
    return [ { id: startId }, { id: endId, minSize, maxSize } ];
  }, [ containerSize, getEndPanelBounds, panelIds ]);

  const size = React.useMemo(() => {
    if (containerSize === 0) {
      return undefined;
    }

    const endPanelSize = toEndPanelSize(value, containerSize);
    return [ 100 - endPanelSize, endPanelSize ];
  }, [ containerSize, toEndPanelSize, value ]);

  const onResize = React.useCallback(({ size: [ , endPanelSize ] }: Splitter.ResizeDetails) => {
    const nextValue = fromEndPanelSize(endPanelSize, containerSize);
    valueRef.current = nextValue;
    setValue(nextValue);
  }, [ containerSize, fromEndPanelSize ]);

  // Not the event's size: on a click with no drag, or an arrow key at a bound, the splitter reports the size of
  // the previous drag, a percentage of a container size that may have changed since.
  const onResizeEnd = React.useCallback(() => {
    writeStoredValue(valueRef.current);
  }, [ writeStoredValue ]);

  return React.useMemo(() => ({
    orientation,
    panelIds,
    rootRef,
    panels,
    size,
    onResize,
    onResizeEnd,
  }), [ orientation, panelIds, rootRef, panels, size, onResize, onResizeEnd ]);
}
