// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import { afterEach, expect, it } from 'vitest';

import { scrollIntoRowView } from './scroll-into-row-view';

interface Layout {
  readonly tabLeft: number;
  readonly tabWidth: number;
  readonly scrollLeft: number;
}

function mountTab({ tabLeft, tabWidth, scrollLeft }: Layout): { tab: HTMLElement; row: HTMLElement } {
  const row = document.createElement('div');
  const tab = document.createElement('div');

  row.scrollLeft = scrollLeft;
  row.getBoundingClientRect = () => new DOMRect(100, 0, 400, 35);
  tab.getBoundingClientRect = () => new DOMRect(tabLeft, 0, tabWidth, 35);

  row.append(tab);
  document.body.append(row);

  return { tab, row };
}

afterEach(() => {
  document.body.replaceChildren();
});

it('scrolls forward until a tab cut at the row end is fully visible', () => {
  const { tab, row } = mountTab({ tabLeft: 450, tabWidth: 120, scrollLeft: 30 });

  scrollIntoRowView(tab, row);

  expect(row.scrollLeft).toBe(100);
});

it('scrolls back until a tab cut at the row start is fully visible', () => {
  const { tab, row } = mountTab({ tabLeft: 40, tabWidth: 120, scrollLeft: 300 });

  scrollIntoRowView(tab, row);

  expect(row.scrollLeft).toBe(240);
});

it('leaves the row where it is when the tab is already fully visible', () => {
  const { tab, row } = mountTab({ tabLeft: 200, tabWidth: 120, scrollLeft: 300 });

  scrollIntoRowView(tab, row);

  expect(row.scrollLeft).toBe(300);
});

it('aligns a tab wider than the row with the row start', () => {
  const { tab, row } = mountTab({ tabLeft: 300, tabWidth: 600, scrollLeft: 50 });

  scrollIntoRowView(tab, row);

  expect(row.scrollLeft).toBe(250);
});
