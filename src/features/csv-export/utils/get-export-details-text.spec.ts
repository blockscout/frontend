import { HOUR } from 'src/toolkit/utils/consts';

import { describe, it, expect } from 'vitest';
import { mockLocalUtcOffset } from 'vitest/utils/mockTimeZone';

import getExportDetailsText from './get-export-details-text';

const HASH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const UTC_PERIOD = {
  from_period: '2026-12-12T00:00:00.000Z',
  to_period: '2026-12-13T08:30:00.000Z',
  is_local_time: 'false',
};

describe('getExportDetailsText', () => {
  it('describes a token transfers export by the token, the chain and the period in UTC', () => {
    const result = getExportDetailsText(
      { type: 'token_transfers', params: { hash: HASH, token_name: 'Tether USD', ...UTC_PERIOD } },
      'Ethereum',
    );

    expect(result).toBe('Token transfers for token Tether USD on Ethereum from Dec 12, 2026 0:00 UTC to Dec 13, 2026 8:30 UTC');
  });

  it('describes the period in local time for an item stored without the time zone flag', () => {
    mockLocalUtcOffset(4 * HOUR);

    const result = getExportDetailsText(
      { type: 'token_transfers', params: { hash: HASH, token_name: 'Tether USD', from_period: UTC_PERIOD.from_period, to_period: UTC_PERIOD.to_period } },
      undefined,
    );

    expect(result).toBe('Token transfers for token Tether USD from Dec 12, 2026 4:00 to Dec 13, 2026 12:30');
  });

  it('omits the period when only its start was submitted', () => {
    const result = getExportDetailsText(
      { type: 'token_transfers', params: { hash: HASH, token_name: 'Tether USD', from_period: UTC_PERIOD.from_period } },
      undefined,
    );

    expect(result).toBe('Token transfers for token Tether USD');
  });

  it('describes a token holders export by the token alone when there is no chain or period', () => {
    const result = getExportDetailsText({ type: 'token_holders', params: { hash: HASH, token_name: 'Tether USD' } }, undefined);

    expect(result).toBe('Token holders for token Tether USD');
  });

  it('describes an address export by its filter and the shortened address', () => {
    const result = getExportDetailsText(
      { type: 'address_token_transfers', params: { hash: HASH, filter_type: 'address', filter_value: 'to', ...UTC_PERIOD } },
      undefined,
    );

    expect(result).toBe('Incoming token transfers for 0xdA...1ec7 from Dec 12, 2026 0:00 UTC to Dec 13, 2026 8:30 UTC');
  });

  it('describes an unfiltered address export with a capitalised entity', () => {
    const result = getExportDetailsText({ type: 'address_txs', params: { hash: HASH } }, 'Ethereum');

    expect(result).toBe('Txs for 0xdA...1ec7 on Ethereum');
  });

  it('describes an advanced filters export without a creation date as filtered txs', () => {
    const result = getExportDetailsText({ type: 'advanced_filters', params: {} }, 'Ethereum');

    expect(result).toBe('Filtered txs on Ethereum');
  });
});
