// SPDX-License-Identifier: LicenseRef-Blockscout

import { clamp } from 'es-toolkit';

export const OUTLINE_DEFAULT_SIZE = 40;
const OUTLINE_HEADER_HEIGHT = 22;
// Three 22px rows: the outline header with two entries under it, or three rows of the file list
const REGION_MIN_HEIGHT = 66;

export interface OutlineBounds {
  readonly minSize: number;
  readonly maxSize: number;
}

export function getOutlineBounds(containerHeight: number, isExpanded: boolean): OutlineBounds {
  if (!isExpanded) {
    const headerSize = toPercentage(OUTLINE_HEADER_HEIGHT, containerHeight);
    return { minSize: headerSize, maxSize: headerSize };
  }

  const regionMinSize = Math.min(toPercentage(REGION_MIN_HEIGHT, containerHeight), 50);
  return { minSize: regionMinSize, maxSize: 100 - regionMinSize };
}

export function getOutlineSize(size: number, containerHeight: number, isExpanded: boolean): number {
  const { minSize, maxSize } = getOutlineBounds(containerHeight, isExpanded);
  return clamp(size, minSize, maxSize);
}

function toPercentage(height: number, containerHeight: number): number {
  return height * 100 / containerHeight;
}
