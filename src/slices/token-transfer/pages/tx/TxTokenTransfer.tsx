// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import type { schemas } from '@blockscout/api-types';
import type { TokenType } from 'src/slices/token/types/api';

import ActionBar, { ACTION_BAR_HEIGHT_DESKTOP } from 'src/shell/page/action-bar/ActionBar';

import { useChainConfig } from 'src/slices/chain/useChainConfig';
import TokenTransferFilter from 'src/slices/token-transfer/components/TokenTransferFilter';
import { useTokenTransferColumns } from 'src/slices/token-transfer/hooks/useTokenTransferColumns';
import { getTokenTransfersStub } from 'src/slices/token-transfer/stubs';
import { getTokenFilterValue } from 'src/slices/token/utils/list-utils';
import TxPendingAlert from 'src/slices/tx/components/TxPendingAlert';
import TxSocketAlert from 'src/slices/tx/components/TxSocketAlert';
import type { TxQuery } from 'src/slices/tx/hooks/useTxQuery';

import { hasActiveColumnFilters } from 'src/features/cross-chain-txs/components/filters/utils';
import useTxCrossChainTransfersQuery from 'src/features/cross-chain-txs/hooks/useTxCrossChainTransfersQuery';
import TxTokenTransferCrossChain from 'src/features/cross-chain-txs/pages/tx/TxTokenTransferCrossChain';
import { useMultichainContext } from 'src/features/multichain/context';

import useIsInitialLoading from 'src/shared/hooks/useIsInitialLoading';
import ColumnsButton from 'src/shared/lists/columns/ColumnsButton';
import Pagination from 'src/shared/pagination/Pagination';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { useRouter } from 'src/shared/router/useRouter';

import RoutedTabs from 'src/toolkit/components/RoutedTabs/RoutedTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import TxTokenTransferLocal from './TxTokenTransferLocal';

const NO_TYPES: Array<TokenType> = [];

const LOCAL_TAB_RIGHT_SLOT_PROPS = {
  display: 'flex',
  widthAllocation: 'available' as const,
};

interface Props {
  txQuery: TxQuery;
  tokenTransferFilter?: (data: schemas['TokenTransfer']) => boolean;
  noCrossChain?: boolean;
}

