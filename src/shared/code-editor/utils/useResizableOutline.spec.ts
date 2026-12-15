// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import type React from 'react';

import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from 'vitest/lib';

import { readOutlineSize, writeOutlineSize } from './layout-storage';
import { useResizableOutline } from './useResizableOutline';

const RESIZE_TRIGGER_ID = 'files:outline';

function measureRoot(rootRef: React.RefCallback<HTMLDivElement>, height: number): void {
  const node = document.createElement('div');
  node.getBoundingClientRect = () => new DOMRect(0, 0, 300, height);

  act(() => {
    rootRef(node);
  });
}

function resizeDetails(outlineSize: number): Splitter.ResizeDetails {
  return { size: [ 100 - outlineSize, outlineSize ], resizeTriggerId: RESIZE_TRIGGER_ID, layout: RESIZE_TRIGGER_ID, expandToSizes: {} };
}

function resizeEndDetails(outlineSize: number): Splitter.ResizeEndDetails {
  return { size: [ 100 - outlineSize, outlineSize ], resizeTriggerId: RESIZE_TRIGGER_ID };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('useResizableOutline', () => {
  it('stacks the file list over the outline', () => {
    const { result } = renderHook(() => useResizableOutline(true));

    expect(result.current.orientation).toBe('vertical');
    expect(result.current.panels).toEqual([ { id: 'files' }, { id: 'outline' } ]);
  });

  it('keeps room for the header and two entries in each region while the outline is expanded', () => {
    const { result } = renderHook(() => useResizableOutline(true));

    measureRoot(result.current.rootRef, 720);

    expect(result.current.panels).toEqual([ { id: 'files' }, { id: 'outline', minSize: 10, maxSize: 90 } ]);
    expect(result.current.size).toEqual([ 60, 40 ]);
  });

  it('holds a collapsed outline at the height of its header and returns to the saved share when expanded', () => {
    const { result, rerender } = renderHook(({ isExpanded }) => useResizableOutline(isExpanded), { initialProps: { isExpanded: false } });
    measureRoot(result.current.rootRef, 560);

    expect(result.current.panels).toEqual([ { id: 'files' }, { id: 'outline', minSize: 5, maxSize: 5 } ]);
    expect(result.current.size).toEqual([ 95, 5 ]);

    rerender({ isExpanded: true });
    expect(result.current.size).toEqual([ 60, 40 ]);
  });

  it('keeps the last height while the Explorer tab is hidden', () => {
    const { result } = renderHook(() => useResizableOutline(true));
    measureRoot(result.current.rootRef, 720);

    measureRoot(result.current.rootRef, 0);

    expect(result.current.panels).toEqual([ { id: 'files' }, { id: 'outline', minSize: 10, maxSize: 90 } ]);
    expect(result.current.size).toEqual([ 60, 40 ]);
  });

  it('follows a drag and saves the share it ends at, whatever the height', () => {
    const { result } = renderHook(() => useResizableOutline(true));
    measureRoot(result.current.rootRef, 720);

    act(() => result.current.onResize(resizeDetails(30)));
    expect(result.current.size).toEqual([ 70, 30 ]);

    measureRoot(result.current.rootRef, 1440);
    expect(result.current.size).toEqual([ 70, 30 ]);

    act(() => result.current.onResizeEnd(resizeEndDetails(30)));
    expect(readOutlineSize()).toBe(30);
  });

  it('saves the share it opened with when a resize ends with no drag', () => {
    writeOutlineSize(25);
    const { result } = renderHook(() => useResizableOutline(true));
    measureRoot(result.current.rootRef, 720);

    act(() => result.current.onResizeEnd(resizeEndDetails(50)));

    expect(readOutlineSize()).toBe(25);
  });
});
