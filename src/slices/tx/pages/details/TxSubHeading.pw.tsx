import React from 'react';

import type { TxQuery } from 'src/slices/tx/hooks/useTxQuery';
import * as txMock from 'src/slices/tx/mocks/details';

import { generateAddressMetadataInfo, protocolTag } from 'src/features/address-metadata/mocks/tags';
import { txInterpretation } from 'src/features/tx-interpretation/blockscout/mocks';
import { transaction as novesTransaction } from 'src/features/tx-interpretation/noves/mocks';

import config from 'src/config';

import { ENVS_MAP } from 'playwright/fixtures/mockEnvs';
import { test, expect } from 'playwright/lib';

import TxSubHeading from './TxSubHeading';

const hash = '0x62d597ebcf3e8d60096dd0363bc2f0f5e2df27ba1dacd696c51aa7c9409f3193';

const hooksConfig = {
  router: {
    pathname: '/tx/[hash]',
    query: { hash },
  },
};

const txQuery = {
  data: txMock.base,
  isPlaceholderData: false,
  isError: false,
} as TxQuery;

const recipientHash = txMock.base.to?.hash as string;

const addressMetadataQueryParams = {
  addresses: [ recipientHash ],
  chainId: config.chain.id,
  tagsLimit: '20',
};

test('no interpretation +@mobile', async({ render }) => {
  const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txQuery }/>, { hooksConfig });
  await expect(component).toHaveScreenshot();
});

test('transaction with a tag', async({ render }) => {
  const component = await render(<TxSubHeading hash={ hash } hasTag txQuery={ txQuery }/>, { hooksConfig });
  await expect(component).toHaveScreenshot();
});

test('keeps the receipt next to the actions menu without alternative explorers', async({ render, mockEnvs }) => {
  await mockEnvs([ [ 'NEXT_PUBLIC_NETWORK_EXPLORERS', '' ] ]);
  const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txQuery }/>, { hooksConfig });

  const actionsMenuBox = await component.getByRole('button', { name: 'Add private tag' }).boundingBox();
  const receiptBox = await component.getByRole('link', { name: 'Receipt' }).boundingBox();
  const gap = (receiptBox?.x ?? 0) - ((actionsMenuBox?.x ?? 0) + (actionsMenuBox?.width ?? 0));
  expect(gap).toBeLessThan(16);
});

test.describe('blockscout provider', () => {
  test.beforeEach(async({ mockEnvs }) => {
    await mockEnvs(ENVS_MAP.txInterpretation);
  });

  test('with interpretation +@mobile +@dark-mode', async({ render, mockApiResponse }) => {
    await mockApiResponse('core:tx_interpretation', txInterpretation, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('with interpretation and recipient name +@mobile', async({ render, mockApiResponse }) => {
    const newTxQuery = { ...txQuery, data: txMock.withRecipientName } as TxQuery;
    await mockApiResponse('core:tx_interpretation', txInterpretation, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ newTxQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('with interpretation and recipient ENS domain +@mobile', async({ render, mockApiResponse }) => {
    const newTxQuery = { ...txQuery, data: txMock.withRecipientEns } as TxQuery;
    await mockApiResponse('core:tx_interpretation', txInterpretation, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ newTxQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('with interpretation and recipient name tag +@mobile', async({ render, mockApiResponse }) => {
    const newTxQuery = { ...txQuery, data: txMock.withRecipientNameTag } as TxQuery;
    await mockApiResponse('core:tx_interpretation', txInterpretation, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ newTxQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('with interpretation and view all link +@mobile', async({ render, mockApiResponse }) => {
    await mockApiResponse(
      'core:tx_interpretation',
      { data: { summaries: [ ...txInterpretation.data.summaries, ...txInterpretation.data.summaries ] } },
      { pathParams: { hash } },
    );
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('no interpretation, has method called', async({ render, mockApiResponse }) => {
    const newTxQuery = { ...txQuery, data: { ...txMock.withRecipientContract, status: 'error' } } as TxQuery;
    const metadataResponse = generateAddressMetadataInfo(recipientHash, protocolTag);
    await mockApiResponse('metadata:info', metadataResponse, { queryParams: addressMetadataQueryParams });
    await mockApiResponse('core:tx_interpretation', { data: { summaries: [] } }, { pathParams: { hash } });

    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ newTxQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });

  test('no interpretation (pending)', async({ render, mockApiResponse }) => {
    const txPendingQuery = {
      data: txMock.pending,
      isPlaceholderData: false,
      isError: false,
    } as TxQuery;
    await mockApiResponse('core:tx_interpretation', { data: { summaries: [] } }, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txPendingQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });
});

test.describe('noves provider', () => {
  test.beforeEach(async({ mockEnvs }) => {
    await mockEnvs([ [ 'NEXT_PUBLIC_TRANSACTION_INTERPRETATION_PROVIDER', 'noves' ] ]);
  });

  test('with interpretation +@mobile +@dark-mode', async({ render, mockApiResponse }) => {
    await mockApiResponse('core:noves_transaction', novesTransaction, { pathParams: { hash } });
    const component = await render(<TxSubHeading hash={ hash } hasTag={ false } txQuery={ txQuery }/>, { hooksConfig });
    await expect(component).toHaveScreenshot();
  });
});
