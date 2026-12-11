// SPDX-License-Identifier: LicenseRef-Blockscout
// @vitest-environment jsdom

import React from 'react';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import DataList from './DataList';

afterEach(cleanup);

const actionBar = <input aria-label="Filter"/>;

function renderList(itemsNum: number) {
  return (
    <DataList
      isError={ false }
      itemsNum={ itemsNum }
      emptyText="Nothing here."
      actionBar={ actionBar }
      showActionBarIfEmpty
    >
      <div>Rows</div>
    </DataList>
  );
}

describe('DataList', () => {
  it('keeps the action bar mounted when an empty list gets items', () => {
    const { rerender } = render(renderList(0));
    const filterBefore = screen.getByRole('textbox', { name: 'Filter' });

    rerender(renderList(3));

    expect(screen.getByText('Rows')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Filter' })).toBe(filterBefore);
  });

  it('keeps the action bar mounted when a list with items becomes empty', () => {
    const { rerender } = render(renderList(3));
    const filterBefore = screen.getByRole('textbox', { name: 'Filter' });

    rerender(renderList(0));

    expect(screen.getByText('Nothing here.')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Filter' })).toBe(filterBefore);
  });
});
