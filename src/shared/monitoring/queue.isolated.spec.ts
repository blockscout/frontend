/** @vitest-environment jsdom */

import { SECOND } from 'src/toolkit/utils/consts';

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
const PAGE_LOAD_CAP = 10;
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

// jsdom's `DOMException` is not an instance of the test realm's `Error`, as a browser's is.
function createNamedError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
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
    vi.unstubAllGlobals();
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

    it('should take a report made where there is no window, as on the server', async() => {
      const queue = await importQueue();

      vi.stubGlobal('window', undefined);
      queue.getClient()?.error('Server render failed');
      vi.unstubAllGlobals();
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({ message: 'Server render failed' }));
    });
  });

  describe('scheduled init', () => {
    it('should start init when the browser is idle, at most 2 seconds later', async() => {
      const requestIdleCallback = vi.fn<typeof window.requestIdleCallback>().mockReturnValue(1);
      vi.stubGlobal('requestIdleCallback', requestIdleCallback);
      const queue = await importQueue();

      queue.scheduleInit();

      expect(requestIdleCallback).toHaveBeenCalledWith(expect.any(Function), { timeout: 2 * SECOND });
      expect(provider.init).not.toHaveBeenCalled();

      const startInit = requestIdleCallback.mock.calls[0][0];
      startInit({ didTimeout: false, timeRemaining: () => 0 });

      await vi.waitFor(() => expect(provider.init).toHaveBeenCalledTimes(1));
    });

    it('should start init on a timer where the browser has no idle callback', async() => {
      vi.stubGlobal('requestIdleCallback', undefined);
      const queue = await importQueue();

      queue.scheduleInit();

      await vi.waitFor(() => expect(provider.init).toHaveBeenCalledTimes(1));
    });
  });

  describe('the cap of reports per page load', () => {
    it('should send the 11th report to no provider', async() => {
      const otherProvider = createProvider();
      mockState.enabledProviders = [ provider, otherProvider ];
      const queue = await importQueue();
      await queue.init();

      for (let i = 1; i <= PAGE_LOAD_CAP + 2; i++) {
        queue.getClient()?.warn(`msg-${ i }`);
      }

      expect(provider.report).toHaveBeenCalledTimes(PAGE_LOAD_CAP);
      expect(otherProvider.report).toHaveBeenCalledTimes(PAGE_LOAD_CAP);
      expect(provider.report).toHaveBeenLastCalledWith(expect.objectContaining({ message: 'msg-10' }));
    });

    it('should count buffered, sent and uncaught reports together', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();

      for (let i = 1; i <= 4; i++) {
        queue.getClient()?.warn(`buffered-${ i }`);
      }
      await queue.init();
      for (let i = 1; i <= 4; i++) {
        window.dispatchEvent(new ErrorEvent('error', { message: `uncaught-${ i }`, error: null, filename: APP_BUNDLE_FILENAME }));
      }
      for (let i = 1; i <= 4; i++) {
        queue.getClient()?.error(`sent-${ i }`);
      }

      expect(provider.report).toHaveBeenCalledTimes(PAGE_LOAD_CAP);
      expect(provider.report).toHaveBeenLastCalledWith(expect.objectContaining({ message: 'sent-2' }));

      remove();
    });

    it('should not count a filtered report', async() => {
      const queue = await importQueue();
      await queue.init();

      for (let i = 1; i <= PAGE_LOAD_CAP; i++) {
        queue.getClient()?.warn('Failed to fetch');
      }
      for (let i = 1; i <= PAGE_LOAD_CAP; i++) {
        queue.getClient()?.warn(`msg-${ i }`);
      }

      expect(provider.report.mock.calls.map(([ report ]) => report.message)).toEqual([
        'msg-1', 'msg-2', 'msg-3', 'msg-4', 'msg-5', 'msg-6', 'msg-7', 'msg-8', 'msg-9', 'msg-10',
      ]);
    });
  });

  describe('a filtered report', () => {
    let otherProvider: FakeProvider;

    beforeEach(() => {
      otherProvider = createProvider();
      mockState.enabledProviders = [ provider, otherProvider ];
    });

    it('should reach no provider when it is made before init', async() => {
      const queue = await importQueue();

      queue.getClient()?.error('Failed to fetch');
      await queue.init();

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();
    });

    it.each([
      'Resource load error',
      'Required param not provided',
      'Network Error',
      'Failed to fetch',
      'Blocked a frame from accessing a cross-origin frame.',
      'Route change was cancelled navigation',
      'The node to be removed is not a child of this node.',
      'Proposal expired',
      'Pairing expired',
      'Session request expired',
      'JWT validation error: JWT Token is not yet valid',
      'Cannot add property revert, object is not extensible',
      'The script at \'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/base/worker/workerMain.js\' failed to load.',
    ])('should reach no provider with the message "%s"', async(message) => {
      const queue = await importQueue();
      await queue.init();

      queue.getClient()?.error(message);
      queue.getClient()?.error(new Error(message));

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();
    });

    it('should reach no provider when the error boundary reports a NotFoundError', async() => {
      const queue = await importQueue();
      await queue.init();
      const crash = createNamedError('NotFoundError', 'Failed to execute \'removeChild\' on \'Node\': The node to be removed is not a child of this node.');

      queue.getClient()?.critical(crash);

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();
    });

    it.each([ 'AbortError', 'NotFoundError' ])('should reach no provider when it is an uncaught %s', async(errorClass) => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      await queue.init();
      const error = createNamedError(errorClass, 'The operation failed');

      window.dispatchEvent(new ErrorEvent('error', { message: error.message, error, filename: APP_BUNDLE_FILENAME }));

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();

      remove();
    });

    it('should reach no provider when it is an uncaught error with a frame in the Monaco CDN bundle', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      await queue.init();
      const error = new Error('Can only have one anonymous define call per script file');
      error.stack = [
        'Error: Can only have one anonymous define call per script file',
        '    at define (https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor/editor.main.js:1:1)',
        `    at getProvider (${ APP_BUNDLE_FILENAME }:1:1)`,
      ].join('\n');

      window.dispatchEvent(new ErrorEvent('error', { message: error.message, error, filename: APP_BUNDLE_FILENAME }));

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();

      remove();
    });

    it.each([
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (X11; Linux x86_64) headless Chrome/126.0.0.0',
    ])('should reach no provider when the user agent is %s', async(userAgent) => {
      vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);
      const queue = await importQueue();
      await queue.init();

      queue.getClient()?.error('Test error');

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();
    });

    it('should reach no provider when the page URL is inside the app bundle path', async() => {
      const pageUrl = window.location.href;
      window.history.replaceState(null, '', '/_next/static/chunks/main.js');
      const queue = await importQueue();
      await queue.init();

      queue.getClient()?.error('Test error');
      window.history.replaceState(null, '', pageUrl);

      expect(provider.report).not.toHaveBeenCalled();
      expect(otherProvider.report).not.toHaveBeenCalled();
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

    it('should fall back to the event message when the engine leaves the error undefined', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      const event = new ErrorEvent('error', { message: 'Boom with an undefined error', filename: APP_BUNDLE_FILENAME });
      Object.defineProperty(event, 'error', { value: undefined });

      window.dispatchEvent(event);
      await queue.init();

      expect(provider.report).toHaveBeenCalledWith(expect.objectContaining({
        message: 'Boom with an undefined error',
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

    it('should ignore resource load error events, even for a file in the app bundle', async() => {
      const queue = await importQueue();
      const remove = queue.installEarlyListener();
      const img = document.createElement('img');
      document.body.appendChild(img);

      img.dispatchEvent(new ErrorEvent('error', { message: '', error: null }));
      img.dispatchEvent(new ErrorEvent('error', { message: '', error: null, filename: APP_BUNDLE_FILENAME }));
      await queue.init();

      expect(provider.report).not.toHaveBeenCalled();

      remove();
      img.remove();
    });

    it('should ignore an error event that carries no file name', async() => {
      const queue = await importQueue();
      const addEventListenerSpy = vi.spyOn(window, 'addEventListener');
      const remove = queue.installEarlyListener();
      const handleError = addEventListenerSpy.mock.calls.find((call) => call[0] === 'error')?.[1];
      await queue.init();

      expect(handleError).toBeTypeOf('function');
      // A plain `Event` named `error`, which third-party code can dispatch on the window, has no `filename`.
      // Called directly, because jsdom swallows an exception thrown inside a dispatched listener.
      expect(() => typeof handleError === 'function' && handleError(new Event('error'))).not.toThrow();
      expect(provider.report).not.toHaveBeenCalled();

      remove();
    });

    it('should install nothing where there is no window', async() => {
      const queue = await importQueue();

      vi.stubGlobal('window', undefined);
      queue.installEarlyListener();
      vi.unstubAllGlobals();
      const remove = queue.installEarlyListener();
      await queue.init();
      window.dispatchEvent(new ErrorEvent('error', { message: 'Boom with no error object', error: null, filename: APP_BUNDLE_FILENAME }));

      expect(provider.report).toHaveBeenCalledTimes(1);

      remove();
    });

    it('should keep reporting when a removal left over from an earlier install is called again', async() => {
      const queue = await importQueue();
      const removeFirst = queue.installEarlyListener();
      removeFirst();
      const removeSecond = queue.installEarlyListener();
      await queue.init();

      removeFirst();
      window.dispatchEvent(new ErrorEvent('error', { message: 'Boom with no error object', error: null, filename: APP_BUNDLE_FILENAME }));

      expect(provider.report).toHaveBeenCalledTimes(1);

      removeSecond();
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
