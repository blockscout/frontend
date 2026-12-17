// SPDX-License-Identifier: LicenseRef-Blockscout

import type { BlockQuery } from 'src/slices/block/hooks/useBlockQuery';
import type { BlockTxsQuery } from 'src/slices/block/hooks/useBlockTxsQuery';
import useRpcBlockTxsQuery from 'src/slices/block/hooks/useRpcBlockTxsQuery';
import { TX_ITEM } from 'src/slices/tx/stubs/tx';

import { isPublicClientAvailable } from 'src/features/connect-wallet/utils/public-client';

import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';

interface Params {
  heightOrHash: string;
  blockQuery: BlockQuery;
  tab: string;
}

export default function useBlockBlobTxsQuery({ heightOrHash, blockQuery, tab }: Params): BlockTxsQuery {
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

  const rpcQuery = useRpcBlockTxsQuery({
    heightOrHash,
    enabled: isPublicClientAvailable && tab === 'blob_txs' && blockQuery.isDegradedData,
    txType: 'blob_transaction',
    apiQuery,
  });

  const isRpcQuery = Boolean(blockQuery.isDegradedData && rpcQuery.data && isPublicClientAvailable);
  const query = isRpcQuery ? rpcQuery : apiQuery;

  return {
    ...query,
    isDegradedData: isRpcQuery,
  };
}
