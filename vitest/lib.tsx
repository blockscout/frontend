import { GrowthBookProvider } from '@growthbook/growthbook-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { RenderOptions } from '@testing-library/react';
import { render } from '@testing-library/react';
import React from 'react';
import { http } from 'viem';
import { WagmiProvider, createConfig, mock } from 'wagmi';
import { mainnet } from 'wagmi/chains';

import type { Router, RouterContextValue } from 'src/toolkit/router/types';

import { SocketProvider } from 'src/api/socket/context';

import { AppContextProvider } from 'src/shell/app/context';
import { SettingsContextProvider } from 'src/shell/top-bar/settings/context';

import { currentChain } from 'src/features/connect-wallet/utils/chains';
import { CsvExportContextProvider } from 'src/features/csv-export/utils/context';
import { MarketplaceContext } from 'src/features/marketplace/context';
import { RewardsContextProvider } from 'src/features/rewards/context';

import config from 'src/config';
import stripUtmParams from 'src/shared/links/strip-utm-params';
import { NextLink } from 'src/shared/router/NextRouterProvider';

import { Provider as ChakraProvider } from 'src/toolkit/chakra/provider';
import { RouterProvider } from 'src/toolkit/router/context';

import { buildRouterMock } from './utils/mockRouter';

import 'src/shared/i18n/set-locale';

// What a spec imports in place of `@testing-library/react`: everything RTL exports, with `render`
// wrapping the tree in `TestApp` (below). An RTL call that takes a wrapper, such as `renderHook`, gets
// the exported `wrapper` by hand.

const PAGE_PROPS = {
  cookies: '',
  referrer: '',
  query: {},
  adBannerProvider: null,
  apiData: null,
  uuid: '123',
  onionDomain: null,
  cspNonce: null,
};

const marketplaceContext = {
  isAutoConnectDisabled: false,
  setIsAutoConnectDisabled: () => {},
};

const wagmiConfig = createConfig({
  chains: [ currentChain ?? mainnet ],
  connectors: [
    mock({
      accounts: [ '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266' ],
    }),
  ],
  transports: {
    [currentChain?.id ?? mainnet.id]: http(),
  },
});

interface TestAppProps {
  children: React.ReactNode;
  socketUrl?: string;
  router?: Partial<Router>;
}

const toPathname = (asPath: string): string => new URL(asPath, 'http://localhost').pathname;

// The full app provider stack. The wallet client stays inert, and so does the socket unless `socketUrl`
// is given. The router is a frozen stand-in: `router` overrides the home-page default field by field.
// The provider stack source - playwright/TestApp.tsx
const TestApp = ({ children, socketUrl, router }: TestAppProps) => {
  const routerContext = React.useMemo((): RouterContextValue => {
    const value = { ...buildRouterMock('/', '/'), ...router };
    return { Link: NextLink, router: value, pathname: toPathname(value.asPath), transformExternalHref: stripUtmParams };
  }, [ router ]);

  const [ queryClient ] = React.useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: 0,
      },
    },
  }));

  return (
    <RouterProvider value={ routerContext }>
      <ChakraProvider defaultTheme={ config.shell.topBar.colorTheme.default?.colorMode }>
        <QueryClientProvider client={ queryClient }>
          <SocketProvider url={ socketUrl }>
            <AppContextProvider pageProps={ PAGE_PROPS }>
              <MarketplaceContext.Provider value={ marketplaceContext }>
                <SettingsContextProvider>
                  <GrowthBookProvider>
                    <WagmiProvider config={ wagmiConfig }>
                      <RewardsContextProvider>
                        <CsvExportContextProvider>
                          { children }
                        </CsvExportContextProvider>
                      </RewardsContextProvider>
                    </WagmiProvider>
                  </GrowthBookProvider>
                </SettingsContextProvider>
              </MarketplaceContext.Provider>
            </AppContextProvider>
          </SocketProvider>
        </QueryClientProvider>
      </ChakraProvider>
    </RouterProvider>
  );
};

const customRender = (
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: TestApp, ...options });

export * from '@testing-library/react';
export { customRender as render };
export { TestApp as wrapper };
