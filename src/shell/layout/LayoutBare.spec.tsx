// @vitest-environment jsdom

import Cookies from 'js-cookie';
import React from 'react';

import useIsMounted from 'src/shared/hooks/useIsMounted';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, cleanup, act } from 'vitest/lib';

import LayoutBare from './LayoutBare';

const COLOR_MODE_COOKIE = 'chakra-ui-color-mode';
const COLOR_THEME_COOKIE = 'chakra-ui-color-theme';

function getRootCssVar(name: string): string {
  return window.document.documentElement.style.getPropertyValue(name);
}

// pages render on the client only, so a page crashes once the layout is past its mount gate
const Crash = () => {
  const isMounted = useIsMounted();
  if (isMounted) {
    throw new Error('Page crashed');
  }
  return null;
};

beforeEach(() => {
  // the boundary re-throws the page error to the console; keep the run readable
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  // the layout applies the stored color theme on mount, writing cookies, storage and the root element
  Cookies.remove(COLOR_MODE_COOKIE);
  Cookies.remove(COLOR_THEME_COOKIE);
  window.localStorage.clear();
  window.document.documentElement.className = '';
  window.document.documentElement.removeAttribute('style');
});

describe('bare layout', () => {
  it('renders the page alone in the main landmark, without the app chrome', () => {
    const { container } = render(<LayoutBare><p>Receipt card</p></LayoutBare>);

    expect(screen.getByRole('main').textContent).toBe('Receipt card');
    expect(container.querySelector('header, footer, nav')).toBeNull();
  });

  it('shows the error screen instead of a page that crashed', () => {
    render(<LayoutBare><Crash/></LayoutBare>);

    expect(screen.queryByRole('main')).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to home' })).toBeTruthy();
  });

  describe('color theme', () => {
    beforeEach(() => {
      Cookies.set(COLOR_MODE_COOKIE, 'dark');
      Cookies.set(COLOR_THEME_COOKIE, 'dim');
    });

    it('paints the dark variant the user picked in the explorer', () => {
      render(<LayoutBare><p>Receipt card</p></LayoutBare>);

      expect(getRootCssVar('--chakra-colors-theme-bg-primary-_dark')).toBe('#232B37');
    });

    it('follows a theme picked in another tab', () => {
      render(<LayoutBare><p>Receipt card</p></LayoutBare>);

      act(() => {
        Cookies.set(COLOR_THEME_COOKIE, 'midnight');
        window.dispatchEvent(new StorageEvent('storage', { key: COLOR_THEME_COOKIE, newValue: 'midnight' }));
      });

      expect(getRootCssVar('--chakra-colors-theme-bg-primary-_dark')).toBe('#1B2E48');
    });
  });
});
