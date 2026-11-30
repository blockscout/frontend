// SPDX-License-Identifier: LicenseRef-Blockscout

export function scrollIntoRowView(element: HTMLElement, row: HTMLElement): void {
  const elementRect = element.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const overflowStart = rowRect.left - elementRect.left;
  const overflowEnd = elementRect.right - rowRect.right;

  if (overflowStart > 0 || elementRect.width > rowRect.width) {
    row.scrollLeft -= overflowStart;
  } else if (overflowEnd > 0) {
    row.scrollLeft += overflowEnd;
  }
}
