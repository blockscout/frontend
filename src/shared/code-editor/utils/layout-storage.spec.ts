// SPDX-License-Identifier: LicenseRef-Blockscout
// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';

import { readSideBarWidth, writeSideBarWidth } from './layout-storage';

const KEY = 'code_editor_side_bar_width';

afterEach(() => {
  vi.restoreAllMocks();
  // a write that storage accepts drops the session copy kept for a refused one
  writeSideBarWidth(1);
  window.localStorage.clear();
});

describe('side bar width storage', () => {
  it('reads the default width when nothing is stored', () => {
    expect(readSideBarWidth()).toBe(300);
  });

  it('reads back a written width, rounded to whole pixels', () => {
    writeSideBarWidth(412.6);

    expect(readSideBarWidth()).toBe(413);
    expect(window.localStorage.getItem(KEY)).toBe('413');
  });

  it.each([ 'wide', '0', '-120', 'Infinity' ])('reads the default width over a stored value of %s', (value) => {
    window.localStorage.setItem(KEY, value);

    expect(readSideBarWidth()).toBe(300);
  });

  it('keeps the width for the session when storage refuses the write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });

    writeSideBarWidth(420);

    expect(readSideBarWidth()).toBe(420);
  });

  it('reads the default width when storage access throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });

    expect(readSideBarWidth()).toBe(300);
  });

  it('returns to storage once a write succeeds again', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    writeSideBarWidth(420);
    setItem.mockRestore();

    writeSideBarWidth(360);
    window.localStorage.setItem(KEY, '380');

    expect(readSideBarWidth()).toBe(380);
  });
});
