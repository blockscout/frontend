// SPDX-License-Identifier: LicenseRef-Blockscout

import { clamp } from 'es-toolkit';

export const SIDE_BAR_DEFAULT_WIDTH = 300;
export const PANE_GAP = 4;
const SIDE_BAR_MIN_WIDTH = 200;
const SIDE_BAR_MAX_SIZE = 50;

export interface SideBarBounds {
  readonly minSize: number;
  readonly maxSize: number;
}

export function getSideBarBounds(containerWidth: number): SideBarBounds {
  return {
    minSize: Math.min(toPercentage(SIDE_BAR_MIN_WIDTH, containerWidth), SIDE_BAR_MAX_SIZE),
    maxSize: SIDE_BAR_MAX_SIZE,
  };
}

export function getSideBarSize(width: number, containerWidth: number): number {
  const { minSize, maxSize } = getSideBarBounds(containerWidth);
  return clamp(toPercentage(width, containerWidth), minSize, maxSize);
}

export function getSideBarWidth(size: number, containerWidth: number): number {
  return size * containerWidth / 100;
}

function toPercentage(width: number, containerWidth: number): number {
  return width * 100 / containerWidth;
}
