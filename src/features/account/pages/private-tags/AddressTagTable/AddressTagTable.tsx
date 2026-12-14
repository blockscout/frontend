// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { AddressTags, AddressTag } from 'src/features/account/types/api';

import { useUniqueKeys } from 'src/shared/lists/get-unique-keys';

import { TableBody, TableColumnHeader, TableHeaderSticky, TableRoot, TableRow } from 'src/toolkit/chakra/table';

import AddressTagTableItem from './AddressTagTableItem';

interface Props {
  data?: AddressTags;
  onEditClick: (data: AddressTag) => void;
  onDeleteClick: (data: AddressTag) => void;
  isLoading: boolean;
  top: number;
}

const getBaseKey = (item: AddressTag): string => String(item.id);

const AddressTagTable = ({ data, onDeleteClick, onEditClick, isLoading, top }: Props) => {
  const keys = useUniqueKeys(data, getBaseKey);

  return (
    <TableRoot minWidth="600px">
      <TableHeaderSticky top={ top }>
        <TableRow>
          <TableColumnHeader width="60%">Address</TableColumnHeader>
          <TableColumnHeader width="40%">Private tag</TableColumnHeader>
          <TableColumnHeader width="116px"></TableColumnHeader>
        </TableRow>
      </TableHeaderSticky>
      <TableBody>
        { data?.map((item: AddressTag, index: number) => (
          <AddressTagTableItem
            item={ item }
            key={ keys[index] }
            onDeleteClick={ onDeleteClick }
            onEditClick={ onEditClick }
            isLoading={ isLoading }
          />
        )) }
      </TableBody>
    </TableRoot>
  );
};

export default AddressTagTable;
