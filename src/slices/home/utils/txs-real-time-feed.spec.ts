import type { schemas } from '@blockscout/api-types';

import * as txMock from 'src/slices/tx/mocks/list';

import { describe, expect, it } from 'vitest';

import type { TxsRealTimeFeedBackendCapability } from './txs-real-time-feed';
import { getTxsRealTimeFeedInitialState, getTxsRealTimeFeedVisibility, prependTxsFeedBatch } from './txs-real-time-feed';

const LOADING: TxsRealTimeFeedBackendCapability = { isPending: true, broadcastType: undefined };
const BROADCASTS_TRANSACTIONS: TxsRealTimeFeedBackendCapability = { isPending: false, broadcastType: 'transaction' };
const BROADCASTS_COUNT: TxsRealTimeFeedBackendCapability = { isPending: false, broadcastType: 'count' };
const NO_CAPABILITY_FIELD: TxsRealTimeFeedBackendCapability = { isPending: false, broadcastType: undefined };

describe('getTxsRealTimeFeedVisibility', () => {
  it.each([
    [ 'the backend config is loading', LOADING ],
    [ 'the backend broadcasts transactions', BROADCASTS_TRANSACTIONS ],
    [ 'the backend broadcasts counts', BROADCASTS_COUNT ],
  ])('hides the switch when the env is hidden and %s', (_, backend) => {
    expect(getTxsRealTimeFeedVisibility('hidden', backend)).toBe('hidden');
  });

  describe.each([ 'off', 'on' ] as const)('when the env is %s', (mode) => {
    it('shows a skeleton while the backend config is loading', () => {
      expect(getTxsRealTimeFeedVisibility(mode, LOADING)).toBe('loading');
    });

    it('shows the switch when the backend broadcasts transactions', () => {
      expect(getTxsRealTimeFeedVisibility(mode, BROADCASTS_TRANSACTIONS)).toBe('visible');
    });

    it('hides the switch when the backend broadcasts counts only', () => {
      expect(getTxsRealTimeFeedVisibility(mode, BROADCASTS_COUNT)).toBe('hidden');
    });

    it('hides the switch when the backend config has no broadcast type or the request failed', () => {
      expect(getTxsRealTimeFeedVisibility(mode, NO_CAPABILITY_FIELD)).toBe('hidden');
    });
  });
});

describe('getTxsRealTimeFeedInitialState', () => {
  it.each([
    [ 'true', 'off', true ],
    [ 'false', 'on', false ],
  ] as const)('takes the cookie value over the env default (cookie %s, env %s)', (cookieValue, mode, expected) => {
    expect(getTxsRealTimeFeedInitialState(cookieValue, mode)).toBe(expected);
  });

  it.each([
    [ 'on', true ],
    [ 'off', false ],
    [ 'hidden', false ],
  ] as const)('falls back to the env default %s when the cookie is absent', (mode, expected) => {
    expect(getTxsRealTimeFeedInitialState(undefined, mode)).toBe(expected);
  });

  it('ignores a cookie value it does not recognise', () => {
    expect(getTxsRealTimeFeedInitialState('yes', 'on')).toBe(true);
  });
});

describe('prependTxsFeedBatch', () => {
  const MAX_NUM = 5;

  const tx = (hash: string): schemas['Transaction'] => ({ ...txMock.base, hash });
  const hashes = (txs: ReadonlyArray<schemas['Transaction']>) => txs.map(({ hash }) => hash);

  it('puts a batch above the cached list, its last transaction on top', () => {
    const result = prependTxsFeedBatch([ tx('0x3'), tx('0x2'), tx('0x1') ], [ tx('0x4'), tx('0x5') ], MAX_NUM);

    expect(hashes(result)).toEqual([ '0x5', '0x4', '0x3', '0x2', '0x1' ]);
  });

  it('keeps the five newest and drops the oldest', () => {
    const cached = [ tx('0x5'), tx('0x4'), tx('0x3'), tx('0x2'), tx('0x1') ];

    const result = prependTxsFeedBatch(cached, [ tx('0x6'), tx('0x7') ], MAX_NUM);

    expect(hashes(result)).toEqual([ '0x7', '0x6', '0x5', '0x4', '0x3' ]);
  });

  it('replaces the whole list with the five newest of a batch larger than five', () => {
    const batch = [ tx('0x4'), tx('0x5'), tx('0x6'), tx('0x7'), tx('0x8'), tx('0x9'), tx('0xa') ];

    const result = prependTxsFeedBatch([ tx('0x3'), tx('0x2'), tx('0x1') ], batch, MAX_NUM);

    expect(hashes(result)).toEqual([ '0xa', '0x9', '0x8', '0x7', '0x6' ]);
  });

  it('does not duplicate a transaction already in the list and keeps the feed copy', () => {
    const cachedCopy = { ...tx('0x3'), status: null };
    const feedCopy = { ...tx('0x3'), status: 'ok' as const };

    const result = prependTxsFeedBatch([ cachedCopy, tx('0x2'), tx('0x1') ], [ feedCopy, tx('0x4') ], MAX_NUM);

    expect(hashes(result)).toEqual([ '0x4', '0x3', '0x2', '0x1' ]);
    expect(result[1]).toBe(feedCopy);
  });

  it('fills an empty cache from the batch', () => {
    const result = prependTxsFeedBatch(undefined, [ tx('0x1'), tx('0x2') ], MAX_NUM);

    expect(hashes(result)).toEqual([ '0x2', '0x1' ]);
  });
});
