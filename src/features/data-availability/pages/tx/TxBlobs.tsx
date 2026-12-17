// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import useApiQuery from 'src/api/hooks/useApiQuery';

import TxPendingAlert from 'src/slices/tx/components/TxPendingAlert';
import TxSocketAlert from 'src/slices/tx/components/TxSocketAlert';
import type { TxQuery } from 'src/slices/tx/hooks/useTxQuery';

import { TX_BLOB } from 'src/features/data-availability/stubs';

import ApiDegradationAlert from 'src/shared/api-degradation/ApiDegradationAlert';
import DataList from 'src/shared/lists/DataList';

import { TableContainerScrollable } from 'src/toolkit/chakra/table';

import TxBlobsTable from './TxBlobsTable';
import type { TxBlobsTableItemData } from './TxBlobsTableItem';

interface Props {
  txQuery: TxQuery;
}

const TxBlobs = ({ txQuery }: Props) => {
  const { isDegradedData } = txQuery;

  const apiQuery = useApiQuery('core:tx_blobs', {
    pathParams: { hash: txQuery.data?.hash },
    queryOptions: {
      enabled: !isDegradedData && !txQuery.isPlaceholderData && Boolean(txQuery.data?.hash) && Boolean(txQuery.data?.status),
      placeholderData: { items: Array(3).fill(TX_BLOB) },
    },
  });

  const blobHashes = txQuery.data?.blob_versioned_hashes;
  const rpcItems = React.useMemo(() => {
    return blobHashes?.map((hash): TxBlobsTableItemData => ({ hash, blob_data: null }));
  }, [ blobHashes ]);

  if (isDegradedData) {
    return (
      <>
        { /* on a 404 the API is not degraded, the transaction just is not indexed yet */ }
        { txQuery.apiError?.status !== 404 && <ApiDegradationAlert isLoading={ txQuery.isPlaceholderData } mb={{ base: 3, lg: 6 }}/> }
        <DataList
          isError={ false }
          itemsNum={ rpcItems?.length }
          emptyText="There are no blobs for this transaction."
        >
          { rpcItems ? (
            <TableContainerScrollable>
              <TxBlobsTable data={ rpcItems } isLoading={ txQuery.isPlaceholderData } noLinks/>
            </TableContainerScrollable>
          ) : null }
        </DataList>
      </>
    );
  }

  if (!txQuery.isPending && !txQuery.isPlaceholderData && !txQuery.isError && !txQuery.data.status) {
    return txQuery.socketStatus ? <TxSocketAlert status={ txQuery.socketStatus }/> : <TxPendingAlert/>;
  }

  const { data, isPlaceholderData, isError } = apiQuery;

  const content = data?.items ? (
    <TableContainerScrollable>
      <TxBlobsTable data={ data.items } isLoading={ isPlaceholderData }/>
    </TableContainerScrollable>
  ) : null;

  return (
    <DataList
      isError={ isError || txQuery.isError }
      itemsNum={ data?.items?.length }
      emptyText="There are no blobs for this transaction."
    >
      { content }
    </DataList>
  );
};

export default TxBlobs;
