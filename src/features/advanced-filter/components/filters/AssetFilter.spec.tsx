// @vitest-environment jsdom

import React from 'react';

import { tokenInfo } from 'src/slices/token/mocks/info';

import { PopoverBody, PopoverContent, PopoverRoot } from 'src/toolkit/chakra/popover';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, waitFor } from 'vitest/lib';

import AssetFilter from './AssetFilter';

const BACKEND_DEFAULT_PAGE_SIZE = 50;

const handleFilterChange = (): void => {};

beforeEach(() => {
  fetchMock.resetMocks();
  // The tokens API pages by `items_count` and ignores any other page-size param.
  fetchMock.mockResponse((request) => {
    const itemsCount = Number(new URL(request.url).searchParams.get('items_count')) || BACKEND_DEFAULT_PAGE_SIZE;
    const items = Array.from({ length: itemsCount }, (_, index) => ({
      ...tokenInfo,
      address_hash: `0x${ (index + 1).toString(16).padStart(40, '0') }`,
    }));
    return {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, next_page_params: null }),
    };
  });
});

afterEach(() => {
  cleanup();
});

describe('AssetFilter', () => {
  it('lists the native token and 7 popular tokens when nothing is searched', async() => {
    render(
      <PopoverRoot open>
        <PopoverContent>
          <PopoverBody>
            <AssetFilter value={ [] } handleFilterChange={ handleFilterChange } columnName="Asset"/>
          </PopoverBody>
        </PopoverContent>
      </PopoverRoot>,
    );

    await screen.findByText('Popular');
    await waitFor(() => {
      expect(document.querySelectorAll('[data-id]')).toHaveLength(8);
    });
  });
});
