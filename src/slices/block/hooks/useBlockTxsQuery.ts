// SPDX-License-Identifier: LicenseRef-Blockscout

import type { UseQueryResult } from '@tanstack/react-query';
import { hashKey, useQuery } from '@tanstack/react-query';
import React from 'react';

import type { operations } from '@blockscout/api-types';

import { retry } from 'src/api/hooks/useQueryClientConfig';
import type { ResourceError } from 'src/api/resources';

import { GET_BLOCK_WITH_TRANSACTIONS } from 'src/slices/block/stubs/rpc';
import { formatBlockTxsData } from 'src/slices/block/utils/format-rpc-data';
import type { RpcBlockWithTxs } from 'src/slices/block/utils/rpc-block-query';
import { fetchRpcBlock, getRpcBlockQueryKey } from 'src/slices/block/utils/rpc-block-query';
import { TX_ITEM } from 'src/slices/tx/stubs/tx';

import { isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import type { ApiPaginatedQueryResult } from 'src/shared/pagination/useApiPaginatedQuery';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub, emptyPagination } from 'src/shared/pagination/utils';

import { SECOND } from 'src/toolkit/utils/consts';

import type { BlockQuery } from './useBlockQuery';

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

  const rpcQueryKey = getRpcBlockQueryKey(heightOrHash);
  const rpcQuery = useQuery<RpcBlockWithTxs | null, unknown, operations['BlockController.transactions']['json'] | null>({
    queryKey: rpcQueryKey,
    queryFn: () => fetchRpcBlock(heightOrHash),
    select: (block) => {
      if (!block) {
        return null;
      }

      return {
        items: formatBlockTxsData(block),
        next_page_params: null,
      };
    },
    placeholderData: GET_BLOCK_WITH_TRANSACTIONS,
    enabled: isPublicClientAvailable && tab === 'txs' && (blockQuery.isDegradedData || apiQuery.isError || apiQuery.errorUpdateCount > 0),
    retry: false,
    refetchOnMount: false,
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

  const rpcPaginatedQuery: ApiPaginatedQueryResult<'core:block_txs'> = {
    ...rpcQuery as UseQueryResult<operations['BlockController.transactions']['json'], ResourceError>,
    pagination: emptyPagination,
    onFilterChange: () => {},
    onSortingChange: () => {},
    filters: apiQuery.filters,
    sorting: apiQuery.sorting,
    queryHash: hashKey(rpcQueryKey),
    isInitialLoading: rpcQuery.isPlaceholderData,
    isTransitioning: false,
  };

  const query = isRpcQuery ? rpcPaginatedQuery : apiQuery;

  return {
    ...query,
    isDegradedData: isRpcQuery,
  };
}
