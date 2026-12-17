// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { TokenType } from 'src/slices/token/types/api';
import type { TabItemRegular } from 'src/toolkit/components/AdaptiveTabs/types';

import PageTitle from 'src/shell/page/title/PageTitle';

import { useTokenTransferColumns } from 'src/slices/token-transfer/hooks/useTokenTransferColumns';
import useTokenTransfersQuery from 'src/slices/token-transfer/hooks/useTokenTransfersQuery';
import TokenTypeFilter from 'src/slices/token/components/TokenTypeFilter';
import { getTokenFilterValue } from 'src/slices/token/utils/list-utils';

import TokenTransfersCrossChain from 'src/features/cross-chain-txs/pages/token-transfers/TokenTransfersCrossChain';
import multichainConfig from 'src/features/multichain/chains-config';
import ChainSelect from 'src/features/multichain/components/ChainSelect';
import { MultichainProvider } from 'src/features/multichain/context';
import { useChainValue } from 'src/features/multichain/hooks/useChainValue';

import config from 'src/config';
import PopoverFilter from 'src/shared/filters/PopoverFilter';
import ColumnsButton from 'src/shared/lists/columns/ColumnsButton';
import Pagination from 'src/shared/pagination/Pagination';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { useRouter } from 'src/shared/router/useRouter';

import { EmptyState } from 'src/toolkit/chakra/empty-state';
import RoutedTabs from 'src/toolkit/components/RoutedTabs/RoutedTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import MultichainTokenTransfersLocal from './MultichainTokenTransfersLocal';

const TABS_RIGHT_SLOT_PROPS = {
  display: 'flex',
  columnGap: 2,
  ml: { base: 'auto', lg: 6 },
  widthAllocation: 'available' as const,
};
const TAB_LIST_PROPS = {
  marginBottom: 0,
  pt: 6,
  pb: 6,
  marginTop: -6,
};

const MultichainTokenTransfers = () => {
  const isMobile = useIsMobile();
  const router = useRouter();
  const tab = getQueryParamString(router.query.tab);

  const isLocalTab = tab === 'local' || !tab;

  const { chainValue, chain, onChainValueChange } = useChainValue();
  const queryLocal = useTokenTransfersQuery({ enabled: isLocalTab, chain });
  const columnsState = useTokenTransferColumns('index', { typeFilter: queryLocal.typeFilter, chainConfig: chain?.app_config });
  const chainId = chain?.id;

  const handleChainValueChange = React.useCallback(({ value }: { value: Array<string> }) => {
    onChainValueChange({ value });
    const chainConfig = multichainConfig()?.chains.find(chain => chain.id === value[0]);
    const tokenTypes = getTokenFilterValue(router.query.type, chainConfig?.app_config);
    if (tokenTypes) {
      const chainTokenTypes = queryLocal.typeFilter.filter(type => tokenTypes.includes(type));
      if (chainTokenTypes.length < queryLocal.typeFilter.length) {
        queryLocal.onTokenTypesChange(chainTokenTypes);
      }
    }
  }, [ onChainValueChange, queryLocal, router.query.type ]);

  const tabs: Array<TabItemRegular> = React.useMemo(() => {
    return [
      {
        id: 'index',
        title: 'Cross-chain',
        component: config.features.crossChainTxs.isEnabled ? <TokenTransfersCrossChain/> : <EmptyState type="coming_soon"/>,
      },
      {
        id: 'local',
        title: 'Local',
        component: (
          <MultichainProvider chainId={ chainId }>
            <MultichainTokenTransfersLocal
              query={ queryLocal.query }
              typeFilter={ queryLocal.typeFilter }
              onTokenTypesChange={ queryLocal.onTokenTypesChange }
              columnsState={ columnsState }
            />
          </MultichainProvider>
        ),
      },
    ];
  }, [ queryLocal.query, queryLocal.typeFilter, queryLocal.onTokenTypesChange, columnsState, chainId ]);

  const filter = isLocalTab && (
    <PopoverFilter contentProps={{ w: '200px' }} appliedFiltersNum={ queryLocal.typeFilter.length }>
      <TokenTypeFilter<TokenType>
        onChange={ queryLocal.onTokenTypesChange }
        defaultValue={ queryLocal.typeFilter }
        category="all"
        chainConfig={ chain?.app_config }
      />
    </PopoverFilter>
  );

  const rightSlot = isLocalTab && (
    <>
      { !isMobile && filter }
      { !isMobile && (
        <ColumnsButton
          tableColumns={ columnsState.selectableColumns }
          columns={ columnsState.checkedColumns }
          onChange={ columnsState.onColumnsChange }
          onOrderChange={ columnsState.onColumnsReorder }
          selected={ columnsState.isCustomized }
          onReset={ columnsState.onColumnsReset }
        />
      ) }
      <ChainSelect
        value={ chainValue }
        onValueChange={ handleChainValueChange }
        ml={ isMobile ? 'auto' : undefined }
      />
      { !isMobile && <Pagination { ...queryLocal.query.pagination } ml="auto"/> }
    </>
  );

  return (
    <>
      <PageTitle
        withTextAd
        title="Token transfers"
      />
      <RoutedTabs
        tabs={ tabs }
        defaultTabId="local"
        listProps={ isMobile ? undefined : TAB_LIST_PROPS }
        rightSlot={ rightSlot }
        rightSlotProps={ rightSlot ? TABS_RIGHT_SLOT_PROPS : undefined }
        stickyEnabled={ !isMobile }
      />
    </>
  );
};

export default React.memo(MultichainTokenTransfers);
