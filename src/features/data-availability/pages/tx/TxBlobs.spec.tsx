// @vitest-environment jsdom

import React from 'react';

import type { TxQuery } from 'src/slices/tx/hooks/useTxQuery';
import { TX } from 'src/slices/tx/stubs/tx';

import { blobHashes } from 'src/features/data-availability/mocks/rpc';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from 'vitest/lib';
import { mockApiAndRpc, apiRequests } from 'vitest/utils/mockJsonRpc';
import { routerStandIn, RouterStandInProvider } from 'vitest/utils/routerStandIn';

import TxBlobs from './TxBlobs';

const BLOB_HASHES = [ ...blobHashes ];
const HEADER_ROWS = 1;

const DATA_SYNC_ALERT = /Data sync in progress/;

function degradedTxQuery(apiErrorStatus: number): TxQuery {
  return {
    data: { ...TX, status: null, blob_versioned_hashes: BLOB_HASHES },
    isPlaceholderData: false,
    isPending: false,
    isError: false,
    isDegradedData: true,
    apiError: { status: apiErrorStatus },
  } as TxQuery;
}

function renderTab(txQuery: TxQuery) {
  return render(<RouterStandInProvider><TxBlobs txQuery={ txQuery }/></RouterStandInProvider>);
}

beforeEach(() => {
  fetchMock.resetMocks();
  mockApiAndRpc({ api: () => undefined });
  routerStandIn.reset({ pathname: '/tx/[hash]', query: { hash: TX.hash, tab: 'blobs' } });
});

afterEach(cleanup);

describe('tx blobs tab on RPC data', () => {
  it('lists the blob hashes of the transaction without links and without asking the API', () => {
    const { container } = renderTab(degradedTxQuery(500));

    expect(screen.getAllByRole('row')).toHaveLength(HEADER_ROWS + BLOB_HASHES.length);
    expect(container.textContent).toContain(BLOB_HASHES[0].slice(0, 6));
    expect(container.textContent).toContain(BLOB_HASHES[1].slice(0, 6));
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(DATA_SYNC_ALERT)).toBeTruthy();
    expect(apiRequests()).toEqual([]);
  });

  it('shows no degradation alert while the API just has not indexed the transaction yet', () => {
    renderTab(degradedTxQuery(404));

    expect(screen.getAllByRole('row')).toHaveLength(HEADER_ROWS + BLOB_HASHES.length);
    expect(screen.queryByText(DATA_SYNC_ALERT)).toBeNull();
  });
});
