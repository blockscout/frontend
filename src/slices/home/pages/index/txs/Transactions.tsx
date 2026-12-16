// SPDX-License-Identifier: LicenseRef-Blockscout

import { Flex } from '@chakra-ui/react';
import React from 'react';

import useAuth from 'src/features/account/hooks/useIsAuth';
import LatestWatchlistTxs from 'src/features/account/pages/home/LatestWatchlistTxs';
import LatestCrossChainTxs from 'src/features/cross-chain-txs/pages/home/LatestCrossChainTxs';
import LatestArbitrumDeposits from 'src/features/rollup/arbitrum/pages/home/LatestArbitrumDeposits';
import { layerLabels } from 'src/features/rollup/common/utils/layer';
import LatestOptimisticDeposits from 'src/features/rollup/optimism/pages/home/LatestOptimisticDeposits';

import config from 'src/config';

import { Heading } from 'src/toolkit/chakra/heading';
import AdaptiveTabs from 'src/toolkit/components/AdaptiveTabs/AdaptiveTabs';
import { useIsMobile } from 'src/toolkit/hooks/useIsMobile';

import LatestTxs from './LatestTxs';
import LatestTxsRealTimeFeedSwitch from './LatestTxsRealTimeFeedSwitch';

const rollupFeature = config.features.rollup;
const crossChainTxsFeature = config.features.crossChainTxs;

const MAIN_TAB_ID = 'txn';

const Transactions = () => {

  const isAuth = useAuth();
  const isMobile = useIsMobile();
  const [ activeTab, setActiveTab ] = React.useState(MAIN_TAB_ID);

  const handleTabChange = React.useCallback(({ value }: { value: string }) => {
    setActiveTab(value);
  }, []);

  const tabs = [
    {
      id: MAIN_TAB_ID,
      title: crossChainTxsFeature.isEnabled ? 'Txns' : 'Latest txn',
      component: <LatestTxs/>,
    },
    rollupFeature.isEnabled && rollupFeature.type === 'optimistic' && {
      id: 'deposits',
      title: `Deposits (${ layerLabels.parent }→${ layerLabels.current } txn)`,
      component: <LatestOptimisticDeposits/>,
    },
    rollupFeature.isEnabled && rollupFeature.type === 'arbitrum' && {
      id: 'deposits',
      title: `Deposits (${ layerLabels.parent }→${ layerLabels.current } txn)`,
      component: <LatestArbitrumDeposits/>,
    },
    crossChainTxsFeature.isEnabled && {
      id: 'cross_chain_txs',
      title: 'Cross-chain txns',
      component: <LatestCrossChainTxs/>,
    },
    isAuth && {
      id: 'watchlist',
      title: 'Watch list',
      component: <LatestWatchlistTxs/>,
    },
  ].filter(Boolean);

  const isSwitchInTabRow = tabs.length > 1 && !isMobile;
  const realTimeFeedSwitch = activeTab === MAIN_TAB_ID ? <LatestTxsRealTimeFeedSwitch/> : null;

  return (
    <>
      <Flex alignItems="center" justifyContent="space-between" columnGap={ 3 } mb={ 3 }>
        <Heading level="3">Latest transactions</Heading>
        { !isSwitchInTabRow && realTimeFeedSwitch }
      </Flex>
      <AdaptiveTabs
        tabs={ tabs }
        unmountOnExit={ false }
        listProps={{ mb: 3 }}
        rightSlot={ isSwitchInTabRow ? realTimeFeedSwitch : undefined }
        defaultValue={ activeTab }
        onValueChange={ handleTabChange }
      />
    </>
  );
};

export default Transactions;
