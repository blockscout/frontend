// @vitest-environment jsdom
import type { Configuration } from 'rollbar';

import { describe, expect, it, vi } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

const ENVS: Array<[ string, string ]> = [
  [ 'NEXT_PUBLIC_APP_ENV', 'staging' ],
  [ 'NEXT_PUBLIC_GIT_TAG', 'v2.3.4' ],
  [ 'NEXT_PUBLIC_APP_INSTANCE', 'eth_sepolia' ],
  [ 'NEXT_PUBLIC_APP_HOST', 'eth-sepolia.blockscout.com' ],
];

async function buildConfig(): Promise<Configuration> {
  return withEnvs(ENVS, async() => {
    const { buildServerConfig } = await import('./serverConfig');
    return buildServerConfig('test-token');
  });
}

describe('buildServerConfig', () => {
  it('should turn source maps on in the browser, where the error page reports browser chunks', async() => {
    const config = await buildConfig();

    expect(config).toEqual({
      accessToken: 'test-token',
      environment: 'staging',
      payload: {
        code_version: 'v2.3.4',
        app_instance: 'eth_sepolia',
        client: { javascript: { source_map_enabled: true, code_version: 'v2.3.4' } },
      },
      transform: expect.any(Function),
      checkIgnore: expect.any(Function),
      captureUncaught: false,
      captureUnhandledRejections: false,
    });
  });

  it('should leave source maps off on the server and capture the uncaught errors there', async() => {
    vi.stubGlobal('window', undefined);
    const config = await buildConfig();
    vi.unstubAllGlobals();

    expect(config.payload).toEqual({ code_version: 'v2.3.4', app_instance: 'eth_sepolia' });
    expect(config.captureUncaught).toBe(true);
  });

  it('should point a frame on the app host to the source maps host', async() => {
    const config = await buildConfig();
    const payload = { body: { trace: { frames: [ { filename: 'https://eth-sepolia.blockscout.com/_next/static/chunks/0a1b.js' } ] } } };

    await config.transform?.(payload, {});

    expect(payload.body.trace.frames[0].filename).toBe('http://dynamichost/_next/static/chunks/0a1b.js');
  });

  it('should ignore an item of an ignored exception class and keep any other', async() => {
    const config = await buildConfig();

    expect(config.checkIgnore?.(false, [], { body: { trace: { exception: { 'class': 'AbortError' } } } })).toBe(true);
    expect(config.checkIgnore?.(false, [], { body: { trace: { exception: { 'class': 'TypeError' } } } })).toBe(false);
  });
});
