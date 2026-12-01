// SPDX-License-Identifier: LicenseRef-Blockscout

import { describe, expect, it } from 'vitest';

import { getOutlineBounds, getOutlineSize } from './outline-size';

describe('outline bounds', () => {
  it('keeps room for the header and two entries in the outline, and as much for the file list, while the section is expanded', () => {
    expect(getOutlineBounds(720, true)).toEqual({ minSize: 10, maxSize: 90 });
  });

  it('splits the height in half when it cannot hold the minimum for each region', () => {
    expect(getOutlineBounds(100, true)).toEqual({ minSize: 50, maxSize: 50 });
  });

  it('holds a collapsed section at the height of its header', () => {
    expect(getOutlineBounds(560, false)).toEqual({ minSize: 5, maxSize: 5 });
  });
});

describe('outline size', () => {
  it('keeps a size within the bounds', () => {
    expect(getOutlineSize(40, 720, true)).toBe(40);
  });

  it('raises a size below the minimum region to the minimum', () => {
    expect(getOutlineSize(5, 720, true)).toBe(10);
  });

  it('lowers a size that leaves the file list less than the minimum region', () => {
    expect(getOutlineSize(95, 720, true)).toBe(90);
  });

  it('gives a collapsed section the height of its header, whatever its saved size', () => {
    expect(getOutlineSize(40, 560, false)).toBe(5);
  });
});
