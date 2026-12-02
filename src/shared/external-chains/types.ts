// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Chain } from 'viem';

import type config from 'src/config';

// minimal set of fields for external chains
export interface ExternalChain {
  id: string;
  name: string;
  logo?: string;
  explorer_url?: string;
  route_templates?: {
    tx?: string;
    address?: string;
    token?: string;
  };
}

export interface ClusterChainConfig extends ExternalChain {
  slug: string;
  app_config: typeof config;
}

export type UnavailableClusterChain = Pick<ExternalChain, 'id' | 'name' | 'logo'>;

export interface ClusterConfig {
  chains: Array<ClusterChainConfig>;
  // Chains of the cluster whose instance config could not be fetched when the config was generated.
  unavailable_chains?: Array<UnavailableClusterChain>;
}

export interface EssentialDappsChainConfig extends ExternalChain {
  app_config?: Pick<typeof config, 'app' | 'chain'> & {
    apis: Pick<typeof config['apis'], 'core'>;
  };
  contracts?: Chain['contracts'];
}

export interface EssentialDappsChainsConfig {
  chains: Array<EssentialDappsChainConfig>;
}

export type ExternalChainExtended = ClusterChainConfig | EssentialDappsChainConfig;
