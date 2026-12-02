// SPDX-License-Identifier: LicenseRef-Blockscout

export function scrollIntoRowView(element: HTMLElement, row: HTMLElement): void {
  const elementRect = element.getBoundingClientRect();
  const rowRect = row.getBoundingClientRect();
  const overflowStart = rowRect.left - elementRect.left;
  const overflowEnd = elementRect.right - rowRect.right;

  // Stryker disable next-line EqualityOperator: at a zero start overflow, or a tab as wide as the row, both branches reach the same scroll position
  if (overflowStart > 0 || elementRect.width > rowRect.width) {
    row.scrollLeft -= overflowStart;
    return;
  }

  // Stryker disable next-line EqualityOperator: at a zero end overflow the branch scrolls by 0
  if (overflowEnd > 0) {
    row.scrollLeft += overflowEnd;
  }
}