const TxTokenTransfer = ({ txQuery, tokenTransferFilter, noCrossChain }: Props) => {
  const router = useRouter();
  const multichainContext = useMultichainContext();
  const isMobile = useIsMobile();
  const tab = getQueryParamString(router.query.tab);

  const areQueriesEnabled = !txQuery.isPlaceholderData && Boolean(txQuery.data?.status && txQuery.data?.hash);
  const chainConfig = useChainConfig();

  const localQuery = useApiPaginatedQuery({
    resourceName: 'core:tx_token_transfers',
    pathParams: { hash: txQuery.data?.hash.toString() },
    options: {
      enabled: areQueriesEnabled,
      placeholderData: getTokenTransfersStub(),
    },
  });

  const typeParam = localQuery.filters.type;
  const typeFilter = React.useMemo(
    () => getTokenFilterValue(typeParam, multichainContext?.chain?.app_config) || NO_TYPES,
    [ typeParam, multichainContext?.chain?.app_config ],
  );
  const columnsState = useTokenTransferColumns('tx', { typeFilter, chainConfig: multichainContext?.chain?.app_config });

  const crossChainQuery = useTxCrossChainTransfersQuery({
    hash: String(txQuery.data?.hash),
    enabled: areQueriesEnabled && !noCrossChain && chainConfig.features.crossChainTxs.isEnabled,
  });

  const hasCrossChainTab =
    chainConfig.features.crossChainTxs.isEnabled &&
    (Boolean(!crossChainQuery.isPlaceholderData && crossChainQuery.data?.items.length) || hasActiveColumnFilters(crossChainQuery.filters)) &&
    !noCrossChain;
  const isLocalTab = tab === 'token_transfers' || (tab !== 'token_transfers_cross_chain' && !hasCrossChainTab);
  const isTabsLoading = useIsInitialLoading(
    localQuery.isInitialLoading ||
    (chainConfig.features.crossChainTxs.isEnabled && crossChainQuery.isPlaceholderData && !noCrossChain),
  );

  const tabs = [
    {
      id: 'token_transfers',
      title: 'Transfers',
      component: (
        <TxTokenTransferLocal
          txQuery={ txQuery }
          tokenTransferFilter={ tokenTransferFilter }
          tokenTransferQuery={ localQuery }
          numActiveFilters={ typeFilter.length }
          columnsState={ columnsState }
        />
      ),
    },
    hasCrossChainTab && {
      id: 'token_transfers_cross_chain',
      title: 'Cross-chain',
      component: (
        <TxTokenTransferCrossChain
          txQuery={ txQuery }
          crossChainQuery={ crossChainQuery }
          isLoading={ isTabsLoading }
          tableTop={ ACTION_BAR_HEIGHT_DESKTOP }
          actionBar={ isMobile && crossChainQuery.pagination.isVisible && (
            <ActionBar>
              <Pagination ml="auto" { ...crossChainQuery.pagination }/>
            </ActionBar>
          ) }
        />
      ),
    },
  ].filter(Boolean);

  const { onFilterChange } = localQuery;
  const handleTypeFilterChange = React.useCallback((nextValue: Array<TokenType>) => {
    onFilterChange({ type: nextValue });
  }, [ onFilterChange ]);

  const rightSlotProps = React.useMemo(() => {
    if (tabs.length === 1) {
      return { ...LOCAL_TAB_RIGHT_SLOT_PROPS, ml: 0 };
    }
    if (isLocalTab) {
      return { ...LOCAL_TAB_RIGHT_SLOT_PROPS, ml: 6 };
    }
  }, [ isLocalTab, tabs.length ]);

  const tabsListProps = React.useMemo(() => {
    return {
      marginBottom: 0,
      pt: 6,
      pb: 3,
      marginTop: -6,
    };
  }, [ ]);

  if (!txQuery.isPending && !txQuery.isPlaceholderData && !txQuery.isError && !txQuery.data.status) {
    return txQuery.socketStatus ? <TxSocketAlert status={ txQuery.socketStatus }/> : <TxPendingAlert/>;
  }

  const rightSlot = (() => {
    if (isLocalTab) {
      if (!typeFilter.length && !localQuery.data?.items.length) {
        return null;
      }
      return (
        <>
          <HStack gap={{ base: 2, lg: 3 }}>
            <TokenTransferFilter
              defaultTypeFilters={ typeFilter }
              onTypeFilterChange={ handleTypeFilterChange }
              appliedFiltersNum={ typeFilter.length }
              isLoading={ txQuery.isPlaceholderData || localQuery.isInitialLoading }
              chainConfig={ multichainContext?.chain?.app_config }
            />
            <ColumnsButton
              tableColumns={ columnsState.selectableColumns }
              columns={ columnsState.checkedColumns }
              onChange={ columnsState.onColumnsChange }
              onOrderChange={ columnsState.onColumnsReorder }
              selected={ columnsState.isCustomized }
              onReset={ columnsState.onColumnsReset }
              isLoading={ txQuery.isPlaceholderData || localQuery.isInitialLoading }
            />
          </HStack>
          <Pagination ml="auto" { ...localQuery.pagination }/>
        </>
      );
    }

    if (isMobile) {
      return null;
    }

    return (
      <Pagination ml="auto" { ...crossChainQuery.pagination }/>
    );
  })();

  return (
    <RoutedTabs
      tabs={ tabs }
      isLoading={ isTabsLoading }
      variant="secondary"
      size="sm"
      listProps={ tabsListProps }
      rightSlot={ rightSlot }
      rightSlotProps={ rightSlotProps }
      stickyEnabled={ !isMobile }
    />
  );
};

export default TxTokenTransfer;
