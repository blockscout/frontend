// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, Text } from '@chakra-ui/react';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import useApiQuery from 'src/api/hooks/useApiQuery';
import SocketNewItemsNotice from 'src/api/socket/SocketNewItemsNotice';

import { AddressHighlightProvider } from 'src/slices/address/contexts/address-highlight';
import { useHomeTxsRealTimeFeedContext } from 'src/slices/home/contexts/txs-real-time-feed-context';
import { useHomeTxsFeedSocket } from 'src/slices/home/hooks/useHomeTxsFeedSocket';
import { TX } from 'src/slices/tx/stubs/tx';

import useInitialList from 'src/shared/lists/useInitialList';
import { route } from 'src/shared/router/routes';

import { Link } from 'src/toolkit/chakra/link';
import { TableBody, TableContainerScrollable, TableRoot } from 'src/toolkit/chakra/table';

import LatestTxsCountNotice from './LatestTxsCountNotice';
import LatestTxsDegraded from './LatestTxsDegraded';
import LatestTxsItem, { LATEST_TXS_TABLE_MIN_WIDTH } from './LatestTxsItem';

const EMPTY_TXS: Array<schemas['Transaction']> = [];

const getTxHash = (tx: schemas['Transaction']): string => tx.hash;

const LatestTxs = () => {
  const txsCount = 5;
  const { isOn: isRealTimeFeedOn } = useHomeTxsRealTimeFeedContext();
  const { data, isPlaceholderData, isError } = useApiQuery('core:homepage_txs', {
    queryOptions: {
      placeholderData: Array(txsCount).fill(TX),
    },
  });

  const initialList = useInitialList({
    data: data ?? EMPTY_TXS,
    idFn: getTxHash,
    enabled: !isPlaceholderData,
  });

  const isInitialListCaptured = initialList.list.length > 0;

  const feedSocket = useHomeTxsFeedSocket({
    maxNum: txsCount,
    isDisabled: !isRealTimeFeedOn || isPlaceholderData || isError,
  });

  if (isError) {
    return <LatestTxsDegraded maxNum={ txsCount }/>;
  }

  if (data) {
    const txsUrl = route({ pathname: `/txs` });
    const notice = (() => {
      if (!isRealTimeFeedOn) {
        return <LatestTxsCountNotice url={ txsUrl } isLoading={ isPlaceholderData }/>;
      }

      if (feedSocket.showErrorAlert) {
        return (
          <SocketNewItemsNotice
            borderBottomRadius={ 0 }
            minW={ LATEST_TXS_TABLE_MIN_WIDTH }
            showErrorAlert
          />
        );
      }

      return null;
    })();

    return (
      <>
        <AddressHighlightProvider>
          <Box mb={ 3 } textStyle="sm">
            <TableContainerScrollable>
              { notice }
              <TableRoot minW={ LATEST_TXS_TABLE_MIN_WIDTH }>
                <TableBody { ...(notice ? {} : { borderTopWidth: '1px', borderColor: 'border.divider' }) }>
                  { data.slice(0, txsCount).map(((tx, index) => (
                    <LatestTxsItem
                      key={ tx.hash + (isPlaceholderData ? index : '') }
                      tx={ tx }
                      isLoading={ isPlaceholderData }
                      animation={ isInitialListCaptured ? initialList.getAnimationProp(tx) : undefined }
                    />
                  ))) }
                </TableBody>
              </TableRoot>
            </TableContainerScrollable>
          </Box>
        </AddressHighlightProvider>
        <Flex justifyContent="center">
          <Link textStyle="sm" loading={ isPlaceholderData } href={ txsUrl }>View all transactions</Link>
        </Flex>
      </>
    );
  }

  return <Text>No latest transactions found.</Text>;
};

export default LatestTxs;
