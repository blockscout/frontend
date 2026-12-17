// SPDX-License-Identifier: LicenseRef-Blockscout

import type { UseQueryResult } from '@tanstack/react-query';
import { hashKey, useQuery } from '@tanstack/react-query';

import type { operations, schemas } from '@blockscout/api-types';

import type { ResourceError } from 'src/api/resources';

import { GET_BLOCK_WITH_TRANSACTIONS } from 'src/slices/block/stubs/rpc';
import { formatBlockTxsData } from 'src/slices/block/utils/format-rpc-data';
import type { RpcBlockWithTxs } from 'src/slices/block/utils/rpc-block-query';
import { fetchRpcBlock, getRpcBlockQueryKey } from 'src/slices/block/utils/rpc-block-query';

import type { ApiPaginatedQueryResult } from 'src/shared/pagination/useApiPaginatedQuery';
import { emptyPagination } from 'src/shared/pagination/utils';

type BlockTxsResponse = operations['BlockController.transactions']['json'];
type TxType = schemas['Transaction']['transaction_types'][number];

interface Params {
  readonly heightOrHash: string;
  readonly enabled: boolean;
  readonly txType: TxType | undefined;
  readonly apiQuery: Pick<ApiPaginatedQueryResult<'core:block_txs'>, 'filters' | 'sorting'>;
}

export default function useRpcBlockTxsQuery({ heightOrHash, enabled, txType, apiQuery }: Params): ApiPaginatedQueryResult<'core:block_txs'> {
  const queryKey = getRpcBlockQueryKey(heightOrHash);
  const rpcQuery = useQuery<RpcBlockWithTxs | null, unknown, BlockTxsResponse | null>({
    queryKey,
    queryFn: () => fetchRpcBlock(heightOrHash),
    select: (block) => {
      if (!block) {
        return null;
      }

      const items = formatBlockTxsData(block);
      return {
        items: txType ? items.filter((tx) => tx.transaction_types.includes(txType)) : items,
        next_page_params: null,
      };
    },
    placeholderData: GET_BLOCK_WITH_TRANSACTIONS,
    enabled,
    retry: false,
    refetchOnMount: false,
  });

  return {
    ...rpcQuery as UseQueryResult<BlockTxsResponse, ResourceError>,
    pagination: emptyPagination,
    onFilterChange: () => {},
    onSortingChange: () => {},
    filters: apiQuery.filters,
    sorting: apiQuery.sorting,
    queryHash: hashKey(queryKey),
    isInitialLoading: rpcQuery.isPlaceholderData,
    isTransitioning: false,
  };
}
