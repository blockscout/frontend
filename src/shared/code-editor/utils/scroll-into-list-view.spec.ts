// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { afterEach, expect, it } from 'vitest';

import { scrollIntoListView } from './scroll-into-list-view';

interface Layout {
  readonly rowTop: number;
  readonly scrollTop: number;
}

function mountRow({ rowTop, scrollTop }: Layout): { row: HTMLElement; list: HTMLElement } {
  const list = document.createElement('div');
  const row = document.createElement('div');

  list.scrollTop = scrollTop;
  list.getBoundingClientRect = () => new DOMRect(0, 100, 300, 200);
  row.getBoundingClientRect = () => new DOMRect(0, rowTop, 300, 22);

  list.append(row);
  document.body.append(list);

  return { row, list };
}

afterEach(() => {
  document.body.replaceChildren();
});

it('scrolls down until a row cut at the list bottom is fully visible', () => {
  const { row, list } = mountRow({ rowTop: 290, scrollTop: 40 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(52);
});

it('scrolls up until a row cut at the list top is fully visible', () => {
  const { row, list } = mountRow({ rowTop: 60, scrollTop: 300 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(260);
});

it('leaves the list where it is when the row is already fully visible', () => {
  const { row, list } = mountRow({ rowTop: 150, scrollTop: 300 });

  scrollIntoListView(row, list);

  expect(list.scrollTop).toBe(300);
});
