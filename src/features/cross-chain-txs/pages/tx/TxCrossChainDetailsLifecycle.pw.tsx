import { VStack } from '@chakra-ui/react';
import React from 'react';

import * as crossChainConfigMock from 'src/features/cross-chain-txs/mocks/config';
import * as opInteropMock from 'src/features/cross-chain-txs/mocks/op-interop';
import * as crossChainTransfersMock from 'src/features/cross-chain-txs/mocks/transfers';
import * as crossChainTxMock from 'src/features/cross-chain-txs/mocks/txs';

import { ENVS_MAP } from 'playwright/fixtures/mockEnvs';
import { test, expect } from 'playwright/lib';

import TxCrossChainDetailsLifecycle from './TxCrossChainDetailsLifecycle';

test.beforeEach(async({ mockEnvs, mockAssetResponse }) => {
  await mockEnvs([
    ...ENVS_MAP.crossChainTxs,
    [ 'NEXT_PUBLIC_NETWORK_ID', crossChainConfigMock.config[0].id ],
  ]);
  await mockAssetResponse(crossChainConfigMock.config[0].logo as string, './playwright/mocks/duck.png');
  await mockAssetResponse(crossChainConfigMock.config[1].logo as string, './playwright/mocks/goose.png');
  await mockAssetResponse(crossChainTransfersMock.transferA.source_token.icon_url as string, './playwright/mocks/image_s.jpg');
});

test('successful tx +@mobile +@dark-mode', async({ render }) => {

  const component = await render(<TxCrossChainDetailsLifecycle data={ crossChainTxMock.base }/>);

  await expect(component).toHaveScreenshot();
});

test('initiated tx', async({ render }) => {
  const component = await render(<TxCrossChainDetailsLifecycle data={ crossChainTxMock.pending }/>);

  await expect(component).toHaveScreenshot();
});

test('failed on first step', async({ render }) => {
  const component = await render(<TxCrossChainDetailsLifecycle data={{
    ...crossChainTxMock.failed,
    destination_transaction_hash: undefined,
  }}/>);

  await expect(component).toHaveScreenshot();
});

test('OP interop message states +@mobile', async({ render }) => {
  const component = await render(
    <VStack gap={ 6 } alignItems="stretch">
      <TxCrossChainDetailsLifecycle data={ opInteropMock.awaitingRelay }/>
      <TxCrossChainDetailsLifecycle data={ opInteropMock.relayReplaced }/>
      <TxCrossChainDetailsLifecycle data={ opInteropMock.bothPendingFinality }/>
      <TxCrossChainDetailsLifecycle data={ opInteropMock.sourceReplaced }/>
    </VStack>,
  );

  await expect(component).toHaveScreenshot();
});
