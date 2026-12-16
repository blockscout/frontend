// SPDX-License-Identifier: LicenseRef-Blockscout

import { useQueryClient } from '@tanstack/react-query';
import React from 'react';

import type { SocketMessage } from 'src/api/socket/types';

import { getResourceKey } from 'src/api/hooks/useApiQuery';
import type { ResourcePayload } from 'src/api/resources';
import useSocketChannel from 'src/api/socket/useSocketChannel';
import useSocketMessage from 'src/api/socket/useSocketMessage';

import { prependTxsFeedBatch } from 'src/slices/home/utils/txs-real-time-feed';

interface Params {
  readonly maxNum: number;
  readonly isDisabled: boolean;
}

interface HomeTxsFeedSocket {
  readonly showErrorAlert: boolean;
}

export function useHomeTxsFeedSocket({ maxNum, isDisabled }: Params): HomeTxsFeedSocket {
  const queryClient = useQueryClient();
  const [ showErrorAlert, setShowErrorAlert ] = React.useState(false);
  const [ prevIsDisabled, setPrevIsDisabled ] = React.useState(isDisabled);

  if (isDisabled !== prevIsDisabled) {
    setPrevIsDisabled(isDisabled);
    setShowErrorAlert(false);
  }

  const handleNewTxsMessage: SocketMessage.NewTxsFeed['handler'] = React.useCallback((payload) => {
    queryClient.setQueryData(
      getResourceKey('core:homepage_txs'),
      (prevData: ResourcePayload<'core:homepage_txs'> | undefined) => prependTxsFeedBatch(prevData, payload.transactions, maxNum),
    );
  }, [ queryClient, maxNum ]);

  const handleSocketFailure = React.useCallback(() => {
    setShowErrorAlert(true);
  }, []);

  const handleJoin = React.useCallback(() => {
    setShowErrorAlert(false);
  }, []);

  const channel = useSocketChannel({
    topic: 'transactions:new_transaction_feed',
    onJoin: handleJoin,
    onSocketClose: handleSocketFailure,
    onSocketError: handleSocketFailure,
    isDisabled,
  });

  useSocketMessage({
    channel,
    event: 'transaction',
    handler: handleNewTxsMessage,
  });

  return { showErrorAlert };
}
