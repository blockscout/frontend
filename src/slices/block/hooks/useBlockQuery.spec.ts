// @vitest-environment jsdom

import React from 'react';

import { rpcBlockWithTxsInfo, rpcFeeHistory } from 'src/slices/block/mocks/rpc';
import { BLOCK } from 'src/slices/block/stubs/details';

import { rpcBlobTx } from 'src/features/data-availability/mocks/rpc';

import { ENVS_MAP } from 'src/config/test-utils/env-presets';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, cleanup, waitFor } from 'vitest/lib';
import withEnvs from 'vitest/utils/mockEnvs';
import { mockApiAndRpc, rpcRequests } from 'vitest/utils/mockJsonRpc';
import { routerStandIn } from 'vitest/utils/routerStandIn';

import useBlockQuery from './useBlockQuery';

const BLOCK_HEIGHT = '100';
const ROUTE = { pathname: '/block/[height_or_hash]', query: { height_or_hash: BLOCK_HEIGHT } };

const API_BLOCK = { status: 200, body: JSON.stringify(BLOCK) };
const API_NOT_FOUND = { status: 404, body: JSON.stringify({ message: 'Not found' }) };

const RPC_BLOCK_WITH_BLOBS = {
  ...rpcBlockWithTxsInfo,
  number: '0x64',
  blobGasUsed: '0x60000',
  excessBlobGas: '0x4bc0000',
  transactions: [ ...rpcBlockWithTxsInfo.transactions, rpcBlobTx ],
};

const RPC_FEE_HISTORY = { ...rpcFeeHistory, oldestBlock: '0x64' };

function rpcCallParams(method: string): Array<Array<unknown>> {
  return fetchMock.mock.calls
    .map(([ , init ]) => typeof init?.body === 'string' ? JSON.parse(init.body) as { method?: string; params?: Array<unknown> } : undefined)
    .filter((body) => body?.method === method)
    .map((body) => body?.params ?? []);
}

function feeHistoryBlockParams(): Array<unknown> {
  return rpcCallParams('eth_feeHistory').map(([ , blockNumber ]) => blockNumber);
}

function blockRequestsCount(blockTag: string): number {
  return rpcCallParams('eth_getBlockByNumber').filter(([ tag ]) => tag === blockTag).length;
}

function latestBlockRequestsCount(): number {
  return blockRequestsCount('latest');
}

// withEnvs resets the module registry, so the stand-in must come from the same graph as the hook under test
const loadModules = async() => {
  const [ { routerStandIn: freshRouterStandIn }, { 'default': freshUseBlockQuery } ] = await Promise.all([
    import('vitest/utils/routerStandIn'),
    import('./useBlockQuery'),
  ]);
  freshRouterStandIn.reset(ROUTE);
  return { routerStandIn: freshRouterStandIn, useBlockQuery: freshUseBlockQuery };
};

beforeEach(() => {
  fetchMock.resetMocks();
  routerStandIn.reset(ROUTE);
});

afterEach(cleanup);

