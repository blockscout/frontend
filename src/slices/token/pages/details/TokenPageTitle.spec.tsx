// SPDX-License-Identifier: LicenseRef-Blockscout
// @vitest-environment jsdom

import type { UseQueryResult } from '@tanstack/react-query';
import React from 'react';

import type { schemas } from '@blockscout/api-types';
import type * as contractsInfo from '@blockscout/contracts-info-types';
import type { AddressMetadataInfo, AddressMetadataTagApi } from 'src/features/address-metadata/types/api';

import type { ResourceError } from 'src/api/resources';

import { tokenInfo } from 'src/slices/token/mocks/info';

import { hiddenProtocolTagWithMeta, protocolTag, serviceTagWithMeta } from 'src/features/address-metadata/mocks/tags';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, screen, waitFor } from 'vitest/lib';
import withEnvs from 'vitest/utils/mockEnvs';

const SERVICE_BUTTON_TEXT = 'Buy on Goose portal';
const PROTOCOL_BUTTON_TEXT = 'Buy on Duck portal';

const envs: Array<[ string, string ]> = [
  [ 'NEXT_PUBLIC_METADATA_SERVICE_API_HOST', 'https://localhost:3007' ],
];

type TokenQuery = UseQueryResult<schemas['Token'], ResourceError<unknown>>;

const tokenQuery = { data: tokenInfo } as TokenQuery;
const verifiedInfoQuery = { data: {} } as UseQueryResult<contractsInfo.TokenInfo, ResourceError<unknown>>;
const addressQuery = {} as UseQueryResult<schemas['Address'], ResourceError<unknown>>;

function metadataInfo(tags: Array<AddressMetadataTagApi>): AddressMetadataInfo {
  return {
    addresses: {
      [ tokenInfo.address_hash.toLowerCase() ]: {
        tags: tags.map((tag) => ({ ...tag, meta: tag.meta ? JSON.stringify(tag.meta) : null })),
        reputation: null,
      },
    },
  };
}

function mockMetadata(tags: Array<AddressMetadataTagApi>): void {
  fetchMock.mockResponse((request) => request.url.includes('/metadata') ?
    { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(metadataInfo(tags)) } :
    { status: 404, body: '{}' },
  );
}

async function renderTitle(query = tokenQuery): Promise<void> {
  const { render } = await import('vitest/lib');
  const { 'default': TokenPageTitle } = await import('./TokenPageTitle');
  render(
    <TokenPageTitle
      tokenQuery={ query }
      addressQuery={ addressQuery }
      verifiedInfoQuery={ verifiedInfoQuery }
      hash={ tokenInfo.address_hash }
    />,
  );
  await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(0));
}

beforeEach(() => {
  fetchMock.resetMocks();
});

afterEach(() => {
  cleanup();
});

describe('app action button', () => {
  it('shows the button of a service tag and never shows the tag itself', async() => {
    await withEnvs(envs, async() => {
      mockMetadata([ protocolTag, serviceTagWithMeta ]);
      await renderTitle();

      const button = await screen.findByRole('link', { name: new RegExp(SERVICE_BUTTON_TEXT) });
      expect(button.getAttribute('href')).toContain(`https://portal.goose.io/swap?chainId=`);
      expect(button.getAttribute('href')).toContain(`token=${ tokenInfo.address_hash.toLowerCase() }`);
      expect(screen.getByText(protocolTag.name)).toBeTruthy();
      expect(screen.queryByText(serviceTagWithMeta.name)).toBeNull();
    });
  });

  it('shows the button of a service tag on a non-ERC-20 token', async() => {
    await withEnvs(envs, async() => {
      mockMetadata([ serviceTagWithMeta ]);
      await renderTitle({ data: { ...tokenInfo, type: 'ERC-721' } } as TokenQuery);

      expect(await screen.findByText(SERVICE_BUTTON_TEXT)).toBeTruthy();
    });
  });

  it('prefers the button of a service tag over the one of a protocol tag', async() => {
    await withEnvs(envs, async() => {
      mockMetadata([ hiddenProtocolTagWithMeta, serviceTagWithMeta ]);
      await renderTitle();

      expect(await screen.findByText(SERVICE_BUTTON_TEXT)).toBeTruthy();
      expect(screen.queryByText(PROTOCOL_BUTTON_TEXT)).toBeNull();
    });
  });

  it('shows no button on a token whose tags carry no app action', async() => {
    await withEnvs(envs, async() => {
      mockMetadata([ protocolTag ]);
      await renderTitle();

      expect(await screen.findByText(protocolTag.name)).toBeTruthy();
      expect(screen.queryByText(SERVICE_BUTTON_TEXT)).toBeNull();
      expect(screen.queryByText(PROTOCOL_BUTTON_TEXT)).toBeNull();
    });
  });
});
