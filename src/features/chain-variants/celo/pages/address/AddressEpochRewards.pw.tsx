import { Box } from '@chakra-ui/react';
import React from 'react';

import { tokenInfo } from 'src/slices/token/mocks/info';

import { epochRewards } from 'src/features/chain-variants/celo/mocks/epoch-rewards';
import * as csvExportMock from 'src/features/csv-export/mocks';

import { test, expect } from 'playwright/lib';

import AddressEpochRewards from './AddressEpochRewards';

const ADDRESS_HASH = '0x1234';
const hooksConfig = {
  router: {
    query: { hash: ADDRESS_HASH },
  },
};

test('base view', async({ render, mockApiResponse, mockAssetResponse }) => {
  await mockAssetResponse(tokenInfo.icon_url as string, './playwright/mocks/image_s.jpg');
  await mockApiResponse('core:config_csv_export', csvExportMock.config);
  await mockApiResponse('core:address_epoch_rewards', epochRewards, { pathParams: { hash: ADDRESS_HASH } });
  const component = await render(
    <Box pt={{ base: '134px', lg: 6 }}>
      <AddressEpochRewards/>
    </Box>,
    { hooksConfig },
  );
  await expect(component).toHaveScreenshot();
});
