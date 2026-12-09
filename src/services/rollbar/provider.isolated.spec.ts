import type { Configuration } from 'rollbar';

import type { MonitoringReport } from 'src/shared/monitoring/report';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

const rollbarInstance = vi.hoisted(() => ({
  warn: vi.fn(),
  error: vi.fn(),
  critical: vi.fn(),
}));

const RollbarMock = vi.hoisted(() => vi.fn<(config: Configuration) => unknown>(function Rollbar() {
  return rollbarInstance;
}));

vi.mock('rollbar', () => ({ 'default': RollbarMock }));

const ACCESS_TOKEN = 'test-token';
const PROVIDER_ENVS: Array<[ string, string ]> = [
  [ 'NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN', ACCESS_TOKEN ],
  [ 'NEXT_PUBLIC_APP_ENV', 'staging' ],
  [ 'NEXT_PUBLIC_GIT_TAG', 'v2.3.4' ],
  [ 'NEXT_PUBLIC_APP_INSTANCE', 'eth_sepolia' ],
  [ 'NEXT_PUBLIC_APP_HOST', 'eth-sepolia.blockscout.com' ],
];
const CALL_TIME_MS = 1_752_600_000_000;
const CALL_TIME_S = 1_752_600_000;

const REPORT_DEFAULTS = {
  level: 'error',
  data: undefined,
  timestamp: CALL_TIME_MS,
  isReplayed: false,
  isUncaught: false,
} as const;

function messageReport(message: string, overrides: Partial<MonitoringReport> = {}): MonitoringReport {
  return { ...REPORT_DEFAULTS, ...overrides, message, error: undefined };
}

function errorReport(error: Error, overrides: Partial<MonitoringReport> = {}): MonitoringReport {
  return { ...REPORT_DEFAULTS, message: undefined, ...overrides, error };
}

async function importReadyProvider() {
  return withEnvs(PROVIDER_ENVS, async() => {
    const { rollbarProvider } = await import('./provider');
    await rollbarProvider.init();
    return rollbarProvider;
  });
}

