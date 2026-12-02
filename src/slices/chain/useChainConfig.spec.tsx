// @vitest-environment jsdom

import React from 'react';

import { MultichainContext } from 'src/features/multichain/context';

import config from 'src/config';
import { chainA } from 'src/shared/external-chains/mocks';

import { describe, it, expect, afterEach } from 'vitest';
import { renderHook, cleanup } from 'vitest/lib';

import { useChainConfig } from './useChainConfig';

afterEach(() => {
  cleanup();
});

describe('the chain config', () => {
  it('is the app config outside a multichain view', () => {
    const { result } = renderHook(() => useChainConfig());

    expect(result.current).toBe(config);
  });

  it('is the config of the multichain view\'s chain', () => {
    const { result } = renderHook(() => useChainConfig(), {
      wrapper: ({ children }) => <MultichainContext.Provider value={{ chain: chainA }}>{ children }</MultichainContext.Provider>,
    });

    expect(result.current).toBe(chainA.app_config);
  });
});
