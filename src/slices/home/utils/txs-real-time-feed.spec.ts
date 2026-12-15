import { describe, expect, it } from 'vitest';

import type { TxsRealTimeFeedBackendCapability } from './txs-real-time-feed';
import { getTxsRealTimeFeedInitialState, getTxsRealTimeFeedVisibility } from './txs-real-time-feed';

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
