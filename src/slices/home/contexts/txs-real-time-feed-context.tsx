// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import useApiQuery from 'src/api/hooks/useApiQuery';

import { useAppContext } from 'src/shell/app/context';

import type { TxsRealTimeFeedVisibility } from 'src/slices/home/utils/txs-real-time-feed';
import { getTxsRealTimeFeedInitialState, getTxsRealTimeFeedVisibility } from 'src/slices/home/utils/txs-real-time-feed';

import config from 'src/config';
import * as analytics from 'src/shared/analytics';
import * as cookies from 'src/shared/storage/cookies';

interface HomeTxsRealTimeFeedContextValue {
  readonly visibility: TxsRealTimeFeedVisibility;
  readonly isChecked: boolean;
  readonly isOn: boolean;
  readonly setIsChecked: (isChecked: boolean) => void;
}

const HomeTxsRealTimeFeedContext = React.createContext<HomeTxsRealTimeFeedContextValue | null>(null);

const mode = config.slices.home.txsRealTimeFeed;

export function HomeTxsRealTimeFeedContextProvider({ children }: { children: React.ReactNode }) {
  const { cookies: appCookies } = useAppContext();

  const backendConfigQuery = useApiQuery('core:config_backend', {
    queryOptions: {
      enabled: mode !== 'hidden',
      refetchOnMount: false,
    },
  });

  const visibility = getTxsRealTimeFeedVisibility(mode, {
    isPending: backendConfigQuery.isPending,
    broadcastType: backendConfigQuery.data?.transaction_broadcast_type,
  });

  const [ isChecked, setIsCheckedState ] = React.useState(() => {
    return getTxsRealTimeFeedInitialState(cookies.get(cookies.NAMES.HOMEPAGE_TXS_REAL_TIME_FEED, appCookies), mode);
  });

  const setIsChecked = React.useCallback((nextValue: boolean) => {
    cookies.set(cookies.NAMES.HOMEPAGE_TXS_REAL_TIME_FEED, nextValue ? 'true' : 'false');
    analytics.logEvent(analytics.EventTypes.HOMEPAGE_TXS_REAL_TIME_FEED, { Action: nextValue ? 'On' : 'Off' });
    setIsCheckedState(nextValue);
  }, []);

  const value = React.useMemo(() => ({
    visibility,
    isChecked,
    isOn: visibility === 'visible' && isChecked,
    setIsChecked,
  }), [ visibility, isChecked, setIsChecked ]);

  return (
    <HomeTxsRealTimeFeedContext.Provider value={ value }>
      { children }
    </HomeTxsRealTimeFeedContext.Provider>
  );
}

export function useHomeTxsRealTimeFeedContext(): HomeTxsRealTimeFeedContextValue {
  const context = React.useContext(HomeTxsRealTimeFeedContext);
  if (!context) {
    throw new Error('useHomeTxsRealTimeFeedContext must be used within HomeTxsRealTimeFeedContextProvider');
  }
  return context;
}
