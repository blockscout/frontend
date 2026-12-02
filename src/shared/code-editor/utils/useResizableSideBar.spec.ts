// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Splitter } from '@chakra-ui/react';
import type React from 'react';

import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from 'vitest/lib';

import { readSideBarWidth, writeSideBarWidth } from './layout-storage';
import { useResizableSideBar } from './useResizableSideBar';

const RESIZE_TRIGGER_ID = 'code-pane:side-bar';

// The root's width includes the 4px gap between the panes, which the panel sizes leave out
function measureRoot(rootRef: React.RefCallback<HTMLDivElement>, width: number): void {
  const node = document.createElement('div');
  node.getBoundingClientRect = () => new DOMRect(0, 0, width, 600);

  act(() => {
    rootRef(node);
  });
}

function resizeDetails(sideBarSize: number): Splitter.ResizeDetails {
  return { size: [ 100 - sideBarSize, sideBarSize ], resizeTriggerId: RESIZE_TRIGGER_ID, layout: RESIZE_TRIGGER_ID, expandToSizes: {} };
}

function resizeEndDetails(sideBarSize: number): Splitter.ResizeEndDetails {
  return { size: [ 100 - sideBarSize, sideBarSize ], resizeTriggerId: RESIZE_TRIGGER_ID };
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('useResizableSideBar', () => {
  it('leaves the panels unbounded and the size to the splitter until the root is measured', () => {
    const { result } = renderHook(() => useResizableSideBar());

    expect(result.current.panels).toEqual([ { id: 'code-pane' }, { id: 'side-bar' } ]);
    expect(result.current.size).toBeUndefined();
  });

  it('bounds the side bar between 200px and half of the width the panes share', () => {
    const { result } = renderHook(() => useResizableSideBar());

    measureRoot(result.current.rootRef, 1004);

    expect(result.current.panels).toEqual([ { id: 'code-pane' }, { id: 'side-bar', minSize: 20, maxSize: 50 } ]);
    expect(result.current.size).toEqual([ 70, 30 ]);
  });

  it('follows a drag and saves the width it ends at', () => {
    const { result } = renderHook(() => useResizableSideBar());
    measureRoot(result.current.rootRef, 1004);

    act(() => result.current.onResize(resizeDetails(40)));
    expect(result.current.size).toEqual([ 60, 40 ]);

    act(() => result.current.onResizeEnd(resizeEndDetails(40)));
    expect(readSideBarWidth()).toBe(400);
  });

  it('saves the width it opened with when a resize ends with no drag', () => {
    writeSideBarWidth(360);
    const { result } = renderHook(() => useResizableSideBar());
    measureRoot(result.current.rootRef, 1004);

    act(() => result.current.onResizeEnd(resizeEndDetails(50)));

    expect(readSideBarWidth()).toBe(360);
  });

  it('saves the width on screen when a resize ends with the size of a drag made at another container width', () => {
    const { result } = renderHook(() => useResizableSideBar());
    measureRoot(result.current.rootRef, 1004);
    act(() => result.current.onResize(resizeDetails(25)));

    measureRoot(result.current.rootRef, 2004);
    expect(result.current.size).toEqual([ 87.5, 12.5 ]);

    act(() => result.current.onResizeEnd(resizeEndDetails(25)));
    expect(readSideBarWidth()).toBe(250);
  });
});
