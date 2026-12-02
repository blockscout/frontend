// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ClusterChainConfig, ClusterConfig, ExternalChain } from './types';

export const UNKNOWN_CHAIN_NAME = 'Unknown chain';

export type ClusterChainInfo = ClusterChainConfig | ExternalChain;

// For a chain id that comes from an API response, so it may be missing from the cluster config.
// Only a chain that passes `isClusterChainConfig` has pages in the app; any other one has nothing to link to.
export function getClusterChainInfo(config: ClusterConfig, chainId: string): ClusterChainInfo {
  return config.chains.find((chain) => chain.id === chainId) ??
    config.unavailable_chains?.find((chain) => chain.id === chainId) ??
    { id: chainId, name: UNKNOWN_CHAIN_NAME };
}

export function isClusterChainConfig(chain: ClusterChainInfo | undefined): chain is ClusterChainConfig {
  return chain !== undefined && 'slug' in chain && 'app_config' in chain;
}
