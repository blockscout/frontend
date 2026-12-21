// SPDX-License-Identifier: LicenseRef-Blockscout

import * as crossChainTxMock from 'src/features/cross-chain-txs/mocks/txs';

import { describe, expect, it } from 'vitest';

import { getOpInteropExtra, isOpInteropMessageExtra } from './op-interop';

const side = {
  block_number: '70155417',
  block_hash: '0xd5753152ee1586218a4389422bf0a19d495551cb25b8704d4f642d2f5cbae138',
  log_index: '2',
  safety: 'confirmed',
};

const extra = {
  source: side,
  destination: { ...side, safety: 'retracted', tx_hash: '0x6a44' },
  expiry_deadline: '2026-12-18T16:50:45.000Z',
  nonce: '53',
};

describe('isOpInteropMessageExtra', () => {
  it('accepts an extra with both sides', () => {
    expect(isOpInteropMessageExtra(extra)).toBe(true);
  });

  it('accepts an extra without a destination', () => {
    expect(isOpInteropMessageExtra({ source: side, expiry_deadline: extra.expiry_deadline })).toBe(true);
  });

  it.each([
    [ 'not an object', 'op_interop' ],
    [ 'null', null ],
    [ 'without a source', { expiry_deadline: extra.expiry_deadline } ],
    [ 'without a deadline', { source: side } ],
    [ 'with a numeric deadline', { ...extra, expiry_deadline: 1797007840 } ],
    [ 'with an unknown safety', { ...extra, source: { ...side, safety: 'unsafe' } } ],
    [ 'with a numeric block number', { ...extra, source: { ...side, block_number: 70155417 } } ],
    [ 'without a block hash', { ...extra, source: { ...side, block_hash: undefined } } ],
    [ 'without a log index', { ...extra, source: { ...side, log_index: undefined } } ],
    [ 'with a null destination', { ...extra, destination: null } ],
    [ 'with a non-string destination transaction hash', { ...extra, destination: { ...side, tx_hash: 1 } } ],
  ])('rejects an extra %s', (_, value) => {
    expect(isOpInteropMessageExtra(value)).toBe(false);
  });
});

describe('getOpInteropExtra', () => {
  it('returns the OP interop extra of a message', () => {
    expect(getOpInteropExtra({ extra: { op_interop: extra } })).toBe(extra);
  });

  it('returns nothing for a message of another bridge', () => {
    expect(getOpInteropExtra(crossChainTxMock.base)).toBeUndefined();
  });

  it('returns nothing for a message without an extra', () => {
    expect(getOpInteropExtra({ extra: undefined })).toBeUndefined();
  });
});
