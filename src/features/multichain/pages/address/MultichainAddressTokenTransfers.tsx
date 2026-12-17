// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';
import type { TabItemRegular } from 'src/toolkit/components/AdaptiveTabs/types';

import { SocketProvider } from 'src/api/socket/context';
import getSocketUrl from 'src/api/socket/get-socket-url';

import ActionBar, { ACTION_BAR_HEIGHT_DESKTOP } from 'src/shell/page/action-bar/ActionBar';

import useAddressCountersQuery from 'src/slices/address/hooks/useAddressCountersQuery';
import AddressTokenTransfersLocal from 'src/slices/address/pages/details/token-transfers/AddressTokenTransfersLocal';
import useAddressTokenTransfersQuery from 'src/slices/address/pages/details/token-transfers/useAddressTokenTransfersQuery';
import TokenTransferFilter from 'src/slices/token-transfer/components/TokenTransferFilter';
import { useTokenTransferColumns } from 'src/slices/token-transfer/hooks/useTokenTransferColumns';
import { getTokenFilterValue } from 'src/slices/token/utils/list-utils';

import AddressAdvancedFilterLink from 'src/features/advanced-filter/components/AddressAdvancedFilterLink';
import TokenTransfersCrossChainContent from 'src/features/cross-chain-txs/components/token-transfers/TokenTransfersCrossChainContent';
import { INTERCHAIN_TRANSFER } from 'src/features/cross-chain-txs/stubs/messages';
import CsvExport from 'src/features/csv-export/components/CsvExport';
import multichainConfig from 'src/features/multichain/chains-config';
import ChainSelect from 'src/features/multichain/components/ChainSelect';
import ListCounterText from 'src/features/multichain/components/ListCounterText';
import { MultichainProvider } from 'src/features/multichain/context';
import { useChainValue } from 'src/features/multichain/hooks/useChainValue';

import config from 'src/config';
import ColumnsButton from 'src/shared/lists/columns/ColumnsButton';
import Pagination from 'src/shared/pagination/Pagination';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { useRouter } from 'src/shared/router/useRouter';

import { EmptyState } from 'src/toolkit/chakra/empty-state';
import RoutedTabs from 'src/toolkit/components/RoutedTabs/RoutedTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import getAvailableChainIds from './get-available-chain-ids';

export const ADDRESS_MULTICHAIN_TOKEN_TRANSFERS_TAB_IDS = [ 'token_transfers_cross_chain' as const, 'token_transfers_local' as const ];
const TABS_RIGHT_SLOT_PROPS = {
  display: 'flex',
  justifyContent: { base: 'flex-end', lg: 'space-between' },
  alignItems: 'center',
  ml: { base: 0, lg: 8 },
  widthAllocation: 'available' as const,
};
const TAB_LIST_PROPS = {
  marginBottom: 0,
  pt: 6,
  pb: 3,
  marginTop: -6,
};

interface Props {
  addressData: multichain.GetAddressResponse | undefined;
  isLoading: boolean;
}

