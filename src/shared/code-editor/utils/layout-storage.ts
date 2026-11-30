// SPDX-License-Identifier: LicenseRef-Blockscout

import { SIDE_BAR_DEFAULT_WIDTH } from './side-bar-size';

const SIDE_BAR_WIDTH_KEY = 'code_editor_side_bar_width';

// Safari private mode and storage-disabled browsers throw on access or on write;
// the session then keeps its values here instead
const memoryStore = new Map<string, string>();

function readItem(key: string): string | null {
  const memoryValue = memoryStore.get(key);
  if (memoryValue !== undefined) {
    return memoryValue;
  }

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
    memoryStore.delete(key);
  } catch {
    memoryStore.set(key, value);
  }
}

export function readSideBarWidth(): number {
  const width = Number(readItem(SIDE_BAR_WIDTH_KEY));
  return Number.isFinite(width) && width > 0 ? width : SIDE_BAR_DEFAULT_WIDTH;
}

export function writeSideBarWidth(width: number): void {
  writeItem(SIDE_BAR_WIDTH_KEY, String(Math.round(width)));
}
