// SPDX-License-Identifier: LicenseRef-Blockscout
// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  readOutlineExpanded,
  readOutlineSize,
  readSideBarWidth,
  writeOutlineExpanded,
  writeOutlineSize,
  writeSideBarWidth,
} from './layout-storage';

const KEY = 'code_editor_side_bar_width';
const OUTLINE_SIZE_KEY = 'code_editor_outline_size';
const OUTLINE_EXPANDED_KEY = 'code_editor_outline_expanded';

function refuseStorageWrites(): void {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('quota', 'QuotaExceededError');
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  // a write that storage accepts drops the session copy kept for a refused one
  writeSideBarWidth(1);
  writeOutlineSize(1);
  writeOutlineExpanded(true);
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
    refuseStorageWrites();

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

describe('outline size storage', () => {
  it('reads the default share of the side bar when nothing is stored', () => {
    expect(readOutlineSize()).toBe(40);
  });

  it('reads back a written size, rounded to a tenth of a percent', () => {
    writeOutlineSize(33.333);

    expect(readOutlineSize()).toBe(33.3);
    expect(window.localStorage.getItem(OUTLINE_SIZE_KEY)).toBe('33.3');
  });

  it.each([ 'tall', '0', '-10', '100', 'Infinity' ])('reads the default size over a stored value of %s', (value) => {
    window.localStorage.setItem(OUTLINE_SIZE_KEY, value);

    expect(readOutlineSize()).toBe(40);
  });

  it('keeps the size for the session when storage refuses the write', () => {
    refuseStorageWrites();

    writeOutlineSize(25);

    expect(readOutlineSize()).toBe(25);
  });
});

describe('outline collapsed state storage', () => {
  it('reads the section as expanded when nothing is stored', () => {
    expect(readOutlineExpanded()).toBe(true);
  });

  it('reads back a collapsed section, and an expanded one after it', () => {
    writeOutlineExpanded(false);

    expect(readOutlineExpanded()).toBe(false);

    writeOutlineExpanded(true);

    expect(readOutlineExpanded()).toBe(true);
  });

  it('reads the section as expanded over a stored value it does not know', () => {
    window.localStorage.setItem(OUTLINE_EXPANDED_KEY, 'no');

    expect(readOutlineExpanded()).toBe(true);
  });

  it('keeps the collapsed state for the session when storage refuses the write', () => {
    refuseStorageWrites();

    writeOutlineExpanded(false);

    expect(readOutlineExpanded()).toBe(false);
  });

  it('reads the section as expanded when storage access throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });

    expect(readOutlineExpanded()).toBe(true);
  });
});
