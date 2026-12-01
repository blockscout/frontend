// SPDX-License-Identifier: LicenseRef-Blockscout

export function scrollIntoListView(element: HTMLElement, list: HTMLElement): void {
  const elementRect = element.getBoundingClientRect();
  const listRect = list.getBoundingClientRect();
  const overflowTop = listRect.top - elementRect.top;
  const overflowBottom = elementRect.bottom - listRect.bottom;

  if (overflowTop > 0) {
    list.scrollTop -= overflowTop;
  } else if (overflowBottom > 0) {
    list.scrollTop += overflowBottom;
  }
}
