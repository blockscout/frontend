// SPDX-License-Identifier: LicenseRef-Blockscout

import type { UseQueryResult } from '@tanstack/react-query';
import { hashKey, useQuery } from '@tanstack/react-query';

import type { operations } from '@blockscout/api-types';

import type { ResourceError } from 'src/api/resources';

import type { BlockQuery } from 'src/slices/block/hooks/useBlockQuery';
import { GET_BLOCK_WITH_TRANSACTIONS } from 'src/slices/block/stubs/rpc';
import { formatBlockTxsData } from 'src/slices/block/utils/format-rpc-data';
import type { RpcBlockWithTxs } from 'src/slices/block/utils/rpc-block-query';
import { fetchRpcBlock, getRpcBlockQueryKey } from 'src/slices/block/utils/rpc-block-query';
import { TX_ITEM } from 'src/slices/tx/stubs/tx';

import { isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import type { ApiPaginatedQueryResult } from 'src/shared/pagination/useApiPaginatedQuery';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub, emptyPagination } from 'src/shared/pagination/utils';

export type BlockBlobTxsQuery = ApiPaginatedQueryResult<'core:block_txs'> & {
  isDegradedData: boolean;
};

interface Params {
  heightOrHash: string;
  blockQuery: BlockQuery;
  tab: string;
}

export default function useBlockBlobTxsQuery({ heightOrHash, blockQuery, tab }: Params): BlockBlobTxsQuery {
  const apiQuery = useApiPaginatedQuery({
    resourceName: 'core:block_txs',
    pathParams: { height_or_hash: heightOrHash },
    queryParams: { type: 'blob_transaction' },
    options: {
      enabled: Boolean(
        tab === 'blob_txs' &&
        !blockQuery.isPlaceholderData &&
        !blockQuery.isDegradedData &&
        blockQuery.data?.blob_transactions_count,
      ),
      placeholderData: generateListStub<'core:block_txs'>(TX_ITEM, 3, { next_page_params: null }),
      refetchOnMount: false,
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
        items: formatBlockTxsData(block).filter((tx) => tx.transaction_types?.includes('blob_transaction')),
        next_page_params: null,
      };
    },
    placeholderData: GET_BLOCK_WITH_TRANSACTIONS,
    enabled: isPublicClientAvailable && tab === 'blob_txs' && blockQuery.isDegradedData,
    retry: false,
    refetchOnMount: false,
  });

  const isRpcQuery = Boolean(blockQuery.isDegradedData && rpcQuery.data && isPublicClientAvailable);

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
