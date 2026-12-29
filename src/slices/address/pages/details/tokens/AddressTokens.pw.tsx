import { Box } from '@chakra-ui/react';

import type { paths, schemas } from '@blockscout/api-types';

import * as addressMock from 'src/slices/address/mocks/address';
import * as statsMock from 'src/slices/chain/stats/mocks';
import * as tokensMock from 'src/slices/token/mocks/address-tokens';
import * as tokenInfo from 'src/slices/token/mocks/info';
import * as tokenInstance from 'src/slices/token/mocks/instance';
import { toTokenModel } from 'src/slices/token/utils/model';

import { ENVS_MAP } from 'src/config/test-utils/env-presets';

import * as socketServer from 'playwright/fixtures/socketServer';
import type { TestFnArgs } from 'playwright/lib';
import { devices, expect, test } from 'playwright/lib';

import AddressTokens from './AddressTokens';

const ADDRESS_HASH = addressMock.validator.hash;
const PLATE_LABEL = 'Total net worth';
const CUSTOM_TOKEN_TYPE: string = 'CUSTOM-1';

const nextPageParams = {
  items_count: 50,
  token_name: 'aaa',
  token_type: 'ERC-20' as const,
  value: 1,
  fiat_value: '1',
};

const mockAddressTokens = async(mockApiResponse: TestFnArgs['mockApiResponse'], mockAssetResponse: TestFnArgs['mockAssetResponse']) => {
  const response20: paths['/api/v2/addresses/{address_hash_param}/tokens']['get'] = {
    items: [ tokensMock.erc20a, tokensMock.erc20b, tokensMock.erc20c, tokensMock.erc20d ],
    next_page_params: nextPageParams,
  };
  const response721: paths['/api/v2/addresses/{address_hash_param}/tokens']['get'] = {
    items: [ tokensMock.erc721a, tokensMock.erc721b, tokensMock.erc721c ],
    next_page_params: nextPageParams,
  };
  const response1155: paths['/api/v2/addresses/{address_hash_param}/tokens']['get'] = {
    items: [ tokensMock.erc1155a, tokensMock.erc1155b ],
    next_page_params: nextPageParams,
  };
  const response404: paths['/api/v2/addresses/{address_hash_param}/tokens']['get'] = {
    items: [ tokensMock.erc404a, tokensMock.erc404b ],
    next_page_params: nextPageParams,
  };
  const responseFungible: paths['/api/v2/addresses/{address_hash_param}/tokens']['get'] = {
    items: [ tokensMock.erc20a, tokensMock.erc20b, tokensMock.erc20c, tokensMock.erc20d, tokensMock.erc8056 ],
    next_page_params: nextPageParams,
  };

  await mockApiResponse('core:address', addressMock.validator, { pathParams: { hash: ADDRESS_HASH } });
  await mockApiResponse('core:stats', statsMock.base);
  await mockAssetResponse(statsMock.base.coin_image as string, './playwright/mocks/image_s.jpg');
  await mockAssetResponse(tokenInfo.tokenInfoERC20a.icon_url as string, './playwright/mocks/image_s.jpg');

  // data for the net-worth plate
  await mockApiResponse('core:address_tokens', response20, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-20' } });
  await mockApiResponse('core:address_tokens', response721, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-721' } });
  await mockApiResponse('core:address_tokens', response1155, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-1155' } });
  await mockApiResponse('core:address_tokens', response404, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-404' } });
  await mockApiResponse(
    'core:address_tokens',
    { items: [], next_page_params: null },
    { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-7984' } },
  );
  await mockApiResponse(
    'core:address_tokens',
    { items: [ tokensMock.erc8056 ], next_page_params: null },
    { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-8056' } },
  );

  // data for list
  await mockApiResponse(
    'core:address_tokens',
    responseFungible,
    { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: [ 'ERC-20', 'ERC-7984', 'ERC-8056' ] } },
  );

  await mockApiResponse('core:address_nfts', tokensMock.nfts, { pathParams: { hash: ADDRESS_HASH } });
  await mockApiResponse('core:address_collections', tokensMock.collections, { pathParams: { hash: ADDRESS_HASH } });
};

test('fungible tokens +@dark-mode', async({ render, mockEnvs, mockApiResponse, mockAssetResponse, injectMetaMaskProvider }) => {
  await injectMetaMaskProvider();
  await mockEnvs([
    [ 'NEXT_PUBLIC_VIEWS_ADDRESS_NATIVE_TOKEN_ADDRESS', tokenInfo.tokenInfoERC20c.address_hash ],
    ...ENVS_MAP.additionalTokenTypes,
  ]);
  await mockAddressTokens(mockApiResponse, mockAssetResponse);

  const hooksConfig = {
    router: {
      query: { hash: ADDRESS_HASH, tab: 'tokens_erc20' },
    },
  };

  const component = await render(
    <Box pt={{ base: '134px', lg: 6 }}>
      <AddressTokens/>
    </Box>,
    { hooksConfig },
  );

  await expect(component.getByText(PLATE_LABEL)).toBeVisible();
  await expect(component.getByRole('button', { name: 'Filter' })).toBeVisible();
  await expect(component.getByRole('navigation')).toBeVisible();
  await expect(component).toHaveScreenshot();

  const erc20Row = component.getByRole('row').filter({ hasText: tokenInfo.tokenInfoERC20a.name ?? '' });
  await erc20Row.hover();
  await expect(erc20Row.getByLabel('Add token to wallet')).toBeVisible();
  await expect(erc20Row).toHaveScreenshot();
});

test('collections +@dark-mode', async({ render, mockApiResponse, mockAssetResponse }) => {
  await mockAddressTokens(mockApiResponse, mockAssetResponse);
  const hooksConfig = {
    router: {
      query: { hash: ADDRESS_HASH, tab: 'tokens_nfts' },
    },
  };

  const component = await render(
    <Box pt={{ base: '134px', lg: 6 }}>
      <AddressTokens/>
    </Box>,
    { hooksConfig },
  );

  await expect(component).toHaveScreenshot();
});

test('nfts +@dark-mode', async({ render, mockAssetResponse, mockApiResponse }) => {
  await mockAddressTokens(mockApiResponse, mockAssetResponse);
  await mockAssetResponse(tokenInstance.base.image_url as string, './playwright/mocks/image_s.jpg');

  const hooksConfig = {
    router: {
      query: { hash: ADDRESS_HASH, tab: 'tokens_nfts' },
    },
  };

  const component = await render(
    <Box pt={{ base: '134px', lg: 6 }}>
      <AddressTokens/>
    </Box>,
    { hooksConfig },
  );

  await component.getByText('List').click();

  await expect(component.getByText(PLATE_LABEL)).toBeHidden();
  await expect(component).toHaveScreenshot();
});

test.describe('mobile', () => {
  test.use({ viewport: devices['iPhone 13 Pro'].viewport });

  test('fungible tokens', async({ render, mockEnvs, mockApiResponse, mockAssetResponse }) => {
    await mockEnvs([
      [ 'NEXT_PUBLIC_VIEWS_ADDRESS_NATIVE_TOKEN_ADDRESS', tokenInfo.tokenInfoERC20c.address_hash ],
      ...ENVS_MAP.additionalTokenTypes,
    ]);
    await mockAddressTokens(mockApiResponse, mockAssetResponse);

    const hooksConfig = {
      router: {
        query: { hash: ADDRESS_HASH, tab: 'tokens_erc20' },
      },
    };

    const component = await render(
      <Box pt={{ base: '134px', lg: 6 }}>
        <AddressTokens/>
      </Box>,
      { hooksConfig },
    );

    await expect(component).toHaveScreenshot();
  });

  test('nfts', async({ render, mockAssetResponse, page, mockApiResponse }) => {
    await mockAddressTokens(mockApiResponse, mockAssetResponse);
    await mockAssetResponse(tokenInstance.base.image_url as string, './playwright/mocks/image_s.jpg');

    const hooksConfig = {
      router: {
        query: { hash: ADDRESS_HASH, tab: 'tokens_nfts' },
      },
    };

    const component = await render(
      <Box pt={{ base: '134px', lg: 6 }}>
        <AddressTokens/>
      </Box>,
      { hooksConfig },
    );

    await component.locator('button').filter({ hasText: 'List' }).click();
    await page.mouse.move(0, 0);
    await page.mouse.click(0, 0);

    await expect(component).toHaveScreenshot();
  });

  test('collections', async({ render, mockApiResponse, mockAssetResponse }) => {
    await mockAddressTokens(mockApiResponse, mockAssetResponse);
    const hooksConfig = {
      router: {
        query: { hash: ADDRESS_HASH, tab: 'tokens_nfts' },
      },
    };

    const component = await render(
      <Box pt={{ base: '134px', lg: 6 }}>
        <AddressTokens/>
      </Box>,
      { hooksConfig },
    );

    await expect(component).toHaveScreenshot();
  });
});

test.describe('update balances via socket', () => {
  test.describe.configure({ mode: 'serial' });

  test('base flow', async({ render, page, createSocket, mockApiResponse, mockAssetResponse }) => {
    test.slow();
    await mockAddressTokens(mockApiResponse, mockAssetResponse);

    const hooksConfig = {
      router: {
        query: { hash: ADDRESS_HASH, tab: 'tokens_erc20' },
      },
    };

    const response20 = {
      items: [ tokensMock.erc20a, tokensMock.erc20b ],
      next_page_params: null,
    };
    const response721 = {
      items: [ tokensMock.erc721a, tokensMock.erc721b ],
      next_page_params: null,
    };
    const response1155 = {
      items: [ tokensMock.erc1155a ],
      next_page_params: null,
    };
    const response404 = {
      items: [ tokensMock.erc404a ],
      next_page_params: null,
    };

    const erc20ApiUrl = await mockApiResponse('core:address_tokens', response20, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-20' } });
    const erc721ApiUrl = await mockApiResponse('core:address_tokens', response721, { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-721' } });
    const erc1155ApiUrl = await mockApiResponse(
      'core:address_tokens',
      response1155,
      { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-1155' } },
    );
    const erc404ApiUrl = await mockApiResponse(
      'core:address_tokens',
      response404,
      { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: 'ERC-404' } },
    );

    const component = await render(
      <Box pt={{ base: '134px', lg: 6 }}>
        <AddressTokens/>
      </Box>,
      { hooksConfig },
      { withSocket: true },
    );

    await page.waitForResponse(erc20ApiUrl);
    await page.waitForResponse(erc721ApiUrl);
    await page.waitForResponse(erc1155ApiUrl);
    await page.waitForResponse(erc404ApiUrl);

    await expect(component).toHaveScreenshot();

    const socket = await createSocket();
    const channel = await socketServer.joinChannel(socket, `addresses:${ ADDRESS_HASH.toLowerCase() }`);
    socketServer.sendMessage(socket, channel, 'updated_token_balances_erc_20', {
      overflow: false,
      token_balances: [
        {
          ...tokensMock.erc20a,
          token: {
            ...tokensMock.erc20a.token,
            exchange_rate: '0.01',
          } as schemas['Token'],
        },
        {
          ...tokensMock.erc20c,
          value: '9852000000000000',
          token: {
            ...tokensMock.erc20c.token,
            address_hash: '0xE2cf36D00C57e01371b94B4206ae2CF841931Adc',
            name: 'Tether USD',
            symbol: 'USDT',
          } as schemas['Token'],
        },
      ],
    });
    socketServer.sendMessage(socket, channel, 'updated_token_balances_erc_721', {
      overflow: false,
      token_balances: [
        {
          ...tokensMock.erc721c,
          token: {
            ...tokensMock.erc721c.token,
            exchange_rate: '20',
          } as schemas['Token'],
        },
      ],
    });

    await expect(component).toHaveScreenshot();
  });

  test('custom token type', async({ render, page, createSocket, mockApiResponse, mockEnvs, mockAssetResponse }) => {
    test.slow();

    await mockEnvs([
      [ 'NEXT_PUBLIC_NETWORK_ADDITIONAL_TOKEN_TYPES', `[{"id":"${ CUSTOM_TOKEN_TYPE }","name":"${ CUSTOM_TOKEN_TYPE }"}]` ],
    ]);
    await mockAddressTokens(mockApiResponse, mockAssetResponse);

    const hooksConfig = {
      router: {
        query: { hash: ADDRESS_HASH, tab: 'tokens_erc20' },
      },
    };

    const responseErc20AndCustom = {
      items: [ tokensMock.erc20a ],
      next_page_params: null,
    };
    const responseCustom = {
      items: [],
      next_page_params: null,
    };

    const erc20AndCustomApiUrl = await mockApiResponse(
      'core:address_tokens',
      responseErc20AndCustom,
      { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: [ 'ERC-20', CUSTOM_TOKEN_TYPE ] } },
    );
    const customApiUrl = await mockApiResponse(
      'core:address_tokens',
      responseCustom,
      { pathParams: { hash: ADDRESS_HASH }, queryParams: { type: CUSTOM_TOKEN_TYPE } },
    );

    const component = await render(
      <Box pt={{ base: '134px', lg: 6 }}>
        <AddressTokens/>
      </Box>,
      { hooksConfig },
      { withSocket: true },
    );

    await page.waitForResponse(erc20AndCustomApiUrl);
    await page.waitForResponse(customApiUrl);

    await expect(component).toHaveScreenshot();

    const customTokenBalance: schemas['TokenBalance'] = {
      ...tokensMock.erc20a,
      token: toTokenModel({
        ...tokensMock.erc20a.token,
        // the API types list only the built-in token types, not the ones an instance adds with NEXT_PUBLIC_NETWORK_ADDITIONAL_TOKEN_TYPES
        type: CUSTOM_TOKEN_TYPE as schemas['Token']['type'],
        address_hash: '0x00000000000000000000000000000000000000f2',
        name: 'Custom Token',
        symbol: 'CUSTOM',
        exchange_rate: '0.02',
      }),
      value: '1234500000000000000',
    };

    const socket = await createSocket();
    const channel = await socketServer.joinChannel(socket, `addresses:${ ADDRESS_HASH.toLowerCase() }`);
    socketServer.sendMessage(socket, channel, 'updated_token_balances_custom_1', {
      overflow: false,
      token_balances: [ customTokenBalance ],
    });

    await expect(component).toHaveScreenshot();
  });
});
