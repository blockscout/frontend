import { Flex } from '@chakra-ui/react';
import React from 'react';

import { test, expect } from 'playwright/lib';

import LogTopic from './LogTopic';

const ADDRESS_TOPIC = '0x000000000000000000000000d789a607ceac2f0e14867de4eb15b15c9ffb5859';
const NUMBER_TOPIC = '0x0000000000000000000000000000000000000000000000000000000005001bcf';
const BOOL_TOPIC = '0x0000000000000000000000000000000000000000000000000000000000000001';
const HASH_TOPIC = '0xe835d1028984e9e6e7d016b77164eacbcc6cc061e9333c0b37982b504f7ea791';

test('address view +@mobile -@default', async({ render, page }) => {
  const component = await render(<LogTopic hex={ ADDRESS_TOPIC } index={ 42 }/>);
  await component.getByRole('combobox').click();
  await page.getByRole('option', { name: /address/i }).click();

  await expect(component).toHaveScreenshot();
});

test('hex view +@mobile -@default', async({ render, page }) => {
  const component = await render(<LogTopic hex={ ADDRESS_TOPIC } index={ 42 }/>);
  await component.getByRole('combobox').click();
  await page.getByRole('option', { name: /hex/i }).click();

  await expect(component).toHaveScreenshot();
});

test('named topics of every option set +@mobile +@dark-mode', async({ render }) => {
  const component = await render(
    <Flex flexDir="column" gap={ 2 }>
      <LogTopic hex={ HASH_TOPIC } index={ 0 }/>
      <LogTopic hex={ ADDRESS_TOPIC } index={ 1 } parameter={{ name: 'offerer', type: 'address' }}/>
      <LogTopic hex={ NUMBER_TOPIC } index={ 2 } parameter={{ name: 'tokenId', type: 'uint256' }}/>
      <LogTopic hex={ BOOL_TOPIC } index={ 3 } parameter={{ name: 'isActive', type: 'bool' }}/>
      <LogTopic hex={ HASH_TOPIC } index={ 4 } parameter={{ name: 'orderHash', type: 'bytes32' }}/>
    </Flex>,
  );

  await expect(component).toHaveScreenshot();
});
