import { Box } from '@chakra-ui/react';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { HomeTxsRealTimeFeedContextProvider } from 'src/slices/home/contexts/txs-real-time-feed-context';
import * as txMock from 'src/slices/tx/mocks/list';

import * as socketServer from 'playwright/fixtures/socketServer';
import { test as base, expect } from 'playwright/lib';
import * as pwConfig from 'playwright/utils/config';

import LatestTxs from './LatestTxs';

export const test = base.extend<socketServer.SocketServerFixture>({
  createSocket: socketServer.createSocket,
});

test('default view +@dark-mode', async({ render, mockApiResponse }) => {
  await mockApiResponse('core:homepage_txs', [
    txMock.base,
    txMock.withContractCreation,
    txMock.withTokenTransfer,
    txMock.withWatchListNames,
  ]);
  await mockApiResponse('core:config_backend', {});

  const component = await render(
    <HomeTxsRealTimeFeedContextProvider>
      <LatestTxs/>
    </HomeTxsRealTimeFeedContextProvider>,
  );
  await expect(component).toHaveScreenshot();
});

test.describe('small desktop', () => {
  test.use({ viewport: pwConfig.viewport.md });

  test('one tag', async({ render, mockApiResponse }) => {
    await mockApiResponse('core:homepage_txs', [
      {
        ...txMock.withProtocolTag,
        to: {
          ...txMock.withProtocolTag.to,
          metadata: {
            tags: [ {
              slug: 'aerodrome',
              name: 'Very long protocol name that should be truncated',
              tagType: 'protocol',
              ordinal: 0,
              meta: {},
            } ],
          },
        } as schemas['Address'],
      },
    ]);
    await mockApiResponse('core:config_backend', {});

    const component = await render(
      <Box maxW="800px">
        <HomeTxsRealTimeFeedContextProvider>
          <LatestTxs/>
        </HomeTxsRealTimeFeedContextProvider>
      </Box>,
    );
    await expect(component).toHaveScreenshot();
  });

  test('two or more tags', async({ render, mockApiResponse }) => {
    await mockApiResponse('core:homepage_txs', [
      txMock.withWatchListNames,
    ]);
    await mockApiResponse('core:config_backend', {});

    const component = await render(
      <Box maxW="800px">
        <HomeTxsRealTimeFeedContextProvider>
          <LatestTxs/>
        </HomeTxsRealTimeFeedContextProvider>
      </Box>,
    );
    await expect(component).toHaveScreenshot();
  });
});

test.describe('socket', () => {
  test.describe.configure({ mode: 'serial' });

  const hooksConfig = {
    router: {
      pathname: '/',
      query: {},
    },
  };

  test('new item', async({ render, mockApiResponse, createSocket }) => {
    await mockApiResponse('core:homepage_txs', [
      txMock.base,
      txMock.withContractCreation,
      txMock.withTokenTransfer,
    ]);
    await mockApiResponse('core:config_backend', {});

    const component = await render(
      <HomeTxsRealTimeFeedContextProvider>
        <LatestTxs/>
      </HomeTxsRealTimeFeedContextProvider>,
      { hooksConfig },
      { withSocket: true },
    );
    const socket = await createSocket();
    const channel = await socketServer.joinChannel(socket, 'transactions:new_transaction');
    socketServer.sendMessage(socket, channel, 'transaction', { transaction: 1 });
    await expect(component).toHaveScreenshot();
  });
});
