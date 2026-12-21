// SPDX-License-Identifier: LicenseRef-Blockscout

import { chakra } from '@chakra-ui/react';
import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';
import type { ChainMetricsSortingField, ChainMetricsSortingValue } from 'src/features/multichain/types/client';

import multichainConfig from 'src/features/multichain/chains-config';
import { MultichainProvider } from 'src/features/multichain/context';

import { getClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { useUniqueKeys } from 'src/shared/lists/get-unique-keys';
import useLazyRenderedList from 'src/shared/lists/useLazyRenderedList';
import getNextSortValue from 'src/shared/sort/get-next-sort-value';

import { TableBody, TableColumnHeader, TableColumnHeaderSortable, TableHeaderSticky, TableRoot, TableRow } from 'src/toolkit/chakra/table';

import MultichainEcosystemsTableItem from './MultichainEcosystemsTableItem';
import { SORT_SEQUENCE } from './utils';

interface Props {
  data: Array<multichain.ChainMetrics>;
  sort: ChainMetricsSortingValue;
  setSorting: ({ value }: { value: Array<string> }) => void;
  isLoading?: boolean;
  resetKey?: string;
}

const getBaseKey = (item: multichain.ChainMetrics): string => item.chain_id;

const MultichainEcosystemsTable = ({ data, isLoading, sort, setSorting, resetKey }: Props) => {
  const { cutRef, renderedItemsNum } = useLazyRenderedList({ list: data, isEnabled: !isLoading, resetKey });
  const keys = useUniqueKeys(data, getBaseKey);

  const config = multichainConfig();

  const onSortToggle = React.useCallback((field: ChainMetricsSortingField) => {
    const value = getNextSortValue<ChainMetricsSortingField, ChainMetricsSortingValue>(SORT_SEQUENCE, field)(sort);
    setSorting({ value: [ value ] });
  }, [ sort, setSorting ]);

  return (
    <TableRoot minW="1000px">
      <TableHeaderSticky>
        <TableRow>
          <TableColumnHeader width="30%">Chain name</TableColumnHeader>
          <TableColumnHeaderSortable width="17.5%" sortField="active_accounts" sortValue={ sort } onSortToggle={ onSortToggle }>
            Active addresses
            <chakra.span color="text.secondary" whiteSpace="pre"> 7D</chakra.span>
          </TableColumnHeaderSortable>
          <TableColumnHeaderSortable width="17.5%" sortField="new_addresses" sortValue={ sort } onSortToggle={ onSortToggle }>
            New addresses
            <chakra.span color="text.secondary" whiteSpace="pre"> 7D</chakra.span>
          </TableColumnHeaderSortable>
          <TableColumnHeaderSortable width="17.5%" sortField="daily_transactions" sortValue={ sort } onSortToggle={ onSortToggle }>
            Daily txs
            <chakra.span color="text.secondary" whiteSpace="pre"> 7D</chakra.span>
          </TableColumnHeaderSortable>
          <TableColumnHeaderSortable width="17.5%" sortField="tps" sortValue={ sort } onSortToggle={ onSortToggle }>
            TPS
          </TableColumnHeaderSortable>
        </TableRow>
      </TableHeaderSticky>
      <TableBody>
        { config && data.slice(0, renderedItemsNum).map((item, index) => (
          <MultichainProvider key={ keys[index] } chainId={ item.chain_id }>
            <MultichainEcosystemsTableItem
              data={ item }
              isLoading={ isLoading }
              chainInfo={ getClusterChainInfo(config, item.chain_id) }
            />
          </MultichainProvider>
        )) }
        <TableRow ref={ cutRef }/>
      </TableBody>
    </TableRoot>
  );
};

export default React.memo(MultichainEcosystemsTable);
