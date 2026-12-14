import React from 'react';

import * as addressParamMocks from 'src/slices/address/mocks/address-param';
import * as logMocks from 'src/slices/log/mocks/log';

import { test, expect } from 'playwright/lib';

import LogItem from './LogItem';

test('with a known event +@mobile +@dark-mode', async({ render }) => {
  const component = await render(
    <LogItem
      type="transaction"
      data={{
        ...logMocks.withTupleArrayAbi,
        address: { ...addressParamMocks.withName, is_verified: true },
      }}
    />,
  );
  await expect(component).toHaveScreenshot();
});

test('without decoded input data +@mobile', async({ render }) => {
  const component = await render(
    <LogItem
      type="transaction"
      data={{
        ...logMocks.base,
        decoded: null,
        address: addressParamMocks.withoutName,
        block_timestamp: null,
      }}

    />,
  );
  await expect(component).toHaveScreenshot();
});

test('with a call signature only and empty data', async({ render }) => {
  const component = await render(
    <LogItem
      type="transaction"
      data={{
        ...logMocks.withEmptyData,
        address: { ...addressParamMocks.withName, is_verified: true },
      }}
    />,
  );
  await expect(component).toHaveScreenshot();
});

const NARROW_PHONE_WIDTH = 340;

test('shows every address whole on a narrow phone -@default +@mobile', async({ render, page }) => {
  await page.setViewportSize({ width: NARROW_PHONE_WIDTH, height: 812 });
  const component = await render(<LogItem type="transaction" data={ logMocks.withAddressTopics }/>);

  await expect.poll(() => component.evaluate((root) => {
    return Array.from(root.querySelectorAll('a[href*="/address/"] > div'))
      .filter((element) => element.scrollWidth > element.clientWidth)
      .map((element) => element.textContent);
  })).toEqual([]);
});

test('with default data type', async({ render }) => {
  const component = await render(
    <LogItem
      type="address"
      data={{
        ...logMocks.base,
        decoded: null,
        address: addressParamMocks.withoutName,
        data: '0x6475636b',
        block_timestamp: '2022-02-02T12:00:00Z',
        transaction_hash: '0x404bd417203769f968aacb1d66211510db86b81303b0c68283b4eb4572e6845c',
      }}
      defaultDataType="UTF-8"
    />,
  );
  await expect(component).toHaveScreenshot();
});
