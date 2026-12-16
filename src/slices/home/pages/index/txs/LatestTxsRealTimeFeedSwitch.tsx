// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import { useHomeTxsRealTimeFeedContext } from 'src/slices/home/contexts/txs-real-time-feed-context';

import { Skeleton } from 'src/toolkit/chakra/skeleton';
import { Switch } from 'src/toolkit/chakra/switch';
import { Hint } from 'src/toolkit/components/Hint/Hint';

const LatestTxsRealTimeFeedSwitch = () => {
  const { visibility, isChecked, setIsChecked } = useHomeTxsRealTimeFeedContext();

  const handleCheckedChange = React.useCallback(({ checked }: { checked: boolean }) => {
    setIsChecked(checked);
  }, [ setIsChecked ]);

  if (visibility === 'hidden') {
    return null;
  }

  const isLoading = visibility === 'loading';

  return (
    <HStack gap={ 2 }>
      <Skeleton loading={ isLoading } display="flex">
        <Switch size="md" flexDirection="row-reverse" checked={ isChecked } onCheckedChange={ handleCheckedChange }>
          Real-time feed
        </Switch>
      </Skeleton>
      <Hint label="See the latest transactions in real time, ordered chronologically." isLoading={ isLoading }/>
    </HStack>
  );
};

export default React.memo(LatestTxsRealTimeFeedSwitch);
