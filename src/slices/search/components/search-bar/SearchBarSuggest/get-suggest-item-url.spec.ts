// SPDX-License-Identifier: LicenseRef-Blockscout

import type { SearchResultFutureBlock } from 'src/slices/search/types/client';

import * as searchMock from 'src/slices/search/mocks';

import { chainA } from 'src/shared/external-chains/mocks';

import { describe, expect, it } from 'vitest';

import { getSuggestItemUrl } from './get-suggest-item-url';

const UNAVAILABLE_CHAIN = { id: '34443', name: 'Mode' };

const FUTURE_BLOCK: SearchResultFutureBlock = {
  type: 'block',
  block_type: 'block',
  block_number: 9000000,
  block_hash: '',
  timestamp: undefined,
};

describe('getSuggestItemUrl', () => {
  it('links an item of the current chain to its page', () => {
    expect(getSuggestItemUrl(searchMock.tx1, undefined)).toBe(`/tx/${ searchMock.tx1.transaction_hash }`);
    expect(getSuggestItemUrl(searchMock.token1, undefined)).toBe(`/token/${ searchMock.token1.address_hash }`);
    expect(getSuggestItemUrl(searchMock.block1, undefined)).toBe(`/block/${ searchMock.block1.block_hash }`);
  });

  it('links an item of a cluster chain to the page scoped by that chain', () => {
    expect(getSuggestItemUrl(searchMock.tx1, chainA)).toBe(`/chain/${ chainA.slug }/tx/${ searchMock.tx1.transaction_hash }`);
    expect(getSuggestItemUrl(searchMock.token1, chainA)).toBe(`/chain/${ chainA.slug }/token/${ searchMock.token1.address_hash }`);
    expect(getSuggestItemUrl(searchMock.block1, chainA)).toBe(`/chain/${ chainA.slug }/block/${ searchMock.block1.block_hash }`);
  });

  it('links a block that does not exist yet to its countdown page', () => {
    expect(getSuggestItemUrl(FUTURE_BLOCK, undefined)).toBe('/block/countdown/9000000');
    expect(getSuggestItemUrl(FUTURE_BLOCK, chainA)).toBe(`/chain/${ chainA.slug }/block/countdown/9000000`);
  });

  it('gives no link to a transaction, a token or a block of a chain that has no pages in the app', () => {
    expect(getSuggestItemUrl(searchMock.tx1, UNAVAILABLE_CHAIN)).toBeUndefined();
    expect(getSuggestItemUrl(searchMock.token1, UNAVAILABLE_CHAIN)).toBeUndefined();
    expect(getSuggestItemUrl(searchMock.block1, UNAVAILABLE_CHAIN)).toBeUndefined();
  });

  it('keeps the link of an address whatever its chain is, as the address page is not scoped by chain', () => {
    expect(getSuggestItemUrl(searchMock.address1, UNAVAILABLE_CHAIN)).toBe(`/address/${ searchMock.address1.address_hash }`);
    expect(getSuggestItemUrl(searchMock.contract1, undefined)).toBe(`/address/${ searchMock.contract1.address_hash }`);
    expect(getSuggestItemUrl(searchMock.label1, undefined)).toBe(`/address/${ searchMock.label1.address_hash }`);
  });
});
