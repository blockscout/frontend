// @vitest-environment jsdom

import { rpcBlockWithTxsInfo } from 'src/slices/block/mocks/rpc';
import { BLOCK } from 'src/slices/block/stubs/details';
import { rpcTx } from 'src/slices/tx/mocks/rpc';

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { renderHook, cleanup, waitFor } from 'vitest/lib';
import { mockApiAndRpc, rpcRequests } from 'vitest/utils/mockJsonRpc';
import { routerStandIn } from 'vitest/utils/routerStandIn';

import useBlockQuery from './useBlockQuery';

const BLOCK_HEIGHT = '100';

const API_BLOCK = { status: 200, body: JSON.stringify(BLOCK) };
const API_NOT_FOUND = { status: 404, body: JSON.stringify({ message: 'Not found' }) };

const RPC_BLOB_TX = {
  ...rpcTx,
  type: '0x3',
  maxFeePerGas: '0x793b22f4',
  maxPriorityFeePerGas: '0x1',
  maxFeePerBlobGas: '0x3b9aca00',
  blobVersionedHashes: [ '0x01795fdc3d8cfea93ce6cf2962fa747d315193003f23dc20fa992b6f3408d16f' ],
};

const RPC_BLOCK_WITH_BLOBS = {
  ...rpcBlockWithTxsInfo,
  number: '0x64',
  blobGasUsed: '0x60000',
  excessBlobGas: '0x4bc0000',
  transactions: [ ...rpcBlockWithTxsInfo.transactions, RPC_BLOB_TX ],
};

const RPC_FEE_HISTORY = {
  oldestBlock: '0x64',
  baseFeePerGas: [ '0x1', '0x1' ],
  gasUsedRatio: [ 0.5 ],
  baseFeePerBlobGas: [ '0xcad9d3', '0xd35e43' ],
  blobGasUsedRatio: [ 0.5 ],
};

beforeEach(() => {
  fetchMock.resetMocks();
  routerStandIn.reset({ pathname: '/block/[height_or_hash]', query: { height_or_hash: BLOCK_HEIGHT } });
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
    mockApiAndRpc({
      api: () => API_NOT_FOUND,
      rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS, eth_feeHistory: RPC_FEE_HISTORY },
    });

    const { result } = renderHook(() => useBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper: routerStandIn.appWrapper });
    await waitFor(() => expect(result.current.data?.blob_gas_price).toBe('13294035'));

    expect(result.current.isDegradedData).toBe(true);
    expect(result.current.data?.height).toBe(100);
    expect(result.current.data?.transactions_count).toBe(3);
    expect(result.current.data?.blob_transactions_count).toBe(1);
    expect(result.current.data?.blob_gas_used).toBe('393216');
    expect(result.current.data?.excess_blob_gas).toBe('79429632');
    expect(result.current.data?.burnt_blob_fees).toBe('5227427266560');
  });

  it('serves the RPC block without the blob gas price when the node has no fee history', async() => {
    mockApiAndRpc({ api: () => API_NOT_FOUND, rpc: { eth_getBlockByNumber: RPC_BLOCK_WITH_BLOBS } });

    const { result } = renderHook(() => useBlockQuery({ heightOrHash: BLOCK_HEIGHT }), { wrapper: routerStandIn.appWrapper });
    await waitFor(() => expect(rpcRequests()).toContain('eth_feeHistory'));
    await waitFor(() => expect(result.current.isPlaceholderData).toBe(false));

    expect(result.current.isDegradedData).toBe(true);
    expect(result.current.data?.blob_gas_used).toBe('393216');
    expect(result.current.data?.blob_gas_price).toBeUndefined();
    expect(result.current.data?.burnt_blob_fees).toBeUndefined();
  });
});
