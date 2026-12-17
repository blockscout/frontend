// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { retry } from 'src/api/hooks/useQueryClientConfig';

import { TX_ITEM } from 'src/slices/tx/stubs/tx';

import { isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import type { ApiPaginatedQueryResult } from 'src/shared/pagination/useApiPaginatedQuery';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';

import { SECOND } from 'src/toolkit/utils/consts';

import type { BlockQuery } from './useBlockQuery';
import useRpcBlockTxsQuery from './useRpcBlockTxsQuery';

export type BlockTxsQuery = ApiPaginatedQueryResult<'core:block_txs'> & {
  isDegradedData: boolean;
};

interface Params {
  heightOrHash: string;
  blockQuery: BlockQuery;
  tab: string;
}

export default function useBlockTxsQuery({ heightOrHash, blockQuery, tab }: Params): BlockTxsQuery {
  const [ isRefetchEnabled, setRefetchEnabled ] = React.useState(false);

  const apiQuery = useApiPaginatedQuery({
    resourceName: 'core:block_txs',
    pathParams: { height_or_hash: heightOrHash },
    options: {
      enabled: Boolean(tab === 'txs' && !blockQuery.isPlaceholderData && !blockQuery.isDegradedData),
      placeholderData: generateListStub<'core:block_txs'>(TX_ITEM, 50, { next_page_params: {
        block_number: 9004925,
        index: 49,
        items_count: 50,
      } }),
      refetchOnMount: false,
      retry: (failureCount, error) => {
        if (isRefetchEnabled) {
          return false;
        }

        return retry(failureCount, error);
      },
      refetchInterval: (): number | false => {
        return isRefetchEnabled ? 15 * SECOND : false;
      },
    },
  });

  const rpcQuery = useRpcBlockTxsQuery({
    heightOrHash,
    enabled: isPublicClientAvailable && tab === 'txs' && (blockQuery.isDegradedData || apiQuery.isError || apiQuery.errorUpdateCount > 0),
    txType: undefined,
    apiQuery,
  });

  React.useEffect(() => {
    if (apiQuery.isPlaceholderData || !isPublicClientAvailable) {
      return;
    }

    if (apiQuery.isError && apiQuery.errorUpdateCount === 1) {
      setRefetchEnabled(true);
    } else if (!apiQuery.isError) {
      setRefetchEnabled(false);
    }
  }, [ apiQuery.errorUpdateCount, apiQuery.isError, apiQuery.isPlaceholderData ]);

  React.useEffect(() => {
    if (!rpcQuery.isPlaceholderData && !rpcQuery.data) {
      setRefetchEnabled(false);
    }
  }, [ rpcQuery.data, rpcQuery.isPlaceholderData ]);

  const isRpcQuery = Boolean((
    blockQuery.isDegradedData ||
    ((apiQuery.isError || apiQuery.isPlaceholderData) && apiQuery.errorUpdateCount > 0)
  ) && rpcQuery.data && isPublicClientAvailable);

  const query = isRpcQuery ? rpcQuery : apiQuery;

  return {
    ...query,
    isDegradedData: isRpcQuery,
  };
}
