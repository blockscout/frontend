// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import BlobDataType from 'src/features/data-availability/components/BlobDataType';
import BlobEntity from 'src/features/data-availability/components/entity/BlobEntity';

import { Skeleton } from 'src/toolkit/chakra/skeleton';
import { TableCell, TableRow } from 'src/toolkit/chakra/table';

// the generated `BlobResponse` declares `blob_data` as a string, but the API sends null until the blob is fetched
export interface TxBlobsTableItemData extends Pick<schemas['BlobResponse'], 'hash'> {
  readonly blob_data: string | null;
}

interface Props {
  data: TxBlobsTableItemData;
  isLoading?: boolean;
  noLink?: boolean;
}

const TxBlobsTableItem = ({ data, isLoading, noLink }: Props) => {
  const size = data.blob_data ? data.blob_data.replace('0x', '').length / 2 : '-';

  return (
    <TableRow alignItems="top">
      <TableCell>
        <BlobEntity hash={ data.hash } noIcon noLink={ noLink } isLoading={ isLoading }/>
      </TableCell>
      <TableCell verticalAlign="middle">
        { data.blob_data ? <BlobDataType isLoading={ isLoading } data={ data.blob_data }/> : '-' }
      </TableCell>
      <TableCell verticalAlign="middle">
        <Skeleton loading={ isLoading } display="inline-block">
          { size.toLocaleString() }
        </Skeleton>
      </TableCell>
    </TableRow>
  );
};

export default React.memo(TxBlobsTableItem);
