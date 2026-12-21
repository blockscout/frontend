// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ClusterConfig } from './types';

import { describe, expect, it } from 'vitest';

import { getClusterChainInfo, hasChainPages, isClusterChainConfig, UNKNOWN_CHAIN_NAME } from './cluster-chain-info';
import { chainA, chainB } from './mocks';

const UNAVAILABLE_CHAIN = { id: '34443', name: 'Mode', logo: 'https://example.com/mode.svg' };

const CLUSTER_CONFIG: ClusterConfig = {
  chains: [ chainA, chainB ],
  unavailable_chains: [ UNAVAILABLE_CHAIN ],
};

describe('getClusterChainInfo', () => {
  it('returns the full config of a chain that has one', () => {
    const chain = getClusterChainInfo(CLUSTER_CONFIG, chainB.id);

    expect(chain).toBe(chainB);
    expect(isClusterChainConfig(chain)).toBe(true);
  });

  it('returns the name and the logo of an unavailable chain, without a config to link with', () => {
    const chain = getClusterChainInfo(CLUSTER_CONFIG, UNAVAILABLE_CHAIN.id);

    expect(chain).toEqual(UNAVAILABLE_CHAIN);
    expect(isClusterChainConfig(chain)).toBe(false);
  });

  it('returns a placeholder that keeps the id for a chain the config does not list', () => {
    const chain = getClusterChainInfo(CLUSTER_CONFIG, '999');

    expect(chain).toEqual({ id: '999', name: UNKNOWN_CHAIN_NAME });
    expect(isClusterChainConfig(chain)).toBe(false);
  });

  it('treats a config generated without unavailable chains as having none', () => {
    expect(getClusterChainInfo({ chains: [ chainA ] }, UNAVAILABLE_CHAIN.id)).toEqual({ id: UNAVAILABLE_CHAIN.id, name: UNKNOWN_CHAIN_NAME });
  });
});

describe('isClusterChainConfig', () => {
  it('rejects a missing chain', () => {
    expect(isClusterChainConfig(undefined)).toBe(false);
  });
});

describe('hasChainPages', () => {
  it('holds for the app\'s own chain', () => {
    expect(hasChainPages(undefined)).toBe(true);
  });

  it('holds for a cluster chain with a config', () => {
    expect(hasChainPages(chainA)).toBe(true);
  });

  it('fails for an unavailable chain', () => {
    expect(hasChainPages(UNAVAILABLE_CHAIN)).toBe(false);
  });

  it('fails for a chain the config does not list', () => {
    expect(hasChainPages({ id: '999', name: UNKNOWN_CHAIN_NAME })).toBe(false);
  });
});
