// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import SocketNewItemsNotice from 'src/api/socket/SocketNewItemsNotice';

import useGradualIncrement from 'src/shared/numbers/useGradualIncrement';

import { LATEST_TXS_TABLE_MIN_WIDTH } from './LatestTxsItem';

interface Props {
  overflow: number;
  url: string;
  isLoading: boolean;
}

const LatestTxsDegradedNewItems = ({ overflow, url, isLoading }: Props) => {
  const [ num, incrementNum ] = useGradualIncrement(0);
  const countedOverflowRef = React.useRef(0);

  React.useEffect(() => {
    if (!isLoading && overflow > countedOverflowRef.current) {
      incrementNum(overflow - countedOverflowRef.current);
      countedOverflowRef.current = overflow;
    }
  }, [ isLoading, overflow, incrementNum ]);

  return (
    <SocketNewItemsNotice
      borderBottomRadius={ 0 }
      minW={ LATEST_TXS_TABLE_MIN_WIDTH }
      num={ num }
      url={ url }
      showErrorAlert={ false }
      isLoading={ isLoading }
    />
  );
};

export default React.memo(LatestTxsDegradedNewItems);
