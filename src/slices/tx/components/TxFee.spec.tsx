// @vitest-environment jsdom

import React from 'react';

import type { ClusterChainConfig } from 'src/shared/external-chains/types';

import { MultichainContext } from 'src/features/multichain/context';

import { chainA } from 'src/shared/external-chains/mocks';

import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from 'vitest/lib';
import withEnvs from 'vitest/utils/mockEnvs';

import TxFee from './TxFee';

const TX = { fee: { type: 'actual' as const, value: '1500000000000000000' } };

const CHAIN_WITH_HIDDEN_FEE_CURRENCY: ClusterChainConfig = {
  ...chainA,
  app_config: {
    ...chainA.app_config,
    slices: {
      ...chainA.app_config.slices,
      tx: {
        ...chainA.app_config.slices.tx,
        hiddenFields: { fee_currency: true } as ClusterChainConfig['app_config']['slices']['tx']['hiddenFields'],
      },
    },
  },
};

afterEach(() => {
  cleanup();
});

describe('the currency of the transaction fee', () => {
  it('is shown when the app does not hide it', () => {
    const { container } = render(<TxFee tx={ TX } noTooltip/>);

    expect(container.textContent).toMatch(/(?<![\d.])1\.5\s*ETH$/);
  });

  it('is shown for a multichain view\'s chain that does not hide it, even when the app hides it', async() => {
    await withEnvs([ [ 'NEXT_PUBLIC_VIEWS_TX_HIDDEN_FIELDS', '["fee_currency"]' ] ], async() => {
      const { render: renderInEnvs } = await import('vitest/lib');
      const { MultichainContext: MultichainContextInEnvs } = await import('src/features/multichain/context');
      const { 'default': TxFeeInEnvs } = await import('./TxFee');

      const { container } = renderInEnvs(
        <MultichainContextInEnvs.Provider value={{ chain: chainA }}>
          <TxFeeInEnvs tx={ TX } noTooltip/>
        </MultichainContextInEnvs.Provider>,
      );

      expect(container.textContent).toMatch(/(?<![\d.])1\.5\s*ETH$/);
    });
  });

  it('is hidden for a multichain view\'s chain that hides it', () => {
    const { container } = render(
      <MultichainContext.Provider value={{ chain: CHAIN_WITH_HIDDEN_FEE_CURRENCY }}>
        <TxFee tx={ TX } noTooltip/>
      </MultichainContext.Provider>,
    );

    expect(container.textContent).toMatch(/(?<![\d.])1\.5$/);
  });
});
