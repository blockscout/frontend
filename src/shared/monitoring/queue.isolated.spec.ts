/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MonitoringProvider } from './provider';

interface FakeProvider extends MonitoringProvider {
  readonly init: ReturnType<typeof vi.fn<MonitoringProvider['init']>>;
  readonly report: ReturnType<typeof vi.fn<MonitoringProvider['report']>>;
}

const mockState = vi.hoisted(() => ({
  enabledProviders: [] as Array<MonitoringProvider>,
}));

vi.mock('./providers', () => ({
  getEnabledProviders: () => mockState.enabledProviders,
}));

const CALL_TIME_MS = 1_752_600_000_000;
const QUEUE_CAP = 100;
// Uncaught errors are only forwarded when the browser attributes them to a script in our own bundle
// (`/_next/`); this is the filename such an event carries.
const APP_BUNDLE_FILENAME = 'https://host.blockscout.com/_next/static/chunks/main.js';

function createProvider(): FakeProvider {
  return {
    init: vi.fn<MonitoringProvider['init']>().mockResolvedValue(undefined),
    report: vi.fn<MonitoringProvider['report']>(),
  };
}

function createFailingProvider(): FakeProvider {
  return {
    init: vi.fn<MonitoringProvider['init']>().mockRejectedValue(new Error('chunk load failed')),
    report: vi.fn<MonitoringProvider['report']>(),
  };
}

async function importQueue() {
  return await import('./queue');
}

