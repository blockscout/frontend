// SPDX-License-Identifier: LicenseRef-Blockscout

import { clamp } from 'es-toolkit';

import type { PanelBounds } from './panel-size';
import { toPercentage } from './panel-size';

export const SIDE_BAR_DEFAULT_WIDTH = 300;
export const PANE_GAP = 4;
const SIDE_BAR_MIN_WIDTH = 200;
const SIDE_BAR_MAX_SIZE = 50;

export function getSideBarBounds(containerWidth: number): PanelBounds {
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
