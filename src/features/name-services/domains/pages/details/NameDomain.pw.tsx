import React from 'react';

import * as ensDomainMock from 'src/features/name-services/domains/mocks/domain';
import * as ensDomainEventsMock from 'src/features/name-services/domains/mocks/events';

import { test, expect } from 'playwright/lib';

import NameDomain from './NameDomain';

test('details tab', async({ render, mockTextAd, mockApiResponse, mockAssetResponse }) => {
  await mockTextAd();
  await mockApiResponse('bens:domain_info', ensDomainMock.ensDomainA, {
    pathParams: { name: ensDomainMock.ensDomainA.name },
    queryParams: { protocol_id: 'ens' },
  });
  await mockAssetResponse(ensDomainMock.ensDomainA.protocol?.icon_url as string, './playwright/mocks/image_s.jpg');

  const component = await render(
    <NameDomain/>,
    { hooksConfig: {
      router: {
        query: { name: ensDomainMock.ensDomainA.name },
      },
    } },
  );
  await expect(component).toHaveScreenshot();
});

test('history tab', async({ render, mockTextAd, mockApiResponse, mockAssetResponse }) => {
  await mockTextAd();
  await mockApiResponse('bens:domain_info', ensDomainMock.ensDomainA, {
    pathParams: { name: ensDomainMock.ensDomainA.name },
    queryParams: { protocol_id: 'ens' },
  });
  await mockApiResponse('bens:domain_events', {
    items: [
      ensDomainEventsMock.ensDomainEventA,
      ensDomainEventsMock.ensDomainEventB,
    ],
    next_page_params: {
      page_token: `42_${ ensDomainEventsMock.ensDomainEventB.transaction_hash }`,
      page_size: 50,
    },
  }, {
    pathParams: { name: ensDomainMock.ensDomainA.name },
    queryParams: { protocol_id: 'ens' },
  });
  await mockAssetResponse(ensDomainMock.ensDomainA.protocol?.icon_url as string, './playwright/mocks/image_s.jpg');
  const component = await render(
    <NameDomain/>,
    { hooksConfig: {
      router: {
        query: { name: ensDomainMock.ensDomainA.name, tab: 'history' },
      },
    } },
  );
  await expect(component).toHaveScreenshot();
});
