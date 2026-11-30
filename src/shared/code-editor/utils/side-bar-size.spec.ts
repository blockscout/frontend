// SPDX-License-Identifier: LicenseRef-Blockscout

import { describe, expect, it } from 'vitest';

import { getSideBarBounds, getSideBarSize, getSideBarWidth } from './side-bar-size';

describe('side bar bounds', () => {
  it('turns the 200px minimum into a share of the container and caps the side bar at half of it', () => {
    expect(getSideBarBounds(1000)).toEqual({ minSize: 20, maxSize: 50 });
    expect(getSideBarBounds(1600)).toEqual({ minSize: 12.5, maxSize: 50 });
  });

  it('lets half of the container win over the minimum in a container narrower than 400px', () => {
    expect(getSideBarBounds(300)).toEqual({ minSize: 50, maxSize: 50 });
  });
});

describe('side bar size', () => {
  it('converts a width within the bounds to its share of the container', () => {
    expect(getSideBarSize(300, 1200)).toBe(25);
  });

  it('raises a width below 200px to the minimum', () => {
    expect(getSideBarSize(100, 1000)).toBe(20);
  });

  it('lowers a width over half of the container to half', () => {
    expect(getSideBarSize(800, 1000)).toBe(50);
  });

  it('keeps the side bar width in pixels when the container changes', () => {
    expect(getSideBarSize(300, 1000)).toBe(30);
    expect(getSideBarSize(300, 1500)).toBe(20);
  });
});

describe('side bar width', () => {
  it('converts a share of the container back to pixels', () => {
    expect(getSideBarWidth(25, 1200)).toBe(300);
  });
});
