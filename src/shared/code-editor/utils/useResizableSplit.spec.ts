// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import type React from 'react';

import { afterEach, describe, expect, it } from 'vitest';
import type { RenderHookResult } from 'vitest/lib';
import { act, cleanup, renderHook } from 'vitest/lib';

import type { ResizableSplit, ResizableSplitModel } from './useResizableSplit';
import { useResizableSplit } from './useResizableSplit';

const RESIZE_TRIGGER_ID = 'start:end';

interface SplitStorage {
  value: number;
}

function createModel(storage: SplitStorage): ResizableSplitModel {
  return {
    orientation: 'horizontal',
    panelIds: [ 'start', 'end' ],
    measureContainer: (node) => node.getBoundingClientRect().width || undefined,
    getEndPanelBounds: () => ({ minSize: 10, maxSize: 50 }),
    toEndPanelSize: (width, containerWidth) => width * 100 / containerWidth,
    fromEndPanelSize: (size, containerWidth) => size * containerWidth / 100,
    readStoredValue: () => storage.value,
    writeStoredValue: (value) => {
      storage.value = value;
    },
  };
}

function renderSplit(storage: SplitStorage): RenderHookResult<ResizableSplit, unknown> {
  const model = createModel(storage);
  return renderHook(() => useResizableSplit(model));
}

function measureRoot(rootRef: React.RefCallback<HTMLDivElement>, width: number): void {
  const node = document.createElement('div');
  node.getBoundingClientRect = () => new DOMRect(0, 0, width, 600);

  act(() => {
    rootRef(node);
  });
}

function resizeDetails(endPanelSize: number): Splitter.ResizeDetails {
  return { size: [ 100 - endPanelSize, endPanelSize ], resizeTriggerId: RESIZE_TRIGGER_ID, layout: RESIZE_TRIGGER_ID, expandToSizes: {} };
}

function resizeEndDetails(endPanelSize: number): Splitter.ResizeEndDetails {
  return { size: [ 100 - endPanelSize, endPanelSize ], resizeTriggerId: RESIZE_TRIGGER_ID };
}

afterEach(() => {
  cleanup();
});

describe('useResizableSplit', () => {
  it('leaves the panels unbounded and the size to the splitter until the root is measured', () => {
    const { result } = renderSplit({ value: 300 });

    expect(result.current.orientation).toBe('horizontal');
    expect(result.current.panelIds).toEqual([ 'start', 'end' ]);
    expect(result.current.panels).toEqual([ { id: 'start' }, { id: 'end' } ]);
    expect(result.current.size).toBeUndefined();
  });

  it('bounds the end panel and sizes it from the stored value once the root is measured', () => {
    const { result } = renderSplit({ value: 300 });

    measureRoot(result.current.rootRef, 1000);

    expect(result.current.panels).toEqual([ { id: 'start' }, { id: 'end', minSize: 10, maxSize: 50 } ]);
    expect(result.current.size).toEqual([ 70, 30 ]);
  });

  it('keeps laying out against the last container size when a measure is skipped', () => {
    const { result } = renderSplit({ value: 300 });
    measureRoot(result.current.rootRef, 1000);

    measureRoot(result.current.rootRef, 0);

    expect(result.current.size).toEqual([ 70, 30 ]);
  });

  it('follows a drag and saves the value it ends at', () => {
    const storage = { value: 300 };
    const { result } = renderSplit(storage);
    measureRoot(result.current.rootRef, 1000);

    act(() => result.current.onResize(resizeDetails(40)));
    expect(result.current.size).toEqual([ 60, 40 ]);

    act(() => result.current.onResizeEnd(resizeEndDetails(40)));
    expect(storage.value).toBe(400);
  });

  it('saves the value on screen, not the reported size of a drag made at another container size', () => {
    const storage = { value: 300 };
    const { result } = renderSplit(storage);
    measureRoot(result.current.rootRef, 1000);
    act(() => result.current.onResize(resizeDetails(25)));

    measureRoot(result.current.rootRef, 2000);
    act(() => result.current.onResizeEnd(resizeEndDetails(25)));

    expect(storage.value).toBe(250);
  });
});
