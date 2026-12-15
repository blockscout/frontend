// @vitest-environment jsdom
// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';

import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from 'vitest/lib';

import SearchResultItemDomain from './SearchResultItemDomain';

const ADDRESS = '0xd789a607CEac2f0E14867de4EB15b15C9FFB5859';

const DOMAIN: multichain.Domain = {
  address: ADDRESS,
  name: '1111.eth',
  protocol: undefined,
};

describe('SearchResultItemDomain', () => {
  afterEach(cleanup);

  it('links the domain to its resolved address', () => {
    render(<SearchResultItemDomain data={ DOMAIN }/>);

    expect(screen.getByRole('link')).toHaveProperty('href', `http://localhost:3000/address/${ ADDRESS }`);
  });

  it('shows the domain as plain text when it resolves to no address', () => {
    render(<SearchResultItemDomain data={{ ...DOMAIN, address: undefined }}/>);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('1111.eth')).toBeTruthy();
  });
});
