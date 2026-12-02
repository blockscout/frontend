// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, renderHook } from 'vitest/lib';

import { useFullPageMode } from './useFullPageMode';

const pressEscape = (target: EventTarget = document): void => {
  act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
};

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = '';
});

describe('useFullPageMode', () => {
  it('enters and leaves the mode on toggle', () => {
    const { result } = renderHook(() => useFullPageMode(true));
    expect(result.current.isFullPage).toBe(false);

    act(() => result.current.toggleFullPage());
    expect(result.current.isFullPage).toBe(true);

    act(() => result.current.toggleFullPage());
    expect(result.current.isFullPage).toBe(false);
  });

  it('locks the page scroll in the mode and restores the previous value on leave', () => {
    document.documentElement.style.overflow = 'auto';
    const { result } = renderHook(() => useFullPageMode(true));

    act(() => result.current.toggleFullPage());
    expect(document.documentElement.style.overflow).toBe('hidden');

    act(() => result.current.toggleFullPage());
    expect(document.documentElement.style.overflow).toBe('auto');
  });

  it('releases the page scroll on unmount', () => {
    const { result, unmount } = renderHook(() => useFullPageMode(true));

    act(() => result.current.toggleFullPage());
    unmount();

    expect(document.documentElement.style.overflow).toBe('');
  });

  it('leaves the mode on Escape', () => {
    const { result } = renderHook(() => useFullPageMode(true));
    act(() => result.current.toggleFullPage());

    pressEscape(document.body);

    expect(result.current.isFullPage).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('stays in the mode on a key other than Escape', () => {
    const { result } = renderHook(() => useFullPageMode(true));
    act(() => result.current.toggleFullPage());

    act(() => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    expect(result.current.isFullPage).toBe(true);
  });

  it('stays in the mode when another handler stops the Escape on its way to the document', () => {
    const widget = document.createElement('div');
    widget.addEventListener('keydown', (event) => event.stopPropagation());
    document.body.append(widget);

    const { result } = renderHook(() => useFullPageMode(true));
    act(() => result.current.toggleFullPage());

    pressEscape(widget);
    expect(result.current.isFullPage).toBe(true);

    widget.remove();
  });

  it('leaves the mode on an Escape whose default another handler prevented but let through', () => {
    const { result } = renderHook(() => useFullPageMode(true));
    act(() => result.current.toggleFullPage());

    act(() => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      event.preventDefault();
      document.dispatchEvent(event);
    });

    expect(result.current.isFullPage).toBe(false);
  });

  it('leaves the mode when unavailable and stays out of it once available again', () => {
    const { result, rerender } = renderHook(({ isAvailable }) => useFullPageMode(isAvailable), { initialProps: { isAvailable: true } });
    act(() => result.current.toggleFullPage());

    rerender({ isAvailable: false });
    expect(result.current.isFullPage).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');

    rerender({ isAvailable: true });
    expect(result.current.isFullPage).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('enters the mode on the first toggle after a return to availability', () => {
    const { result, rerender } = renderHook(({ isAvailable }) => useFullPageMode(isAvailable), { initialProps: { isAvailable: true } });
    act(() => result.current.toggleFullPage());
    rerender({ isAvailable: false });
    rerender({ isAvailable: true });

    act(() => result.current.toggleFullPage());

    expect(result.current.isFullPage).toBe(true);
  });

  it('does not enter the mode on a toggle while unavailable', () => {
    const { result, rerender } = renderHook(({ isAvailable }) => useFullPageMode(isAvailable), { initialProps: { isAvailable: false } });

    act(() => result.current.toggleFullPage());
    expect(result.current.isFullPage).toBe(false);

    rerender({ isAvailable: true });
    expect(result.current.isFullPage).toBe(false);
  });
});
