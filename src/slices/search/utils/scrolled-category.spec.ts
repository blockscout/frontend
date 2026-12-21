import { describe, expect, it } from 'vitest';

import { getScrolledCategoryId } from './scrolled-category';

const TOP_LIMIT = 100;

describe('getScrolledCategoryId', () => {
  it('picks the last category once its title reaches the limit', () => {
    expect(getScrolledCategoryId([
      { id: 'token', top: -300 },
      { id: 'address', top: -100 },
      { id: 'block', top: 100 },
    ], TOP_LIMIT)).toBe('block');
  });

  it('picks the category whose title has passed the limit while the next one has not', () => {
    expect(getScrolledCategoryId([
      { id: 'token', top: -300 },
      { id: 'address', top: 50 },
      { id: 'block', top: 400 },
    ], TOP_LIMIT)).toBe('address');
  });

  it('picks the category whose title sits exactly on the limit over the one above it', () => {
    expect(getScrolledCategoryId([
      { id: 'token', top: -300 },
      { id: 'address', top: TOP_LIMIT },
      { id: 'block', top: 400 },
    ], TOP_LIMIT)).toBe('address');
  });

  it('picks nothing while every title is below the limit', () => {
    expect(getScrolledCategoryId([
      { id: 'token', top: 150 },
      { id: 'address', top: 400 },
    ], TOP_LIMIT)).toBeUndefined();
  });

  it('picks nothing when there are no categories', () => {
    expect(getScrolledCategoryId([], TOP_LIMIT)).toBeUndefined();
  });

  it('picks nothing when the matched title carries no id', () => {
    expect(getScrolledCategoryId([
      { id: null, top: 50 },
      { id: 'address', top: 400 },
    ], TOP_LIMIT)).toBeUndefined();
  });

  it('skips a title without a position', () => {
    expect(getScrolledCategoryId([
      { id: 'token', top: Number.NaN },
      { id: 'address', top: 50 },
      { id: 'block', top: 400 },
    ], TOP_LIMIT)).toBe('address');
  });
});
