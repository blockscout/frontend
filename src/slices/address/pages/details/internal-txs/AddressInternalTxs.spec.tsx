// SPDX-License-Identifier: LicenseRef-Blockscout
// @vitest-environment jsdom

import React from 'react';

import * as addressParamMock from 'src/slices/address/mocks/address-param';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, wrapper as TestApp } from 'vitest/lib';
import { buildRouterMock } from 'vitest/utils/mockRouter';

import AddressInternalTxs from './AddressInternalTxs';

const INTERNAL_TXS_PATH = `/api/v2/addresses/${ addressParamMock.hash }/internal-transactions`;

function mockInternalTxsResponse(body: unknown): void {
  fetchMock.mockResponse((request) => {
    if (new URL(request.url).pathname === INTERNAL_TXS_PATH) {
      return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    }

    return { status: 404, body: '{}' };
  });
}

beforeEach(() => {
  fetchMock.resetMocks();
});

afterEach(() => {
  cleanup();
});

describe('AddressInternalTxs', () => {
  it('shows the empty state when the API answers with null items', async() => {
    mockInternalTxsResponse({ items: null, next_page_params: null, meta: { message: null, status: 1 } });
    const router = buildRouterMock('/address/[hash]', `/address/${ addressParamMock.hash }?tab=internal_txns`);

    render(<TestApp router={ router }><AddressInternalTxs/></TestApp>);

    expect(await screen.findByText('There are no internal transactions for this address.')).toBeTruthy();
  });
});
