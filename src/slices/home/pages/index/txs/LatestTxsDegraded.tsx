// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex } from '@chakra-ui/react';
import { clamp } from 'es-toolkit';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { AddressHighlightProvider } from 'src/slices/address/contexts/address-highlight';
import { useHomeRpcDataContext } from 'src/slices/home/contexts/rpc-data-context';
import { useHomeTxsRealTimeFeedContext } from 'src/slices/home/contexts/txs-real-time-feed-context';
import { TX } from 'src/slices/tx/stubs/tx';

import { isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import { useUniqueKeys } from 'src/shared/lists/get-unique-keys';
import useInitialList from 'src/shared/lists/useInitialList';
import { route } from 'src/shared/router/routes';

import { Link } from 'src/toolkit/chakra/link';
import { TableBody, TableContainerScrollable, TableRoot } from 'src/toolkit/chakra/table';

import LatestTxsDegradedNewItems from './LatestTxsDegradedNewItems';
import LatestTxsFallback from './LatestTxsFallback';
import LatestTxsItem, { LATEST_TXS_TABLE_MIN_WIDTH } from './LatestTxsItem';

interface Props {
  maxNum: number;
}

const getBaseKey = (tx: schemas['Transaction']): string => tx.hash;

const LatestTxsDegraded = ({ maxNum }: Props) => {
  const { txs, totalTxs, isError, isLoading, enable, setIsTxsRealTime } = useHomeRpcDataContext();
  const { isOn: isRealTimeFeedOn } = useHomeTxsRealTimeFeedContext();

  React.useEffect(() => {
    setIsTxsRealTime(isRealTimeFeedOn);
  }, [ isRealTimeFeedOn, setIsTxsRealTime ]);

  React.useEffect(() => {
    enable(true, 'latest-txs');
    return () => {
      enable(false, 'latest-txs');
    };
  }, [ enable ]);

  const items = React.useMemo(() => isLoading ? Array(maxNum).fill(TX) : txs.slice(0, maxNum), [ isLoading, maxNum, txs ]);
  const keys = useUniqueKeys(items, getBaseKey);

  const initialList = useInitialList({
    data: items,
    idFn: getBaseKey,
    enabled: !isLoading,
  });
  const isInitialListCaptured = initialList.list.length > 0;

  if (isError || !isPublicClientAvailable) {
    return <LatestTxsFallback/>;
  }

  if (items.length === 0) {
    return <Box textStyle="sm">No latest transactions found.</Box>;
  }

  const txsUrl = route({ pathname: `/txs` });
  const overflow = clamp(totalTxs - maxNum, 0, Infinity);

  return (
    <>
      <AddressHighlightProvider>
        <Box mb={ 3 } textStyle="sm">
          <TableContainerScrollable>
            { !isRealTimeFeedOn && <LatestTxsDegradedNewItems overflow={ overflow } url={ txsUrl } isLoading={ isLoading }/> }
            <TableRoot minW={ LATEST_TXS_TABLE_MIN_WIDTH }>
              <TableBody { ...(isRealTimeFeedOn ? { borderTopWidth: '1px', borderColor: 'border.divider' } : {}) }>
                { items.map(((tx, index) => (
                  <LatestTxsItem
                    key={ keys[index] }
                    tx={ tx }
                    isLoading={ isLoading }
                    animation={ isInitialListCaptured ? initialList.getAnimationProp(tx) : undefined }
                  />
                ))) }
              </TableBody>
            </TableRoot>
          </TableContainerScrollable>
        </Box>
      </AddressHighlightProvider>
      <Flex justifyContent="center">
        <Link textStyle="sm" loading={ isLoading } href={ txsUrl }>View all transactions</Link>
      </Flex>
    </>
  );
};

export default React.memo(LatestTxsDegraded);
