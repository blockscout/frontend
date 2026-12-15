// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { AddressHighlightProvider } from 'src/slices/address/contexts/address-highlight';
import useStatsQuery from 'src/slices/chain/stats/useStatsQuery';
import { useChainConfig } from 'src/slices/chain/useChainConfig';

import { useMultichainContext } from 'src/features/multichain/context';

import TimeFormatToggle from 'src/shared/date-and-time/TimeFormatToggle';
import { useUniqueKeys } from 'src/shared/lists/get-unique-keys';
import useLazyRenderedList from 'src/shared/lists/useLazyRenderedList';

import { TableBody, TableColumnHeader, TableHeaderSticky, TableRoot, TableRow } from 'src/toolkit/chakra/table';

import UserOpsTableItem from './UserOpsTableItem';

type Props = {
  items: Array<schemas['UserOperationInList']>;
  isLoading?: boolean;
  top: number;
  showTx: boolean;
  showSender: boolean;
  resetKey?: string;
};

const getBaseKey = (item: schemas['UserOperationInList']): string => item.hash;

const UserOpsTable = ({ items, isLoading, top, showTx, showSender, resetKey }: Props) => {
  const multichainContext = useMultichainContext();
  const chainData = multichainContext?.chain;
  const chainConfig = useChainConfig();
  const { cutRef, renderedItemsNum } = useLazyRenderedList({ list: items, isEnabled: !isLoading, resetKey });
  const keys = useUniqueKeys(items, getBaseKey);

  const statsQuery = useStatsQuery({ enabled: !isLoading });

  return (
    <AddressHighlightProvider>
      <TableRoot minW="1050px">
        <TableHeaderSticky top={ top }>
          <TableRow>
            { chainData && <TableColumnHeader width="38px"></TableColumnHeader> }
            <TableColumnHeader w="60%">User op hash</TableColumnHeader>
            <TableColumnHeader w="180px">
              Timestamp
              <TimeFormatToggle/>
            </TableColumnHeader>
            <TableColumnHeader w="140px">Status</TableColumnHeader>
            { showSender && <TableColumnHeader w="160px">Sender</TableColumnHeader> }
            { showTx && <TableColumnHeader w="160px">Tx hash</TableColumnHeader> }
            <TableColumnHeader w="40%">Block</TableColumnHeader>
            { !chainConfig.slices.tx.hiddenFields?.tx_fee &&
          <TableColumnHeader w="120px" isNumeric>{ `Fee ${ chainConfig.chain.currency.symbol }` }</TableColumnHeader> }
          </TableRow>
        </TableHeaderSticky>
        <TableBody>
          { items.slice(0, renderedItemsNum).map((item, index) => {
            return (
              <UserOpsTableItem
                key={ keys[index] }
                item={ item }
                isLoading={ isLoading }
                showSender={ showSender }
                showTx={ showTx }
                chainData={ chainData }
                exchangeRate={ statsQuery.isPlaceholderData ? undefined : statsQuery.data?.coin_price ?? undefined }
              />
            );
          }) }
          <TableRow ref={ cutRef }/>
        </TableBody>
      </TableRoot>
    </AddressHighlightProvider>
  );
};

export default UserOpsTable;
