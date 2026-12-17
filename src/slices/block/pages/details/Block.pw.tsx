import React from 'react';
import { numberToHex } from 'viem';

import * as blockMock from 'src/slices/block/mocks/details';
import * as rpcMock from 'src/slices/block/mocks/rpc';

import config from 'src/config';

import { ENVS_MAP } from 'playwright/fixtures/mockEnvs';
import { test, expect } from 'playwright/lib';

import Block from './Block';

const height = String(blockMock.base.height);
const hooksConfig = {
  router: {
    query: { height_or_hash: height },
  },
};

test.beforeEach(async({ mockTextAd }) => {
  await mockTextAd();
});

test('degradation view, details tab', async({ render, mockApiResponse, mockRpcResponse, mockEnvs, page }) => {
  test.slow();
  await mockEnvs(ENVS_MAP.dataAvailability);
  await mockApiResponse('core:block', null as never, { pathParams: { height_or_hash: height }, status: 500 });
  await mockRpcResponse([
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ 'latest', false ],
      ReturnType: {
        ...rpcMock.rpcBlockBase,
        number: String(Number(height) + 1_000) as `0x${ string }`,
      },
    },
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ numberToHex(Number(height)), true ],
      ReturnType: rpcMock.rpcBlockBase,
    },
    {
      Method: 'eth_feeHistory',
      Parameters: [ '0x1', rpcMock.rpcBlockBase.number as `0x${ string }`, [] ],
      ReturnType: rpcMock.rpcFeeHistory,
    },
  ]);

  const component = await render(<Block/>, { hooksConfig });
  await page.waitForResponse(config.chain.rpcUrls[0]);

  await expect(component).toHaveScreenshot();
});

test('degradation view, txs tab', async({ render, mockApiResponse, mockRpcResponse, page }) => {
  test.slow();
  const hooksConfig = {
    router: {
      query: { height_or_hash: height, tab: 'txs' },
    },
  };

  await mockApiResponse('core:block', blockMock.base, { pathParams: { height_or_hash: height } });
  await mockApiResponse('core:block_txs', null as never, { pathParams: { height_or_hash: height }, status: 500 });
  await mockRpcResponse([
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ 'latest', false ],
      ReturnType: {
        ...rpcMock.rpcBlockWithTxsInfo,
        number: String(Number(height) + 1_000) as `0x${ string }`,
      },
    },
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ numberToHex(Number(height)), true ],
      ReturnType: rpcMock.rpcBlockWithTxsInfo,
    },
  ]);

  const component = await render(<Block/>, { hooksConfig });
  await page.waitForResponse(config.chain.rpcUrls[0]);

  await expect(component).toHaveScreenshot();
});

test('degradation view, withdrawals tab', async({ render, mockApiResponse, mockRpcResponse, mockEnvs, page }) => {
  test.slow();
  const hooksConfig = {
    router: {
      query: { height_or_hash: height, tab: 'withdrawals' },
    },
  };

  await mockEnvs(ENVS_MAP.beaconChain);
  await mockApiResponse('core:block', blockMock.withWithdrawals, { pathParams: { height_or_hash: height } });
  await mockApiResponse('core:block_withdrawals', null as never, { pathParams: { height_or_hash: height }, status: 500 });
  await mockRpcResponse([
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ 'latest', false ],
      ReturnType: {
        ...rpcMock.rpcBlockBase,
        number: String(Number(height) + 1_000) as `0x${ string }`,
      },
    },
    {
      Method: 'eth_getBlockByNumber',
      Parameters: [ numberToHex(Number(height)), true ],
      ReturnType: rpcMock.rpcBlockBase,
    },
  ]);

  const component = await render(<Block/>, { hooksConfig });
  await page.waitForResponse(config.chain.rpcUrls[0]);

  await expect(component).toHaveScreenshot();
});
