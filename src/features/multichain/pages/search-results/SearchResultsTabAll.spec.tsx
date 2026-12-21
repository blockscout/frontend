// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, wrapper as TestApp } from 'vitest/lib';
import { buildRouterMock } from 'vitest/utils/mockRouter';

import SearchResultsTabAll from './SearchResultsTabAll';
import type { SearchQueries } from './utils';

const DOMAINS = Array.from({ length: 6 }, (_, index) => ({
  address: `0x${ String(index).repeat(40) }`,
  name: `name-${ index }.eth`,
  protocol: undefined,
}));

// The component reads only `data.pages[0].items` of each query, so the rest of the infinite-query result is left out.
const QUERIES = {
  domains: { data: { pages: [ { items: DOMAINS } ] } },
} as unknown as SearchQueries;

describe('SearchResultsTabAll', () => {
  afterEach(cleanup);

  it('keeps the search term and the chain in the "View all" link', () => {
    const router = buildRouterMock('/search-results', '/search-results?tab=all&q=vitalik.eth&chain_id=10');
    render(<TestApp router={ router }><SearchResultsTabAll queries={ QUERIES }/></TestApp>);

    const href = screen.getByRole('link', { name: 'View all' }).getAttribute('href');
    const { pathname, searchParams } = new URL(href ?? '', 'http://localhost');

    expect(pathname).toBe('/search-results');
    expect(Object.fromEntries(searchParams)).toEqual({ tab: 'names', q: 'vitalik.eth', chain_id: '10' });
  });
});
