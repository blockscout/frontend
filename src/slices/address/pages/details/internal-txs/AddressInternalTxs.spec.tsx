// @vitest-environment jsdom

import React from 'react';

import * as internalTxsMock from 'src/slices/internal-tx/mocks';

import * as csvExportMock from 'src/features/csv-export/mocks';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from 'vitest/lib';
import { RouterStandInProvider, routerStandIn } from 'vitest/utils/routerStandIn';

import AddressInternalTxs from './AddressInternalTxs';

const ADDRESS_HASH = internalTxsMock.base.from.hash;
const CSV_PATH = `/api/v2/addresses/${ ADDRESS_HASH }/internal-transactions/csv`;

const findCsvRequest = () => fetchMock.requests()
  .map(({ url }) => new URL(url))
  .find(({ pathname }) => pathname.endsWith(CSV_PATH));

async function exportCsv(query: Record<string, string>): Promise<URLSearchParams | undefined> {
  routerStandIn.reset({ pathname: '/address/[hash]', query: { hash: ADDRESS_HASH, ...query } });
  render(<RouterStandInProvider><AddressInternalTxs/></RouterStandInProvider>);

  await screen.findAllByText('Show zero-value txs');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Download CSV' }).closest('[data-loading]')).toBeNull());
  fireEvent.click(screen.getByRole('button', { name: 'Download CSV' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Download' }));

  await waitFor(() => expect(findCsvRequest()).toBeDefined());
  return findCsvRequest()?.searchParams;
}

beforeEach(() => {
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = () => 'blob:csv';
    static revokeObjectURL = () => {};
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  fetchMock.mockResponse(async(request) => {
    const { pathname } = new URL(request.url);
    if (pathname.endsWith('/csv')) {
      return { body: 'TxHash', headers: { 'Content-Type': 'application/csv' } };
    }
    const body = pathname.endsWith('/config/csv-export') ? csvExportMock.config : internalTxsMock.baseResponse;
    return { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } };
  });
});

afterEach(cleanup);

describe('CSV export of address internal transactions', () => {
  it('leaves zero-value transactions out while the switch is off', async() => {
    const params = await exportCsv({});

    expect(params?.get('include_zero_value')).toBe('false');
  });

  it('includes zero-value transactions when the switch is on, along with the direction filter', async() => {
    const params = await exportCsv({ include_zero_value: 'true', filter: 'from' });

    expect(params?.get('filter_type')).toBe('address');
    expect(params?.get('filter_value')).toBe('from');
    expect(params?.get('include_zero_value')).toBe('true');
  });
});
