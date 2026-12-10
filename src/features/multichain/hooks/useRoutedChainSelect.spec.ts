// @vitest-environment jsdom

import { ENVS_MAP } from 'src/config/test-utils/env-presets';
import { chainA, chainB } from 'src/shared/external-chains/mocks';

import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, cleanup } from 'vitest/lib';
import withEnvs from 'vitest/utils/mockEnvs';

// the hook reads the multichain chains only with the feature on, and the router stand-in has to come from the
// same module graph as the hook, or the hook reads a router context nobody provides
function loadModules() {
  return withEnvs(ENVS_MAP.multichain, async() => {
    const [ { routerStandIn }, { 'default': useRoutedChainSelect } ] = await Promise.all([
      import('vitest/utils/routerStandIn'),
      import('./useRoutedChainSelect'),
    ]);
    return { routerStandIn, useRoutedChainSelect };
  });
}

let routerStandIn: Awaited<ReturnType<typeof loadModules>>['routerStandIn'];
let useRoutedChainSelect: Awaited<ReturnType<typeof loadModules>>['useRoutedChainSelect'];

const PERSISTED_PARAMS = [ 'tab' ];

beforeAll(async() => {
  ({ routerStandIn, useRoutedChainSelect } = await loadModules());
});

beforeEach(() => {
  vi.stubGlobal('__multichainConfig', { chains: [ chainA, chainB ] });
  routerStandIn.reset({ pathname: '/txs', query: {} });
});

afterEach(cleanup);

describe('useRoutedChainSelect', () => {
  it('reads chain_id from the URL on mount', () => {
    routerStandIn.setQuery({ chain_id: chainB.id });

    const { result } = renderHook(() => useRoutedChainSelect(), { wrapper: routerStandIn.wrapper });

    expect(result.current.value).toEqual([ chainB.id ]);
  });

  it('pushes chain_id with the persisted params only', async() => {
    routerStandIn.setQuery({ tab: 'txs_local', page: '2' });
    const { result } = renderHook(() => useRoutedChainSelect({ persistedParams: PERSISTED_PARAMS }), { wrapper: routerStandIn.wrapper });

    await act(async() => {
      result.current.onValueChange({ value: [ chainB.id ] });
    });

    expect(routerStandIn.query).toEqual({ tab: 'txs_local', chain_id: chainB.id });
    expect(result.current.value).toEqual([ chainB.id ]);
  });

  it('follows the URL back to the previous chain on browser back navigation', async() => {
    const { result } = renderHook(() => useRoutedChainSelect({ persistedParams: PERSISTED_PARAMS }), { wrapper: routerStandIn.wrapper });

    await act(async() => {
      result.current.onValueChange({ value: [ chainB.id ] });
    });
    await act(async() => {
      result.current.onValueChange({ value: [ chainA.id ] });
    });
    expect(result.current.value).toEqual([ chainA.id ]);

    act(() => {
      routerStandIn.setQuery({ chain_id: chainB.id });
    });

    expect(result.current.value).toEqual([ chainB.id ]);
  });

  it('follows the URL back to the default chain when the previous URL named none', async() => {
    const { result } = renderHook(() => useRoutedChainSelect(), { wrapper: routerStandIn.wrapper });

    await act(async() => {
      result.current.onValueChange({ value: [ chainB.id ] });
    });

    act(() => {
      routerStandIn.setQuery({});
    });

    expect(result.current.value).toEqual([ chainA.id ]);
  });

  it('holds no value while loading and reads the URL once loaded', () => {
    routerStandIn.setQuery({ chain_id: chainB.id });
    const { result, rerender } = renderHook(
      ({ isLoading }: { isLoading: boolean }) => useRoutedChainSelect({ isLoading }),
      { wrapper: routerStandIn.wrapper, initialProps: { isLoading: true } },
    );

    expect(result.current.value).toBeUndefined();

    rerender({ isLoading: false });

    expect(result.current.value).toEqual([ chainB.id ]);
  });
});
