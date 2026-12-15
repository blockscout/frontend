// SPDX-License-Identifier: LicenseRef-Blockscout

export interface PanelBounds {
  readonly minSize: number;
  readonly maxSize: number;
}

export function toPercentage(length: number, containerLength: number): number {
  return length * 100 / containerLength;
}