describe('useBlockQuery', () => {
  it('serves the API block and never asks the RPC node', async() => {
    mockApiAndRpc({ api: () => API_BLOCK });

    const { result } = renderHook(() => useBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper: routerStandIn.appWrapper });
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(result.current.data).toEqual(BLOCK);
    expect(result.current.isDegradedData).toBe(false);
    expect(rpcRequests()).toEqual([]);
  });

  it('serves the RPC block with its blob gas figures when the API has no such block', async() => {
    await withEnvs(ENVS_MAP.dataAvailability, async() => {
      const { routerStandIn: freshRouterStandIn, useBlockQuery: freshUseBlockQuery } = await loadModules();
      mockApiAndRpc({
        api: () => API_NOT_FOUND,
        rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS, eth_feeHistory: RPC_FEE_HISTORY },
      });

      const shownBlobGasPrices: Array<string | null | undefined> = [];
      const { result } = renderHook(() => {
        const query = freshUseBlockQuery({ heightOrHash: BLOCK_HEIGHT });
        if (query.isDegradedData && !query.isPlaceholderData) {
          shownBlobGasPrices.push(query.data?.blob_gas_price);
        }
        return query;
      }, { wrapper: freshRouterStandIn.appWrapper });
      await waitFor(() => expect(result.current.isDegradedData).toBe(true));
      await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

      expect(result.current.data?.height).toBe(100);
      expect(result.current.data?.transactions_count).toBe(3);
      expect(result.current.data?.blob_transactions_count).toBe(1);
      expect(result.current.data?.blob_gas_used).toBe('393216');
      expect(result.current.data?.excess_blob_gas).toBe('79429632');
      expect(result.current.data?.blob_gas_price).toBe('13294035');
      expect(result.current.data?.burnt_blob_fees).toBe('5227427266560');
      expect(shownBlobGasPrices).not.toContain(undefined);
      expect(feeHistoryBlockParams()).toEqual([ '0x64' ]);
    });
  });

  it('asks the node for a block and its blob gas price once, however many readers mount later', async() => {
    await withEnvs(ENVS_MAP.dataAvailability, async() => {
      const { routerStandIn: freshRouterStandIn, useBlockQuery: freshUseBlockQuery } = await loadModules();
      mockApiAndRpc({
        api: () => API_NOT_FOUND,
        rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS, eth_feeHistory: RPC_FEE_HISTORY },
      });

      let hasLaterReader = false;
      const LaterReader = () => {
        freshUseBlockQuery({ heightOrHash: BLOCK_HEIGHT });
        return null;
      };
      const wrapper = ({ children }: { children: React.ReactNode }) => React.createElement(
        freshRouterStandIn.appWrapper,
        null,
        children,
        hasLaterReader ? React.createElement(LaterReader) : null,
      );

      const { result, rerender } = renderHook(() => freshUseBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper });
      await waitFor(() => expect(result.current.data?.blob_gas_price).toBe('13294035'));
      const latestBlockRequestsBefore = latestBlockRequestsCount();

      hasLaterReader = true;
      rerender();
      // the later reader refetches the latest block on mount, and would refetch the block and its fee history in the same pass
      await waitFor(() => expect(latestBlockRequestsCount()).toBeGreaterThan(latestBlockRequestsBefore));

      expect(blockRequestsCount('0x64')).toBe(1);
      expect(feeHistoryBlockParams()).toEqual([ '0x64' ]);
    });
  });

  it('shows the API error at once when the node cannot be asked for the block', async() => {
    mockApiAndRpc({ api: () => API_NOT_FOUND, rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS } });

    const { result } = renderHook(() => useBlockQuery({ heightOrHash: 'not-a-block' }), { wrapper: routerStandIn.appWrapper });
    await waitFor(() => expect(result.current.isError && !result.current.isDegradedData).toBe(true));

    expect(result.current.data).toBeUndefined();
  });

  it('serves the RPC block without the blob gas price when the node has no fee history', async() => {
    await withEnvs(ENVS_MAP.dataAvailability, async() => {
      const { routerStandIn: freshRouterStandIn, useBlockQuery: freshUseBlockQuery } = await loadModules();
      mockApiAndRpc({ api: () => API_NOT_FOUND, rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS } });

      const { result } = renderHook(() => freshUseBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper: freshRouterStandIn.appWrapper });
      await waitFor(() => expect(result.current.isDegradedData).toBe(true));
      await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

      expect(rpcRequests()).toContain('eth_feeHistory');
      expect(result.current.data?.blob_gas_used).toBe('393216');
      expect(result.current.data?.blob_gas_price).toBeUndefined();
      expect(result.current.data?.burnt_blob_fees).toBeUndefined();
    });
  });

  it('leaves out the blob gas figures of the RPC block on a chain without data availability', async() => {
    mockApiAndRpc({
      api: () => API_NOT_FOUND,
      rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS, eth_feeHistory: RPC_FEE_HISTORY },
    });

    const { result } = renderHook(() => useBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper: routerStandIn.appWrapper });
    await waitFor(() => expect(result.current.isDegradedData).toBe(true));
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(result.current.data?.height).toBe(100);
    expect(result.current.data?.blob_gas_used).toBeUndefined();
    expect(result.current.data?.excess_blob_gas).toBeUndefined();
    expect(result.current.data?.blob_gas_price).toBeUndefined();
    expect(rpcRequests()).not.toContain('eth_feeHistory');
  });
});
