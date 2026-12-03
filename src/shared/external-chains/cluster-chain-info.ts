// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ClusterChainConfig, ClusterConfig, UnavailableClusterChain } from './types';

export const UNKNOWN_CHAIN_NAME = 'Unknown chain';

export type ClusterChainInfo = ClusterChainConfig | UnavailableClusterChain;

// For a chain id that comes from an API response, so it may be missing from the cluster config.
export function getClusterChainInfo(config: ClusterConfig, chainId: string): ClusterChainInfo {
  return config.chains.find((chain) => chain.id === chainId) ??
    config.unavailable_chains?.find((chain) => chain.id === chainId) ??
    { id: chainId, name: UNKNOWN_CHAIN_NAME };
}

export function isClusterChainConfig(chain: ClusterChainInfo | undefined): chain is ClusterChainConfig {
  return chain !== undefined && 'slug' in chain && 'app_config' in chain;
}

// `undefined` stands for the app's own chain.
export function hasChainPages(chain: ClusterChainInfo | undefined): boolean {
  return chain === undefined || isClusterChainConfig(chain);
}
