// @vitest-environment jsdom

import type { BlockQuery } from 'src/slices/block/hooks/useBlockQuery';
import { rpcBlockWithTxsInfo } from 'src/slices/block/mocks/rpc';
import { TX_HASH, TX_ITEM } from 'src/slices/tx/stubs/tx';

import { rpcBlobTx } from 'src/features/data-availability/mocks/rpc';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, cleanup, waitFor } from 'vitest/lib';
import { mockApiAndRpc, rpcRequests, apiRequests } from 'vitest/utils/mockJsonRpc';
import { routerStandIn } from 'vitest/utils/routerStandIn';

import useBlockBlobTxsQuery from './useBlockBlobTxsQuery';

const BLOCK_HEIGHT = '100';
const API_RESPONSE = { items: [ TX_ITEM ], next_page_params: null };

const RPC_BLOCK_WITH_BLOBS = {
  ...rpcBlockWithTxsInfo,
  number: '0x64',
  transactions: [ ...rpcBlockWithTxsInfo.transactions, rpcBlobTx ],
};

const apiBlockQuery = { isPlaceholderData: false, isDegradedData: false, data: { blob_transactions_count: 1 } } as BlockQuery;
const rpcBlockQuery = { isPlaceholderData: false, isDegradedData: true, data: { blob_transactions_count: 1 } } as BlockQuery;

beforeEach(() => {
  fetchMock.resetMocks();
  routerStandIn.reset({ pathname: '/block/[height_or_hash]', query: { height_or_hash: BLOCK_HEIGHT, tab: 'blob_txs' } });
});

afterEach(cleanup);

describe('useBlockBlobTxsQuery', () => {
  it('serves the blob transactions of the API and never asks the RPC node', async() => {
    mockApiAndRpc({ api: () => ({ body: JSON.stringify(API_RESPONSE) }) });

    const { result } = renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: apiBlockQuery, tab: 'blob_txs' }),
      { wrapper: routerStandIn.appWrapper },
    );
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(result.current.data).toEqual(API_RESPONSE);
    expect(result.current.isDegradedData).toBe(false);
    expect(apiRequests()).toHaveLength(1);
    expect(apiRequests()[0]).toContain(`/blocks/${ BLOCK_HEIGHT }/transactions`);
    expect(apiRequests()[0]).toContain('type=blob_transaction');
    expect(rpcRequests()).toEqual([]);
  });

  it('serves only the blob transactions of the RPC block and skips the API while the block itself is degraded', async() => {
    mockApiAndRpc({ api: () => undefined, rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS } });

    const { result } = renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: rpcBlockQuery, tab: 'blob_txs' }),
      { wrapper: routerStandIn.appWrapper },
    );
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(result.current.isDegradedData).toBe(true);
    expect(result.current.data?.items.map((tx) => tx.hash)).toEqual([ TX_HASH ]);
    expect(result.current.data?.items[0].transaction_types).toEqual([ 'blob_transaction' ]);
    expect(result.current.pagination.isVisible).toBe(false);
    expect(apiRequests()).toEqual([]);
  });

  it('asks the API nothing while another tab is active or the block is still loading', async() => {
    mockApiAndRpc({ api: () => ({ body: JSON.stringify(API_RESPONSE) }) });
    const loadingBlockQuery = { ...apiBlockQuery, isPlaceholderData: true } as BlockQuery;

    renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: apiBlockQuery, tab: 'index' }),
      { wrapper: routerStandIn.appWrapper },
    );
    renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: loadingBlockQuery, tab: 'blob_txs' }),
      { wrapper: routerStandIn.appWrapper },
    );
    // the one reader on the active tab with a loaded block marks the moment the other two would have asked too
    const { result } = renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: apiBlockQuery, tab: 'blob_txs' }),
      { wrapper: routerStandIn.appWrapper },
    );
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(apiRequests()).toHaveLength(1);
  });

  it('requests nothing while another tab is active', async() => {
    mockApiAndRpc({ api: () => undefined, rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS } });

    const { result } = renderHook(
      () => useBlockBlobTxsQuery({ heightOrHash: BLOCK_HEIGHT, blockQuery: rpcBlockQuery, tab: 'index' }),
      { wrapper: routerStandIn.appWrapper },
    );
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(true));

    expect(apiRequests()).toEqual([]);
    expect(rpcRequests()).toEqual([]);
  });
});