describe('rollbar monitoring provider', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
  });

  describe('init', () => {
    it('should create the SDK instance with the app environment, version and instance, and with source maps on', async() => {
      await importReadyProvider();

      expect(RollbarMock).toHaveBeenCalledWith({
        accessToken: ACCESS_TOKEN,
        environment: 'staging',
        payload: {
          code_version: 'v2.3.4',
          app_instance: 'eth_sepolia',
          client: { javascript: { source_map_enabled: true, code_version: 'v2.3.4' } },
        },
        transform: expect.any(Function),
        hostSafeList: [ 'dynamichost' ],
        captureUncaught: false,
        captureUnhandledRejections: false,
      });
    });

    it('should point a frame on the app host to the safe-listed source maps host, and no frame of another host', async() => {
      await importReadyProvider();
      const { transform } = RollbarMock.mock.calls[0][0];
      const ownTrace = { body: { trace: { frames: [ { filename: 'https://eth-sepolia.blockscout.com/_next/static/chunks/0a1b.js' } ] } } };
      const foreignTrace = { body: { trace: { frames: [ { filename: 'https://eth.blockscout.com/_next/static/chunks/0a1b.js' } ] } } };

      await transform?.(ownTrace, {});
      await transform?.(foreignTrace, {});

      expect(ownTrace.body.trace.frames[0].filename).toBe('http://dynamichost/_next/static/chunks/0a1b.js');
      expect(foreignTrace.body.trace.frames[0].filename).toBe('https://eth.blockscout.com/_next/static/chunks/0a1b.js');
    });

    it('should let every trace through when the app host is not configured', async() => {
      await withEnvs([ ...PROVIDER_ENVS, [ 'NEXT_PUBLIC_APP_HOST', '' ] ], async() => {
        const { rollbarProvider } = await import('./provider');
        await rollbarProvider.init();
      });

      expect(RollbarMock).toHaveBeenCalledWith(expect.objectContaining({ hostSafeList: [] }));
    });

    it('should reject when there is no client token', async() => {
      await withEnvs([ [ 'NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN', '' ] ], async() => {
        const { rollbarProvider } = await import('./provider');

        await expect(rollbarProvider.init()).rejects.toThrow('Rollbar client token is not configured');
      });
      expect(RollbarMock).not.toHaveBeenCalled();
    });

    it('should reject when the SDK fails to load', async() => {
      RollbarMock.mockImplementationOnce(() => {
        throw new Error('chunk load failed');
      });

      await expect(importReadyProvider()).rejects.toThrow('chunk load failed');
    });
  });

  describe('a message report', () => {
    it('should send the message alone when it has no custom data', async() => {
      const provider = await importReadyProvider();

      provider.report(messageReport('QR code generation failed', { level: 'warn' }));

      expect(rollbarInstance.warn).toHaveBeenCalledWith('QR code generation failed');
    });

    it('should send the message with its custom data at the level of the call', async() => {
      const provider = await importReadyProvider();

      provider.report(messageReport('Client fetch failed', { level: 'warn', data: { resource: 'core:stats', status_code: 500 } }));
      provider.report(messageReport('Test error', { level: 'error', data: { payload: 'foo' } }));

      expect(rollbarInstance.warn).toHaveBeenCalledWith('Client fetch failed', { resource: 'core:stats', status_code: 500 });
      expect(rollbarInstance.error).toHaveBeenCalledWith('Test error', { payload: 'foo' });
    });

    it('should send a thrown non-Error value as custom data under its message', async() => {
      const provider = await importReadyProvider();
      const thrown = { code: 'BOOM' };

      provider.report(messageReport('Uncaught object', { data: { error: thrown }, isUncaught: true }));

      expect(rollbarInstance.error).toHaveBeenCalledWith('Uncaught object', { error: thrown });
    });
  });

  describe('an error report', () => {
    it('should send an uncaught error as the Error instance', async() => {
      const provider = await importReadyProvider();
      const uncaught = new Error('uncaught boom');

      provider.report(errorReport(uncaught, { isUncaught: true }));

      expect(rollbarInstance.error).toHaveBeenCalledWith(uncaught);
    });

    it('should send an error boundary crash as its message with the cause and the stack as custom data', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('Cannot read properties of undefined', { cause: { resource: 'core:tx' } });
      crash.stack = 'Error: Cannot read properties of undefined\n    at Page (page.js:1:1)';

      provider.report(errorReport(crash, { level: 'critical' }));

      expect(rollbarInstance.critical).toHaveBeenCalledWith('Cannot read properties of undefined', {
        cause: { resource: 'core:tx' },
        stack: 'Error: Cannot read properties of undefined\n    at Page (page.js:1:1)',
      });
    });

    it('should leave out of an error boundary crash a cause that is not an object', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('boom', { cause: 'timeout' });
      crash.stack = 'Error: boom';

      provider.report(errorReport(crash, { level: 'critical' }));

      expect(rollbarInstance.critical).toHaveBeenCalledWith('boom', { cause: undefined, stack: 'Error: boom' });
    });

    it('should send a code editor crash under the call site title with the raw cause and stack', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('monaco exploded', { cause: 'worker failed' });
      crash.stack = 'Error: monaco exploded\n    at https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor.js:1:1';

      provider.report(errorReport(crash, { message: 'Code editor failed to render' }));

      expect(rollbarInstance.error).toHaveBeenCalledWith('Code editor failed to render', {
        cause: 'worker failed',
        stack: 'Error: monaco exploded\n    at https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor.js:1:1',
      });
    });
  });

  describe('a replayed report', () => {
    it('should attach the time of the call in seconds to the custom data', async() => {
      const provider = await importReadyProvider();

      provider.report(messageReport('Client fetch failed', { level: 'warn', data: { resource: 'core:stats' }, isReplayed: true }));

      expect(rollbarInstance.warn).toHaveBeenCalledWith('Client fetch failed', { client_timestamp: CALL_TIME_S, resource: 'core:stats' });
    });

    it('should attach the time of the call when the report has no custom data', async() => {
      const provider = await importReadyProvider();
      const uncaught = new Error('uncaught boom');

      provider.report(messageReport('bare message', { isReplayed: true }));
      provider.report(errorReport(uncaught, { isReplayed: true, isUncaught: true }));

      expect(rollbarInstance.error).toHaveBeenCalledWith('bare message', { client_timestamp: CALL_TIME_S });
      expect(rollbarInstance.error).toHaveBeenCalledWith(uncaught, { client_timestamp: CALL_TIME_S });
    });
  });

  it('should send nothing before init', async() => {
    const { rollbarProvider } = await import('./provider');

    rollbarProvider.report(messageReport('too early'));

    expect(rollbarInstance.error).not.toHaveBeenCalled();
  });
});
