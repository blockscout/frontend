// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { chainA, chainB } from 'src/shared/external-chains/mocks';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import MultichainAddressPortfolioCards from './MultichainAddressPortfolioCards';

const CHAIN_VALUES = { [chainA.id]: '100', [chainB.id]: '0' };

const renderCards = (selectedChainId: string | null) => render(
  <MultichainAddressPortfolioCards
    isLoading={ false }
    selectedChainId={ selectedChainId }
    onChange={ vi.fn() }
    chainValues={ CHAIN_VALUES }
    totalValue="100"
  />,
);

describe('MultichainAddressPortfolioCards', () => {
  beforeEach(() => {
    vi.stubGlobal('__multichainConfig', { chains: [ chainA, chainB ] });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('hides a chain without value under "show more"', () => {
    renderCards(null);

    expect(screen.getByLabelText(`${ chainA.name } portfolio selector`)).toBeDefined();
    expect(screen.queryByLabelText(`${ chainB.name } portfolio selector`)).toBeNull();
    expect(screen.getByText('show more')).toBeDefined();
  });

  it('shows the selected chain when it is the first one under "show more"', () => {
    renderCards(chainB.id);

    expect(screen.getByLabelText(`${ chainB.name } portfolio selector`)).toBeDefined();
    expect(screen.getByText('show less')).toBeDefined();
  });

});
