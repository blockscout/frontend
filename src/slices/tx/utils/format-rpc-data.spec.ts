import { GET_TRANSACTION, GET_TRANSACTION_RECEIPT } from 'src/slices/tx/stubs/rpc';

import { blobHashes as BLOB_HASHES, blobTx as BLOB_TX, blobTxReceipt as BLOB_TX_RECEIPT } from 'src/features/data-availability/mocks/rpc';

import { describe, it, expect } from 'vitest';

import { formatTxDetailsRpcData } from './format-rpc-data';

describe('formatTxDetailsRpcData', () => {
  it('carries the blob hashes and the blob fees of a mined blob transaction', () => {
    const result = formatTxDetailsRpcData({ tx: BLOB_TX, receipt: BLOB_TX_RECEIPT, confirmations: null, block: null });

    expect(result?.blob_versioned_hashes).toEqual(BLOB_HASHES);
    expect(result?.max_fee_per_blob_gas).toBe('1000000000');
    expect(result?.blob_gas_used).toBe('524288');
    expect(result?.blob_gas_price).toBe('13294035');
    expect(result?.burnt_blob_fee).toBe('6969903022080');
    expect(result?.transaction_types).toEqual([ 'blob_transaction' ]);
  });

  it('knows the blob hashes but no blob fees of a blob transaction without a receipt', () => {
    const result = formatTxDetailsRpcData({ tx: BLOB_TX, receipt: null, confirmations: null, block: null });

    expect(result?.blob_versioned_hashes).toEqual(BLOB_HASHES);
    expect(result?.max_fee_per_blob_gas).toBe('1000000000');
    expect(result?.blob_gas_used).toBeUndefined();
    expect(result?.blob_gas_price).toBeUndefined();
    expect(result?.burnt_blob_fee).toBeUndefined();
  });

  it('knows no blob fee while the receipt lacks either blob gas figure', () => {
    const withoutPrice = { ...BLOB_TX_RECEIPT, blobGasPrice: undefined };
    const withoutGasUsed = { ...BLOB_TX_RECEIPT, blobGasUsed: undefined };

    expect(formatTxDetailsRpcData({ tx: BLOB_TX, receipt: withoutPrice, confirmations: null, block: null })?.burnt_blob_fee).toBeUndefined();
    expect(formatTxDetailsRpcData({ tx: BLOB_TX, receipt: withoutGasUsed, confirmations: null, block: null })?.burnt_blob_fee).toBeUndefined();
  });

  it('reports no blob data for a regular transaction', () => {
    const result = formatTxDetailsRpcData({ tx: GET_TRANSACTION, receipt: GET_TRANSACTION_RECEIPT, confirmations: null, block: null });

    expect(result?.blob_versioned_hashes).toBeUndefined();
    expect(result?.max_fee_per_blob_gas).toBeUndefined();
    expect(result?.burnt_blob_fee).toBeUndefined();
    expect(result?.transaction_types).toEqual([]);
  });

  it('burns the block base fee for every unit of gas the transaction used', () => {
    const block = { timestamp: null, baseFeePerGas: BigInt(7) };
    const result = formatTxDetailsRpcData({ tx: BLOB_TX, receipt: BLOB_TX_RECEIPT, confirmations: null, block });

    expect(result?.transaction_burnt_fee).toBe('147000');
  });

  it('knows no burnt fee while the block base fee or the receipt is missing', () => {
    const block = { timestamp: null, baseFeePerGas: BigInt(7) };

    expect(formatTxDetailsRpcData({ tx: BLOB_TX, receipt: BLOB_TX_RECEIPT, confirmations: null, block: null })?.transaction_burnt_fee).toBeNull();
    expect(formatTxDetailsRpcData({ tx: BLOB_TX, receipt: null, confirmations: null, block })?.transaction_burnt_fee).toBeNull();
  });
});
