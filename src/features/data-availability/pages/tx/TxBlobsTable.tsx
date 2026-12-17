// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { useUniqueKeys } from 'src/shared/lists/get-unique-keys';

import { TableBody, TableColumnHeader, TableHeaderSticky, TableRoot, TableRow } from 'src/toolkit/chakra/table';

import type { TxBlobsTableItemData } from './TxBlobsTableItem';
import TxBlobsTableItem from './TxBlobsTableItem';

interface Props {
  data: Array<TxBlobsTableItemData>;
  isLoading?: boolean;
  noLinks?: boolean;
}

const getBaseKey = (item: TxBlobsTableItemData): string => item.hash;

const TxBlobsTable = ({ data, isLoading, noLinks }: Props) => {
  const keys = useUniqueKeys(data, getBaseKey);

  return (
    <TableRoot minW="600px">
      <TableHeaderSticky>
        <TableRow>
          <TableColumnHeader width="60%">Blob hash</TableColumnHeader>
          <TableColumnHeader width="20%">Data type</TableColumnHeader>
          <TableColumnHeader width="20%">Size, bytes</TableColumnHeader>
        </TableRow>
      </TableHeaderSticky>
      <TableBody>
        { data.map((item, index) => (
          <TxBlobsTableItem key={ keys[index] } data={ item } isLoading={ isLoading } noLink={ noLinks }/>
        )) }
      </TableBody>
    </TableRoot>
  );
};

export default TxBlobsTable;
