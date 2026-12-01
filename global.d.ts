import type { WalletProvider } from 'src/features/web3-wallet/types/wallet-provider';
import type { ClusterConfig, EssentialDappsChainsConfig } from 'src/shared/external-chains/types';
import 'vitest-fetch-mock';

import type { MockUrlBuilder } from 'playwright/utils/mock-url-builder';

declare global {
  export interface Window {
    ethereum?: WalletProvider | undefined;
    sevioads: Array<Array<Record<string, string>>> | undefined;
    ga?: {
      getAll: () => Array<{ get: (prop: string) => string }>;
    };
    AdButler: {
      ads: Array<unknown>;
      register: (...args: unknown) => void;
    };
    abkw: string;
    __envs: Record<string, string>;
    __mockUrlBuilder: MockUrlBuilder;
    __primedFetches?: Map<string, { promise: Promise<Response>; headers: Record<string, string> }>;
    __multichainConfig?: ClusterConfig;
    __essentialDappsChains?: EssentialDappsChainsConfig;
    __ucCmp?: {
      showSecondLayer: () => void;
    };
  }

  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production';
    }
  }
}

export {};
