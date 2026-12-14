import { describe, it, expect } from 'vitest';

import getFileName from './get-file-name';

const HASH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const PERIOD = {
  from_period: '2026-12-12T00:00:00.000Z',
  to_period: '2026-12-13T08:30:00.000Z',
};

describe('getFileName', () => {
  it('names a token transfers export by the token and the period in UTC', () => {
    const result = getFileName({
      type: 'token_transfers',
      params: { hash: HASH, token_name: 'Tether USD', ...PERIOD },
      isLocalTime: false,
    });

    expect(result).toBe(`token_transfers_${ HASH }_from_2026-12-12-00-00_to_2026-12-13-08-30_UTC.csv`);
  });

  it('names a token transfers export without a period when none was submitted', () => {
    const result = getFileName({
      type: 'token_transfers',
      params: { hash: HASH },
      isLocalTime: false,
    });

    expect(result).toBe(`token_transfers_${ HASH }.csv`);
  });

  it('names a token transfers export without a period when only its start was submitted', () => {
    const result = getFileName({
      type: 'token_transfers',
      params: { hash: HASH, from_period: PERIOD.from_period },
      isLocalTime: false,
    });

    expect(result).toBe(`token_transfers_${ HASH }.csv`);
  });

  it('names an address export by its filter, the address and the period', () => {
    const result = getFileName({
      type: 'address_token_transfers',
      params: { hash: HASH, filter_type: 'address', filter_value: 'from', ...PERIOD },
      isLocalTime: false,
    });

    expect(result).toBe(`outgoing_address_token_transfers_${ HASH }_from_2026-12-12-00-00_to_2026-12-13-08-30_UTC.csv`);
  });

  it('names a token holders export without a period', () => {
    const result = getFileName({
      type: 'token_holders',
      params: { hash: HASH, ...PERIOD },
      isLocalTime: false,
    });

    expect(result).toBe(`token_holders_${ HASH }.csv`);
  });
});
