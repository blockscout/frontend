// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { ExternalChain } from 'src/shared/external-chains/types';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import BlockEntityInterchain from './BlockEntityInterchain';

const BLOCK_HASH = '0x7ae0bfa02a518820251a0bcf5c09a3ac7685ae8aa8b454f210ed8c2906e0ee3b';
const BLOCK_NUMBER = '52602650';

const currentChain: ExternalChain = { id: '1', name: 'Ethereum' };
const externalChain: ExternalChain = { id: '11155420', name: 'OP Sepolia', explorer_url: 'https://testnet-explorer.optimism.io/' };
const explorerlessChain: ExternalChain = { id: '420', name: 'Unknown chain' };

describe('BlockEntityInterchain', () => {
  afterEach(cleanup);

  it('links to the block page on the chain explorer, addressed by the block hash', () => {
    render(<BlockEntityInterchain chain={ externalChain } number={ BLOCK_NUMBER } hash={ BLOCK_HASH }/>);

    expect(screen.getByRole('link')).toHaveProperty('href', `https://testnet-explorer.optimism.io/block/${ BLOCK_HASH }`);
    expect(screen.getByText(BLOCK_NUMBER)).toBeTruthy();
  });

  it('links to the local block page for the current chain', () => {
    render(<BlockEntityInterchain chain={ currentChain } number={ BLOCK_NUMBER } hash={ BLOCK_HASH }/>);

    expect(screen.getByRole('link')).toHaveProperty('href', `http://localhost:3000/block/${ BLOCK_HASH }`);
  });

  it('renders the number as plain text when the chain has no explorer', () => {
    render(<BlockEntityInterchain chain={ explorerlessChain } number={ BLOCK_NUMBER } hash={ BLOCK_HASH }/>);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText(BLOCK_NUMBER)).toBeTruthy();
  });

  it('renders the number as plain text when the chain is unknown', () => {
    render(<BlockEntityInterchain chain={ undefined } number={ BLOCK_NUMBER } hash={ BLOCK_HASH }/>);

    expect(screen.queryByRole('link')).toBeNull();
  });
});
