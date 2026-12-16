// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import ActionBar, { ACTION_BAR_HEIGHT_DESKTOP } from 'src/shell/page/action-bar/ActionBar';

import TokenTransferFilter from 'src/slices/token-transfer/components/TokenTransferFilter';
import { useTokenTransferColumns } from 'src/slices/token-transfer/hooks/useTokenTransferColumns';

import AddressAdvancedFilterLink from 'src/features/advanced-filter/components/AddressAdvancedFilterLink';
import TokenTransfersCrossChainContent from 'src/features/cross-chain-txs/components/token-transfers/TokenTransfersCrossChainContent';
import { INTERCHAIN_TRANSFER } from 'src/features/cross-chain-txs/stubs/messages';
import CsvExport from 'src/features/csv-export/components/CsvExport';

import config from 'src/config';
import useIsMounted from 'src/shared/hooks/useIsMounted';
import ColumnsButton from 'src/shared/lists/columns/ColumnsButton';
import Pagination from 'src/shared/pagination/Pagination';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { useRouter } from 'src/shared/router/useRouter';

import RoutedTabs from 'src/toolkit/components/RoutedTabs/RoutedTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import AddressTokenTransfersLocal from './AddressTokenTransfersLocal';
import useAddressTokenTransfersQuery from './useAddressTokenTransfersQuery';

export const ADDRESS_TOKEN_TRANSFERS_TAB_IDS = [ 'token_transfers_local' as const, 'token_transfers_cross_chain' as const ];
const TAB_LIST_PROPS = {
  marginBottom: 0,
  pt: 6,
  pb: 3,
  marginTop: -6,
};

interface Props {
  shouldRender?: boolean;
  isQueryEnabled?: boolean;
  // for tests only
  overloadCount?: number;
}

const AddressTokenTransfers = ({ shouldRender = true, overloadCount, isQueryEnabled = true }: Props) => {
  const router = useRouter();
  const isMounted = useIsMounted();
  const isMobile = useIsMobile();
  const hash = getQueryParamString(router.query.hash);
  const tab = getQueryParamString(router.query.tab) as typeof ADDRESS_TOKEN_TRANSFERS_TAB_IDS[number] | 'token_transfers' | undefined;

  const isLocalTab = tab === 'token_transfers_local' || tab === 'token_transfers';

  const localQuery = useAddressTokenTransfersQuery({
    currentAddress: hash,
    enabled: isQueryEnabled && isLocalTab,
  });
  const columnsState = useTokenTransferColumns('address', { typeFilter: localQuery.filters.type });

  const crossChainQuery = useApiPaginatedQuery({
    resourceName: 'interchainIndexer:address_transfers',
    pathParams: { hash },
    options: {
      placeholderData: generateListStub<'interchainIndexer:address_transfers'>(INTERCHAIN_TRANSFER, 50, { next_page_params: undefined }),
      enabled: isQueryEnabled && !isLocalTab,
    },
  });

  if (!isMounted || !shouldRender) {
    return null;
  }

  const tabs = [
    {
      id: [ 'token_transfers_local', 'token_transfers' ],
      title: 'Transfers',
      component: (
        <AddressTokenTransfersLocal
          query={ localQuery.query }
          filters={ localQuery.filters }
          onTypeFilterChange={ localQuery.onTypeFilterChange }
          onAddressFilterChange={ localQuery.onAddressFilterChange }
          addressHash={ hash }
          columnsState={ columnsState }
          overloadCount={ overloadCount }
        />
      ),
    },
    config.features.crossChainTxs.isEnabled && {
      id: 'token_transfers_cross_chain',
      title: 'Cross-chain transfers',
      component: (
        <TokenTransfersCrossChainContent
          items={ crossChainQuery.data?.items }
          isLoading={ crossChainQuery.isInitialLoading }
          isTransitioning={ crossChainQuery.isTransitioning }
          isError={ crossChainQuery.isError }
          pagination={ crossChainQuery.pagination }
          tableTop={ ACTION_BAR_HEIGHT_DESKTOP }
          currentAddress={ hash }
          resetKey={ crossChainQuery.queryHash }
          filters={ crossChainQuery.filters }
          onFilterChange={ crossChainQuery.onFilterChange }
          actionBar={ isMobile && crossChainQuery.pagination.isVisible && (
            <ActionBar>
              <Pagination ml="auto" { ...crossChainQuery.pagination }/>
            </ActionBar>
          ) }
        />
      ),
    },
  ].filter(Boolean);

  const rightSlot = (() => {
    if (isLocalTab) {
      if (isMobile) {
        return null;
      }

      const numActiveFilters = (localQuery.filters.type?.length || 0) + (localQuery.filters.filter ? 1 : 0);

      if (!localQuery.query.data?.items.length && !numActiveFilters) {
        return null;
      }

      return (
        <>
          <HStack gap={ 3 }>
            <TokenTransferFilter
              defaultTypeFilters={ localQuery.filters.type }
              onTypeFilterChange={ localQuery.onTypeFilterChange }
              appliedFiltersNum={ numActiveFilters }
              withAddressFilter
              onAddressFilterChange={ localQuery.onAddressFilterChange }
              defaultAddressFilter={ localQuery.filters.filter }
              isLoading={ localQuery.query.isInitialLoading }
            />
            <ColumnsButton
              tableColumns={ columnsState.selectableColumns }
              columns={ columnsState.checkedColumns }
              onChange={ columnsState.onColumnsChange }
              onOrderChange={ columnsState.onColumnsReorder }
              selected={ columnsState.isCustomized }
              onReset={ columnsState.onColumnsReset }
              isLoading={ localQuery.query.isInitialLoading }
            />
            <CsvExport
              type="address_token_transfers"
              resourceName="core:address_csv_export_token_transfers"
              pathParams={{ hash }}
              queryParams={ localQuery.filters.filter ? {
                filter_type: 'address',
                filter_value: localQuery.filters.filter,
              } : undefined }
              loadingInitial={ localQuery.query.isInitialLoading }
            />
            <AddressAdvancedFilterLink
              isLoading={ localQuery.query.isInitialLoading }
              address={ hash }
              typeFilter={ localQuery.filters.type }
              directionFilter={ localQuery.filters.filter }
            />
          </HStack>
          <Pagination ml="auto" { ...localQuery.query.pagination }/>
        </>
      );
    }

    if (config.features.crossChainTxs.isEnabled) {
      if (isMobile) {
        return null;
      }
      return <Pagination ml="auto" { ...crossChainQuery.pagination }/>;
    }

    return null;
  })();

  const rightSlotProps = (() => {
    return {
      display: 'flex',
      justifyContent: { base: 'flex-end', lg: 'space-between' },
      ml: tabs.length > 1 ? { base: 0, lg: 4 } : 0,
      widthAllocation: 'available' as const,
    };
  })();

  return (
    <RoutedTabs
      variant="secondary"
      size="sm"
      tabs={ tabs }
      rightSlot={ rightSlot }
      rightSlotProps={ rightSlotProps }
      listProps={ isMobile ? undefined : TAB_LIST_PROPS }
      stickyEnabled={ !isMobile }
    />
  );
};

export default React.memo(AddressTokenTransfers);