describe('monitoring queue', () => {
  let provider: FakeProvider;

  beforeEach(() => {
    vi.resetModules();
    provider = createProvider();
    mockState.enabledProviders = [ provider ];
    vi.spyOn(Date, 'now').mockReturnValue(CALL_TIME_MS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('before init', () => {
    it('should buffer reports and replay them with the time of the call once the provider is ready', async() => {
      const queue = await importQueue();

      queue.getClient()?.warn('Client fetch failed', { resource: 'core:stats' });
      queue.getClient()?.critical(new Error('boom'));
      expect(provider.report).not.toHaveBeenCalled();

      const isReady = await queue.init();

      expect(isReady).toBe(true);
      expect(provider.report.mock.calls).toEqual([
        [ {
          level: 'warn',
          message: 'Client fetch failed',
          error: undefined,
          data: { resource: 'core:stats' },
          timestamp: CALL_TIME_MS,
          isReplayed: true,
          isUncaught: false,
        } ],
        [ {
          level: 'critical',
          message: undefined,
          error: new Error('boom'),
          data: undefined,
          timestamp: CALL_TIME_MS,
          isReplayed: true,
          isUncaught: false,
        } ],
      ]);
    });

    it('should drop reports once the buffer is full', async() => {
      const queue = await importQueue();

      for (let i = 0; i < QUEUE_CAP + 5; i++) {
        queue.getClient()?.warn(`msg-${ i }`);
      }
      await queue.init();

      expect(provider.report).toHaveBeenCalledTimes(QUEUE_CAP);
    });
  });

  describe('after init', () => {
    it('should pass a report straight to the provider, not marked as replayed', async() => {
      const queue = await importQueue();
      await queue.init();

      queue.getClient()?.error('Test error', { payload: 'foo' });

      expect(provider.report).toHaveBeenCalledWith({
        level: 'error',
        message: 'Test error',
        error: undefined,
        data: { payload: 'foo' },
        timestamp: CALL_TIME_MS,
        isReplayed: false,
        isUncaught: false,
      });
    });

    it('should keep the call site title next to the error it reports', async() => {
      const queue = await importQueue();
      await queue.init();
      const error = new Error('render failed');

      queue.getClient()?.error({ message: 'Code editor failed to render', error });

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Code editor failed to render',
        error,
      }));
    });

    it('should share one init across concurrent callers', async() => {
      const queue = await importQueue();

      const [ first, second ] = await Promise.all([ queue.init(), queue.init() ]);

      expect(first).toBe(true);
      expect(second).toBe(true);
      expect(provider.init).toHaveBeenCalledTimes(1);
    });
  });

  describe('with no provider enabled', () => {
    beforeEach(() => {
      mockState.enabledProviders = [];
    });

    it('should give no client and resolve init to false', async() => {
      const queue = await importQueue();

      expect(queue.getClient()).toBeUndefined();
      expect(await queue.init()).toBe(false);
    });

    it('should install no window listener', async() => {
      const queue = await importQueue();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');

      queue.installEarlyListener();

      expect(addEventListenerSpy).not.toHaveBeenCalled();
    });

    it('should schedule no init', async() => {
      const queue = await importQueue();
      const setTimeoutSpy = vi.spyOn(window, 'setTimeout');

      queue.scheduleInit();

      expect(setTimeoutSpy).not.toHaveBeenCalled();
    });
  });

  describe('when a provider fails to load', () => {
    it('should disable the client and remove the early listener when it was the only one', async() => {
      const failingProvider = createFailingProvider();
      mockState.enabledProviders = [ failingProvider ];
      const queue = await importQueue();

      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      queue.installEarlyListener();
      const errorHandler = addEventListenerSpy.mock.calls.find((call) => call[0] === 'error')?.[1];
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

      queue.getClient()?.warn('pre-fail');
      expect(await queue.init()).toBe(false);

      expect(queue.getClient()).toBeUndefined();
      expect(failingProvider.report).not.toHaveBeenCalled();
      expect(errorHandler).toBeTypeOf('function');
      expect(removeEventListenerSpy).toHaveBeenCalledWith('error', errorHandler, true);
    });

    it('should keep reporting to the other providers', async() => {
      const failingProvider = createFailingProvider();
      mockState.enabledProviders = [ failingProvider, provider ];
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      queue.getClient()?.warn('pre-fail');
      expect(await queue.init()).toBe(true);
      queue.getClient()?.warn('post-fail');
      window.dispatchEvent(new ErrorEvent('error', { message: 'boom', error: new Error('boom'), filename: APP_BUNDLE_FILENAME }));

      expect(failingProvider.report).not.toHaveBeenCalled();
      expect(provider.report.mock.calls.map(([ report ]) => report.message ?? report.error?.message)).toEqual([ 'pre-fail', 'post-fail', 'boom' ]);

      remove();
    });
  });

  describe('with several providers', () => {
    it('should not hold a ready provider back while another is still loading', async() => {
      const slowProvider = createProvider();
      const slowInit = Promise.withResolvers<void>();
      slowProvider.init.mockReturnValue(slowInit.promise);
      mockState.enabledProviders = [ slowProvider, provider ];
      const queue = await importQueue();

      queue.getClient()?.warn('early');
      const initPromise = queue.init();
      await vi.waitFor(() => expect(provider.report).toHaveBeenCalledTimes(1));
      queue.getClient()?.warn('late');

      expect(provider.report).toHaveBeenCalledTimes(2);
      expect(slowProvider.report).not.toHaveBeenCalled();

      slowInit.resolve();
      await initPromise;

      expect(slowProvider.report.mock.calls.map(([ report ]) => [ report.message, report.isReplayed ])).toEqual([
        [ 'early', true ],
        [ 'late', true ],
      ]);
    });
  });

  describe('early listener', () => {
    it('should buffer an uncaught error from the app bundle until init', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      const uncaught = new Error('uncaught boom');

      window.dispatchEvent(new ErrorEvent('error', { message: 'uncaught boom', error: uncaught, filename: APP_BUNDLE_FILENAME }));
      expect(provider.report).not.toHaveBeenCalled();

      await queue.init();

      expect(provider.report).toHaveBeenCalledWith({
        level: 'error',
        message: undefined,
        error: uncaught,
        data: undefined,
        timestamp: CALL_TIME_MS,
        isReplayed: true,
        isUncaught: true,
      });

      remove();
    });

    it('should report a non-Error thrown value under the event message with the value as custom data', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      const thrown = { code: 'BOOM' };

      window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught object', error: thrown, filename: APP_BUNDLE_FILENAME }));
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Uncaught object',
        error: undefined,
        data: { error: thrown },
        isUncaught: true,
      }));

      remove();
    });

    it('should report a thrown string as the message', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      window.dispatchEvent(new ErrorEvent('error', { message: 'Uncaught thrown text', error: 'thrown text', filename: APP_BUNDLE_FILENAME }));
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'thrown text', error: undefined, data: undefined }));

      remove();
    });

    it('should fall back to the event message when there is no error object', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      window.dispatchEvent(new ErrorEvent('error', { message: 'Boom with no error object', error: null, filename: APP_BUNDLE_FILENAME }));
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Boom with no error object',
        error: undefined,
        data: undefined,
      }));

      remove();
    });

    it('should use a fallback message when the event carries neither an error nor a message', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      window.dispatchEvent(new ErrorEvent('error', { message: '', error: null, filename: APP_BUNDLE_FILENAME }));
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'Uncaught error', error: undefined }));

      remove();
    });

    it('should ignore uncaught errors that did not originate in our own bundle', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      // Opaque cross-origin error: masked to "Script error." with no source (e.g. #338).
      window.dispatchEvent(new ErrorEvent('error', { message: 'Script error.', error: null }));
      // Browser extension.
      window.dispatchEvent(new ErrorEvent('error', {
        message: 'boom',
        error: new Error('boom'),
        filename: 'chrome-extension://abcdef/inject.js',
      }));
      // In-app-browser / userscript inline script attributed to the document URL, not `/_next/`.
      window.dispatchEvent(new ErrorEvent('error', {
        message: 'boom',
        error: new Error('boom'),
        filename: 'https://host.blockscout.com/address/0xabc',
      }));
      await queue.init();

      expect(provider.report).not.toHaveBeenCalled();

      remove();
    });

    it('should ignore resource load error events', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      const img = document.createElement('img');
      document.body.appendChild(img);

      img.dispatchEvent(new ErrorEvent('error', { message: '', error: null }));
      await queue.init();

      expect(provider.report).not.toHaveBeenCalled();

      remove();
      img.remove();
    });

    it('should stop reporting once removed', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      await queue.init();

      remove();
      window.dispatchEvent(new ErrorEvent('error', { message: 'Boom with no error object', error: null, filename: APP_BUNDLE_FILENAME }));

      expect(provider.report).not.toHaveBeenCalled();
    });
  });
});
