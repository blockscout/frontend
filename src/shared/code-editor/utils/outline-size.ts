// SPDX-License-Identifier: LicenseRef-Blockscout

import { clamp } from 'es-toolkit';

import type { PanelBounds } from './panel-size';
import { toPercentage } from './panel-size';

export const OUTLINE_DEFAULT_SIZE = 40;
export const OUTLINE_HEADER_HEIGHT = 28;
export const OUTLINE_ROW_HEIGHT = 22;

export function getOutlineBounds(containerHeight: number, isExpanded: boolean): PanelBounds {
  if (!isExpanded) {
    const headerSize = toPercentage(OUTLINE_HEADER_HEIGHT, containerHeight);
    return { minSize: headerSize, maxSize: headerSize };
  }

  // The outline header with two entries under it; the file list gets the same minimum
  const regionMinHeight = OUTLINE_HEADER_HEIGHT + 2 * OUTLINE_ROW_HEIGHT;
  const regionMinSize = Math.min(toPercentage(regionMinHeight, containerHeight), 50);
  return { minSize: regionMinSize, maxSize: 100 - regionMinSize };
}

export function getOutlineSize(size: number, containerHeight: number, isExpanded: boolean): number {
  const { minSize, maxSize } = getOutlineBounds(containerHeight, isExpanded);
  return clamp(size, minSize, maxSize);
}
