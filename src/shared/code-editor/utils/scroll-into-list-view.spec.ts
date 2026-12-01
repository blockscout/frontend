// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { afterEach, expect, it } from 'vitest';

import { scrollIntoListView } from './scroll-into-list-view';

interface Layout {
  readonly rowTop: number;
  readonly rowHeight: number;
  readonly scrollTop: number;
}

function mountRow({ rowTop, rowHeight, scrollTop }: Layout): { row: HTMLElement; list: HTMLElement } {
  const list = document.createElement('div');
  const row = document.createElement('div');

  list.scrollTop = scrollTop;
  list.getBoundingClientRect = () => new DOMRect(0, 100, 300, 200);
  row.getBoundingClientRect = () => new DOMRect(0, rowTop, 300, rowHeight);

  list.append(row);
  document.body.append(list);

  return { row, list };
}

afterEach(() => {
  document.body.replaceChildren();
});

it('scrolls down until a row cut at the list bottom is fully visible', () => {
  const { row, list } = mountRow({ rowTop: 290, rowHeight: 22, scrollTop: 40 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(52);
});

it('scrolls up until a row cut at the list top is fully visible', () => {
  const { row, list } = mountRow({ rowTop: 60, rowHeight: 22, scrollTop: 300 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(260);
});

it('leaves the list where it is when the row is already fully visible', () => {
  const { row, list } = mountRow({ rowTop: 150, rowHeight: 22, scrollTop: 300 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(300);
});

it('scrolls down to the bottom of a row taller than the list whose top is at the list top', () => {
  const { row, list } = mountRow({ rowTop: 100, rowHeight: 250, scrollTop: 0 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(50);
});