const MultichainAddressTokenTransfers = ({ addressData, isLoading }: Props) => {
  const router = useRouter();
  const isMobile = useIsMobile();

  const hash = getQueryParamString(router.query.hash);
  const tab = getQueryParamString(router.query.tab) as typeof ADDRESS_MULTICHAIN_TOKEN_TRANSFERS_TAB_IDS[number] | 'token_transfers' | undefined;
  const isLocalTab = tab === 'token_transfers_local' || tab === 'token_transfers';

  const chainIds = React.useMemo(() => getAvailableChainIds(addressData), [ addressData ]);
  const { chainValue, chain: chainData, onChainValueChange } = useChainValue({ chainIds });
  const chainId = chainData?.id;

  const transfersQueryCrossChain = useApiPaginatedQuery({
    resourceName: 'interchainIndexer:address_transfers',
    pathParams: { hash },
    options: {
      placeholderData: generateListStub<'interchainIndexer:address_transfers'>(INTERCHAIN_TRANSFER, 50, { next_page_params: undefined }),
      enabled: !isLoading && !isLocalTab && config.features.crossChainTxs.isEnabled,
    },
  });

  const transfersQueryLocal = useAddressTokenTransfersQuery({
    currentAddress: hash,
    enabled: isLocalTab && !isLoading && chainIds.length > 0,
    chain: chainData,
  });
  const columnsState = useTokenTransferColumns('address', { typeFilter: transfersQueryLocal.filters.type, chainConfig: chainData?.app_config });

  const countersQueryLocal = useAddressCountersQuery({
    hash,
    isLoading: transfersQueryLocal.query.isInitialLoading,
    isEnabled: isLocalTab && !isLoading && chainIds.length > 0,
    chain: chainData,
  });

  const handleChainValueChange = React.useCallback(({ value }: { value: Array<string> }) => {
    onChainValueChange({ value });
    const chainConfig = multichainConfig()?.chains.find(chain => chain.id === value[0]);
    const tokenTypes = getTokenFilterValue(router.query.type, chainConfig?.app_config);
    if (tokenTypes) {
      const chainsTokenTypes = transfersQueryLocal.filters.type.filter(type => tokenTypes.includes(type));
      if (chainsTokenTypes.length < transfersQueryLocal.filters.type.length) {
        transfersQueryLocal.onTypeFilterChange(chainsTokenTypes);
      }
    }
  }, [ onChainValueChange, transfersQueryLocal, router.query.type ]);

  const countersText = (() => {
    if (isLocalTab) {
      return (
        <ListCounterText
          key={ chainId }
          value={ countersQueryLocal.data?.token_transfers_count }
          isLoading={ countersQueryLocal.isPlaceholderData || transfersQueryLocal.query.isInitialLoading }
          type="transfer"
        />
      );
    }

    return null;
  })();

  const rightSlot = (() => {
    if (isLocalTab) {
      if (chainIds.length === 0) {
        return null;
      }

      const chainSelect = (
        <ChainSelect
          loading={ transfersQueryLocal.query.pagination.isLoading }
          value={ chainValue }
          onValueChange={ handleChainValueChange }
          chainIds={ chainIds }
        />
      );

      if (isMobile) {
        return chainSelect;
      }

      return (
        <>
          <HStack gap={ 2 }>
            <TokenTransferFilter
              defaultTypeFilters={ transfersQueryLocal.filters.type }
              onTypeFilterChange={ transfersQueryLocal.onTypeFilterChange }
              appliedFiltersNum={ transfersQueryLocal.filters.type.length + (transfersQueryLocal.filters.filter ? 1 : 0) }
              withAddressFilter
              onAddressFilterChange={ transfersQueryLocal.onAddressFilterChange }
              defaultAddressFilter={ transfersQueryLocal.filters.filter }
              isLoading={ transfersQueryLocal.query.isInitialLoading }
              chainConfig={ chainData?.app_config }
            />
            <ColumnsButton
              tableColumns={ columnsState.selectableColumns }
              columns={ columnsState.checkedColumns }
              onChange={ columnsState.onColumnsChange }
              onOrderChange={ columnsState.onColumnsReorder }
              selected={ columnsState.isCustomized }
              onReset={ columnsState.onColumnsReset }
              isLoading={ transfersQueryLocal.query.isInitialLoading }
            />
            { chainSelect }
            <CsvExport
              type="address_token_transfers"
              resourceName="core:address_csv_export_token_transfers"
              pathParams={{ hash }}
              queryParams={ transfersQueryLocal.filters.filter ? {
                filter_type: 'address',
                filter_value: transfersQueryLocal.filters.filter,
              } : undefined }
              chainData={ chainData }
              loadingInitial={ transfersQueryLocal.query.pagination.isLoading }
            />
            <AddressAdvancedFilterLink
              isLoading={ transfersQueryLocal.query.isInitialLoading }
              address={ hash }
              typeFilter={ transfersQueryLocal.filters.type }
              directionFilter={ transfersQueryLocal.filters.filter }
              chainData={ chainData }
            />
          </HStack>
          { countersText }
          <Pagination ml="auto" { ...transfersQueryLocal.query.pagination }/>
        </>
      );
    }

    if (isMobile) {
      return null;
    }

    return <Pagination ml="auto" { ...transfersQueryCrossChain.pagination }/>;
  })();

  const tabs: Array<TabItemRegular> = [
    {
      id: 'token_transfers_cross_chain',
      title: 'Cross-chain',
      component: config.features.crossChainTxs.isEnabled ? (
        <TokenTransfersCrossChainContent
          items={ transfersQueryCrossChain.data?.items }
          isLoading={ transfersQueryCrossChain.isInitialLoading }
          isTransitioning={ transfersQueryCrossChain.isTransitioning }
          isError={ transfersQueryCrossChain.isError }
          pagination={ transfersQueryCrossChain.pagination }
          tableTop={ ACTION_BAR_HEIGHT_DESKTOP }
          currentAddress={ hash }
          resetKey={ transfersQueryCrossChain.queryHash }
          filters={ transfersQueryCrossChain.filters }
          onFilterChange={ transfersQueryCrossChain.onFilterChange }
          actionBar={ isMobile && !isLocalTab && transfersQueryCrossChain.pagination.isVisible && (
            <ActionBar>
              <Pagination ml="auto" { ...transfersQueryCrossChain.pagination }/>
            </ActionBar>
          ) }
        />
      ) : <EmptyState type="coming_soon"/>,
    },
    {
      id: [ 'token_transfers_local', 'token_transfers' ],
      title: 'Local',
      component: chainIds.length > 0 ? (
        <MultichainProvider chainId={ chainId }>
          <SocketProvider url={ getSocketUrl(chainData?.app_config) }>
            { isMobile && countersText }
            <AddressTokenTransfersLocal
              query={ transfersQueryLocal.query }
              filters={ transfersQueryLocal.filters }
              onTypeFilterChange={ transfersQueryLocal.onTypeFilterChange }
              onAddressFilterChange={ transfersQueryLocal.onAddressFilterChange }
              addressHash={ hash }
              columnsState={ columnsState }
            />
          </SocketProvider>
        </MultichainProvider>
      ) : <p>There are no token transfers.</p>,
    },
  ];

  return (
    <RoutedTabs
      variant="secondary"
      size="sm"
      tabs={ tabs }
      isLoading={ isLoading }
      defaultTabId="token_transfers_local"
      rightSlot={ rightSlot }
      rightSlotProps={ TABS_RIGHT_SLOT_PROPS }
      listProps={ isMobile ? undefined : TAB_LIST_PROPS }
      stickyEnabled={ !isMobile }
    />
  );
};

export default React.memo(MultichainAddressTokenTransfers);
