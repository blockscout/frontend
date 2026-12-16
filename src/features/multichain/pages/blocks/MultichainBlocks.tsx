// SPDX-License-Identifier: LicenseRef-Blockscout

import { HStack } from '@chakra-ui/react';
import React from 'react';

import type { TabItemRegular } from 'src/toolkit/components/AdaptiveTabs/types';

import PageTitle from 'src/shell/page/title/PageTitle';

import { BLOCK_ITEM } from 'src/slices/block/stubs/list';
import ChainUtilization from 'src/slices/chain/ChainUtilization';

import ChainSelect from 'src/features/multichain/components/ChainSelect';
import { useChainValue } from 'src/features/multichain/hooks/useChainValue';

import Pagination from 'src/shared/pagination/Pagination';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { route } from 'src/shared/router/routes';
import { useRouter } from 'src/shared/router/useRouter';
import SpriteIcon from 'src/sprite/SpriteIcon';

import { Link } from 'src/toolkit/chakra/link';
import RoutedTabs from 'src/toolkit/components/RoutedTabs/RoutedTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import MultichainBlocksContent from './MultichainBlocksContent';

const QUERY_PRESERVED_PARAMS = [ 'chain_id' ];
const TABS_LEFT_SLOT_PROPS = {
  mr: { base: 'auto', lg: 6 - 2 },
};
const TAB_LIST_PROPS = {
  mb: 0,
  mt: -6,
  pt: 6,
  pb: { base: 9, lg: 3 },
};

const MultichainBlocks = () => {
  const router = useRouter();
  const tab = getQueryParamString(router.query.tab);
  const isMobile = useIsMobile();
  const { chainValue, chain, onChainValueChange } = useChainValue();
  const hiddenViews = chain?.app_config.slices.block.hiddenViews;

  const isReorgsTab = !hiddenViews?.reorgs && tab === 'reorgs';
  const isUnclesTab = !hiddenViews?.uncles && tab === 'uncles';

  const blocksQuery = useApiPaginatedQuery({
    resourceName: 'core:blocks',
    queryParams: { type: 'block' },
    options: {
      enabled: !isReorgsTab && !isUnclesTab,
      placeholderData: generateListStub<'core:blocks'>(BLOCK_ITEM, 50, { next_page_params: {
        block_number: 8988686,
        items_count: 50,
      } }),
    },
    chain,
  });

  const reorgsQuery = useApiPaginatedQuery({
    resourceName: 'core:blocks',
    queryParams: { type: 'reorg' },
    options: {
      enabled: isReorgsTab,
      placeholderData: generateListStub<'core:blocks'>(BLOCK_ITEM, 50, { next_page_params: {
        block_number: 8988686,
        items_count: 50,
      } }),
    },
    chain,
  });

  const unclesQuery = useApiPaginatedQuery({
    resourceName: 'core:blocks',
    queryParams: { type: 'uncle' },
    options: {
      enabled: isUnclesTab,
      placeholderData: generateListStub<'core:blocks'>(BLOCK_ITEM, 50, { next_page_params: {
        block_number: 8988686,
        items_count: 50,
      } }),
    },
    chain,
  });

  const tabs: Array<TabItemRegular> = [
    { id: 'blocks', title: 'All', component: <MultichainBlocksContent type="block" query={ blocksQuery } chainId={ chain?.id }/> },
    !hiddenViews?.reorgs && { id: 'reorgs', title: 'Forked', component: <MultichainBlocksContent type="reorg" query={ reorgsQuery } chainId={ chain?.id }/> },
    !hiddenViews?.uncles && { id: 'uncles', title: 'Uncles', component: <MultichainBlocksContent type="uncle" query={ unclesQuery } chainId={ chain?.id }/> },
  ].filter(Boolean);

  const currentQuery = (() => {
    if (isReorgsTab) {
      return reorgsQuery;
    }
    if (isUnclesTab) {
      return unclesQuery;
    }
    return blocksQuery;
  })();

  const leftSlot = (
    <ChainSelect
      value={ chainValue }
      onValueChange={ onChainValueChange }
    />
  );

  const rightSlot = (
    <HStack gap={ 8 } hideBelow="lg">
      <ChainUtilization label="Utilization (last 50 blocks):" chain={ chain }/>
      <Link href={ route({ pathname: '/block/countdown' }, { chain }) }>
        <SpriteIcon name="hourglass" boxSize={ 5 } mr={ 2 }/>
        <span>Block countdown</span>
      </Link>
      <Pagination { ...currentQuery.pagination }/>
    </HStack>
  );

  return (
    <>
      <PageTitle
        withTextAd
        title="Blocks"
      />
      <RoutedTabs
        tabs={ tabs }
        variant="secondary"
        size="sm"
        preservedParams={ QUERY_PRESERVED_PARAMS }
        listProps={ isMobile ? undefined : TAB_LIST_PROPS }
        leftSlot={ leftSlot }
        leftSlotProps={ TABS_LEFT_SLOT_PROPS }
        rightSlot={ !isMobile ? rightSlot : undefined }
        stickyEnabled={ !isMobile }
      />
    </>
  );
};

export default React.memo(MultichainBlocks);
