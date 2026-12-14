// @vitest-environment jsdom

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { withoutName } from 'src/slices/address/mocks/address-param';

import { ENVS_MAP } from 'src/config/test-utils/env-presets';

import { afterEach, describe, expect, it } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

import { WITHDRAWAL } from '../../stubs/withdrawals';

// Berachain gives every block's inflation withdrawal the max uint64 index
const BERA_INFLATION_INDEX = Number('18446744073709551615');
const PAGE_SIZE = 50;

const makePage = (topBlock: number): Array<schemas['BeaconWithdrawal']> => Array.from({ length: PAGE_SIZE }, (_, offset) => ({
  amount: '1000000000000000000',
  block_number: topBlock - offset,
  index: BERA_INFLATION_INDEX,
  receiver: { ...withoutName, hash: '0xf97e180c050e5Ab072211Ad2C213Eb5AEE4DF134' },
  timestamp: '2025-06-07T18:12:24.000000Z',
  validator_index: 1,
}));

const PLACEHOLDER_PAGE = Array.from({ length: PAGE_SIZE }, () => WITHDRAWAL);

const getBlockNumbers = (container: HTMLElement) => Array.from(container.querySelectorAll('tbody a'))
  .map((link) => link.textContent);

describe('BeaconChainWithdrawalsTable', () => {
  afterEach(async() => {
    const { cleanup } = await import('vitest/lib');
    cleanup();
  });

  it('replaces the rows on the next page when every withdrawal shares the same index', async() => {
    await withEnvs(ENVS_MAP.beaconChain, async() => {
      const { render, waitFor } = await import('vitest/lib');
      const { 'default': BeaconChainWithdrawalsTable } = await import('./BeaconChainWithdrawalsTable');

      const { container, rerender } = render(
        <BeaconChainWithdrawalsTable items={ makePage(29181726) } view="address" top={ 0 } resetKey="page-1"/>,
      );
      await waitFor(() => expect(getBlockNumbers(container)).toHaveLength(PAGE_SIZE));

      rerender(
        <BeaconChainWithdrawalsTable items={ PLACEHOLDER_PAGE } view="address" top={ 0 } resetKey="page-2" isLoading/>,
      );
      rerender(
        <BeaconChainWithdrawalsTable items={ makePage(29181676) } view="address" top={ 0 } resetKey="page-2"/>,
      );
      await waitFor(() => expect(getBlockNumbers(container)).toHaveLength(PAGE_SIZE));

      const blockNumbers = getBlockNumbers(container);
      expect(blockNumbers[0]).toBe('29181676');
      expect(blockNumbers.at(-1)).toBe('29181627');
      expect(new Set(blockNumbers).size).toBe(PAGE_SIZE);
    });
  });
});
