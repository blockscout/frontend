// @vitest-environment jsdom
import type Rollbar from 'rollbar';

import { describe, expect, it } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

const APP_HOST = 'eth.blockscout.com';
const OWN_CHUNK = 'https://eth.blockscout.com/_next/static/chunks/0a1b.js';
const FOREIGN_CHUNK = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor.js';

function thrownAt(fileName: string): Error {
  const error = new Error('boom');
  error.stack = `Error: boom\n    at O (${ fileName }:1:22318)`;
  return error;
}

// The app's bundler picks the browser build of the SDK, Node picks the server one, which has no host safe list.
async function createBrowserSdk(appHost: string): Promise<Rollbar> {
  return withEnvs([ [ 'NEXT_PUBLIC_APP_HOST', appHost ] ], async() => {
    const [ { 'default': BrowserRollbar }, { buildClientConfig } ] = await Promise.all([
      import('rollbar/dist/rollbar.umd.min.js') as Promise<{ 'default': typeof Rollbar }>,
      import('./clientConfig'),
    ]);
    return new BrowserRollbar({ ...buildClientConfig('test-token'), transmit: false, autoInstrument: false });
  });
}

// With transmit off, the SDK answers an item that passed all of its checks with this error, and a dropped item with none.
async function isSent(sdk: Rollbar, error: Error): Promise<boolean> {
  const outcome = await new Promise<unknown>((resolve) => sdk.error(error, resolve));
  return outcome instanceof Error && outcome.message === 'Transmit disabled';
}

describe('the client config in the browser SDK', () => {
  it('should send an error thrown on the app host', async() => {
    const sdk = await createBrowserSdk(APP_HOST);

    expect(await isSent(sdk, thrownAt(OWN_CHUNK))).toBe(true);
  });

  it('should drop an error with no frame on the app host', async() => {
    const sdk = await createBrowserSdk(APP_HOST);

    expect(await isSent(sdk, thrownAt(FOREIGN_CHUNK))).toBe(false);
  });

  it('should send an error of any host when the app host is not configured', async() => {
    const sdk = await createBrowserSdk('');

    expect(await isSent(sdk, thrownAt(FOREIGN_CHUNK))).toBe(true);
  });
});
