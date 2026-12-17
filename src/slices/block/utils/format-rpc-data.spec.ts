import { GET_BLOCK, GET_BLOCK_WITH_TRANSACTIONS } from 'src/slices/block/stubs/rpc';
import { GET_TRANSACTION } from 'src/slices/tx/stubs/rpc';

import { blobTx as BLOB_TX } from 'src/features/data-availability/mocks/rpc';

import { describe, it, expect } from 'vitest';

import { addBlockBlobGasPrice, formatBlockDetailsData, formatBlockTxsData } from './format-rpc-data';
import type { RpcBlockWithTxs } from './rpc-block-query';

const BLOCK_WITH_BLOBS: RpcBlockWithTxs = {
  ...GET_BLOCK_WITH_TRANSACTIONS,
  blobGasUsed: BigInt(393_216),
  excessBlobGas: BigInt(79_429_632),
  transactions: [ GET_TRANSACTION, BLOB_TX, BLOB_TX ],
};

describe('formatBlockDetailsData', () => {
  it('carries the blob gas figures of the header and counts the blob transactions', () => {
    const result = formatBlockDetailsData(BLOCK_WITH_BLOBS);

    expect(result?.blob_gas_used).toBe('393216');
    expect(result?.excess_blob_gas).toBe('79429632');
    expect(result?.blob_transactions_count).toBe(2);
    expect(result?.transactions_count).toBe(3);
  });

  it('counts no blob transactions in a block that lists only transaction hashes', () => {
    expect(formatBlockDetailsData(GET_BLOCK)?.blob_transactions_count).toBe(0);
  });

  it('returns nothing for a block the node does not know', () => {
    expect(formatBlockDetailsData(null)).toBeNull();
  });
});

describe('addBlockBlobGasPrice', () => {
  const block = formatBlockDetailsData(BLOCK_WITH_BLOBS);

  it('adds the blob gas price and the blob fees burnt at that price', () => {
    const result = block && addBlockBlobGasPrice(block, '21518435987');

    expect(result?.blob_gas_price).toBe('21518435987');
    expect(result?.burnt_blob_fees).toBe('8461393325064192');
  });

  it('leaves the block untouched while the price is unknown', () => {
    const result = block && addBlockBlobGasPrice(block, null);

    expect(result).toBe(block);
    expect(result?.blob_gas_price).toBeUndefined();
    expect(result?.burnt_blob_fees).toBeUndefined();
  });
});

describe('formatBlockTxsData', () => {
  it('marks only the blob transactions as such', () => {
    const result = formatBlockTxsData(BLOCK_WITH_BLOBS);

    expect(result.map((tx) => tx.transaction_types)).toEqual([ [], [ 'blob_transaction' ], [ 'blob_transaction' ] ]);
    expect(result.map((tx) => tx.type)).toEqual([ 2, 3, 3 ]);
  });

  it('skips the transactions the node returned as bare hashes', () => {
    expect(formatBlockTxsData(GET_BLOCK)).toEqual([]);
  });
});
