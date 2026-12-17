// SPDX-License-Identifier: LicenseRef-Blockscout

import type { UseQueryResult } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import useApiQuery from 'src/api/hooks/useApiQuery';
import { retry } from 'src/api/hooks/useQueryClientConfig';
import type { ResourceError } from 'src/api/resources';

import { BLOCK } from 'src/slices/block/stubs/details';
import { GET_BLOCK_WITH_TRANSACTIONS } from 'src/slices/block/stubs/rpc';
import { addBlockBlobGasPrice, formatBlockDetailsData } from 'src/slices/block/utils/format-rpc-data';
import type { RpcBlockWithTxs } from 'src/slices/block/utils/rpc-block-query';
import { fetchRpcBlock, getRpcBlockQueryKey } from 'src/slices/block/utils/rpc-block-query';

import { getPublicClient, isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import { SECOND } from 'src/toolkit/utils/consts';

export type BlockQuery = UseQueryResult<schemas['BlockResponse'], ResourceError<{ status: number }>> & {
  isDegradedData: boolean;
  isFutureBlock: boolean;
};

interface Params {
  heightOrHash: string;
}

export default function useBlockQuery({ heightOrHash }: Params): BlockQuery {
  const [ isRefetchEnabled, setRefetchEnabled ] = React.useState(false);

  const apiQuery = useApiQuery<'core:block', { status: number }>('core:block', {
    pathParams: { height_or_hash: heightOrHash },
    queryOptions: {
      enabled: Boolean(heightOrHash),
      placeholderData: BLOCK,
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

  const latestBlockQuery = useQuery({
    queryKey: [ 'RPC', 'block', 'latest' ],
    queryFn: async() => {
      const publicClient = await getPublicClient();
      if (!publicClient) {
        return null;
      }
      return publicClient.getBlock({ blockTag: 'latest' });
    },
    enabled: isPublicClientAvailable && (apiQuery.isError || apiQuery.errorUpdateCount > 0),
  });

  const rpcQuery = useQuery<RpcBlockWithTxs | null, unknown, schemas['BlockResponse'] | null>({
    queryKey: getRpcBlockQueryKey(heightOrHash),
    queryFn: () => fetchRpcBlock(heightOrHash),
    select: (block) => {
      return formatBlockDetailsData(block);
    },
    placeholderData: GET_BLOCK_WITH_TRANSACTIONS,
    enabled: !latestBlockQuery.isPending,
    retry: false,
    refetchOnMount: false,
  });

  const rpcBlockHeight = rpcQuery.data?.height;
  const hasRpcBlobData = Boolean(rpcQuery.data?.blob_gas_used);

  // the block header has no blob gas price, and deriving it from the excess blob gas needs fork-specific constants
  const blobGasPriceQuery = useQuery({
    queryKey: [ 'RPC', 'block_blob_gas_price', { heightOrHash } ],
    queryFn: async() => {
      const publicClient = await getPublicClient();
      // Stryker disable next-line ConditionalExpression,LogicalOperator: enabled only after the node returned the block, so client and height exist
      if (!publicClient || rpcBlockHeight === undefined) {
        return null;
      }

      const feeHistory = await publicClient.getFeeHistory({ blockCount: 1, blockNumber: BigInt(rpcBlockHeight), rewardPercentiles: [] });
      return feeHistory.baseFeePerBlobGas?.[0]?.toString() ?? null;
    },
    enabled: !rpcQuery.isPlaceholderData && hasRpcBlobData,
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

  const isRpcQuery = Boolean(isPublicClientAvailable && (apiQuery.isError || apiQuery.isPlaceholderData) && apiQuery.errorUpdateCount > 0 && rpcQuery.data);
  const rpcData = React.useMemo(() => {
    return rpcQuery.data ? addBlockBlobGasPrice(rpcQuery.data, blobGasPriceQuery.data) : rpcQuery.data;
  }, [ rpcQuery.data, blobGasPriceQuery.data ]);
  const isRpcPlaceholderData = rpcQuery.isPlaceholderData || blobGasPriceQuery.isFetching;
  const query = isRpcQuery ?
    { ...rpcQuery, data: rpcData, isPlaceholderData: isRpcPlaceholderData } as UseQueryResult<schemas['BlockResponse'], ResourceError<{ status: number }>> :
    apiQuery;

  return {
    ...query,
    isDegradedData: isRpcQuery,
    isFutureBlock: Boolean(
      !heightOrHash.startsWith('0x') &&
      latestBlockQuery.data && Number(latestBlockQuery.data.number) < Number(heightOrHash),
    ),
  };
}
