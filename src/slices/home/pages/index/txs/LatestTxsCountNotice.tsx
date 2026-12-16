// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import SocketNewItemsNotice from 'src/api/socket/SocketNewItemsNotice';

import useNewTxsSocket from 'src/slices/tx/hooks/useTxsSocketTypeAll';

import { LATEST_TXS_TABLE_MIN_WIDTH } from './LatestTxsItem';

interface Props {
  readonly url: string;
  readonly isLoading: boolean;
}

const LatestTxsCountNotice = ({ url, isLoading }: Props) => {
  const { num, showErrorAlert } = useNewTxsSocket({ type: 'txs_home', isLoading });

  return (
    <SocketNewItemsNotice
      borderBottomRadius={ 0 }
      minW={ LATEST_TXS_TABLE_MIN_WIDTH }
      url={ url }
      num={ num }
      showErrorAlert={ showErrorAlert }
      isLoading={ isLoading }
    />
  );
};

export default React.memo(LatestTxsCountNotice);
