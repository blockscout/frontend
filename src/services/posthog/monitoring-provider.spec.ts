// @vitest-environment jsdom
import posthog from 'posthog-js';

import type { MonitoringReport } from 'src/shared/monitoring/report';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

type Envs = Array<[ string, string ]>;

const API_KEY = 'phc_test';
const CALL_TIME_MS = 1_752_600_000_000;
const CALL_TIME_S = 1_752_600_000;

const ENVS: Envs = [
  [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ],
  [ 'NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED', 'true' ],
  [ 'NEXT_PUBLIC_APP_ENV', 'staging' ],
  [ 'NEXT_PUBLIC_APP_INSTANCE', 'eth_sepolia' ],
  [ 'NEXT_PUBLIC_GIT_TAG', 'v2.9.0' ],
];

const APP_FACTS = {
  environment: 'staging',
  code_version: 'v2.9.0',
  app_instance: 'eth_sepolia',
};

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

async function importReadyProvider(envs: Envs = ENVS) {
  return withEnvs(envs, async() => {
    const { posthogMonitoringProvider } = await import('./monitoring-provider');
    await posthogMonitoringProvider.init();
    return posthogMonitoringProvider;
  });
}

describe('posthog monitoring provider', () => {
  beforeEach(() => {
    vi.spyOn(posthog, 'init').mockImplementation(() => posthog);
    vi.spyOn(posthog, 'captureException').mockImplementation(() => undefined);
  });

  describe('init', () => {
    it('should start the SDK when analytics never does', async() => {
      await importReadyProvider();

      expect(posthog.init).toHaveBeenCalledTimes(1);
      expect(posthog.init).toHaveBeenCalledWith(API_KEY, expect.objectContaining({ capture_exceptions: false }));
    });

    it.each([
      [ 'monitoring', 'analytics' ],
      [ 'analytics', 'monitoring' ],
    ] as const)('should make one SDK init for the page when %s starts before %s', async(first, second) => {
      await withEnvs(ENVS, async() => {
        const { posthogProvider } = await import('./provider');
        const { posthogMonitoringProvider } = await import('./monitoring-provider');
        const inits = {
          monitoring: () => posthogMonitoringProvider.init(),
          analytics: () => posthogProvider.init({ debug: false }),
        };

        await Promise.all([ inits[first](), inits[second]() ]);
      });

      expect(posthog.init).toHaveBeenCalledTimes(1);
    });

    it('should reject when the SDK init fails', async() => {
      vi.spyOn(posthog, 'init').mockImplementation(() => {
        throw new Error('init failed');
      });

      await withEnvs(ENVS, async() => {
        const { posthogMonitoringProvider } = await import('./monitoring-provider');

        await expect(posthogMonitoringProvider.init()).rejects.toThrow('init failed');
      });
    });

    it('should send nothing before the SDK is ready', async() => {
      await withEnvs(ENVS, async() => {
        const { posthogMonitoringProvider } = await import('./monitoring-provider');

        posthogMonitoringProvider.report(messageReport('too early'));
      });

      expect(posthog.captureException).not.toHaveBeenCalled();
    });
  });

  describe('an error report', () => {
    it.each([
      [ 'warn', 'warning' ],
      [ 'error', 'error' ],
      [ 'critical', 'fatal' ],
    ] as const)('should send the error itself with the %s level as %s', async(level, exceptionLevel) => {
      const provider = await importReadyProvider();
      const crash = new TypeError('Cannot read properties of undefined');

      provider.report(errorReport(crash, { level }));

      expect(posthog.captureException).toHaveBeenCalledWith(crash, { ...APP_FACTS, $exception_level: exceptionLevel });
      expect(vi.mocked(posthog.captureException).mock.calls[0][1]).not.toHaveProperty('title');
    });

    it('should send the custom data next to the app environment, code version and instance', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('boom');

      provider.report(errorReport(crash, { data: { resource: 'core:tx', status_code: 500 } }));

      expect(posthog.captureException).toHaveBeenCalledWith(crash, {
        resource: 'core:tx',
        status_code: 500,
        ...APP_FACTS,
        $exception_level: 'error',
      });
    });

    it('should keep the call site title as a property', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('monaco exploded');

      provider.report(errorReport(crash, { message: 'Code editor failed to render' }));

      expect(posthog.captureException).toHaveBeenCalledWith(crash, {
        title: 'Code editor failed to render',
        ...APP_FACTS,
        $exception_level: 'error',
      });
    });

    it('should not let custom data replace the level or an app fact', async() => {
      const provider = await importReadyProvider();
      const crash = new Error('boom');

      provider.report(errorReport(crash, { level: 'warn', data: { environment: 'spoofed', $exception_level: 'fatal' } }));

      expect(posthog.captureException).toHaveBeenCalledWith(crash, { ...APP_FACTS, $exception_level: 'warning' });
    });
  });

  describe('a message report', () => {
    it.each([
      [ 'warn', 'warning' ],
      [ 'error', 'error' ],
      [ 'critical', 'fatal' ],
    ] as const)('should send the text as the exception with the %s level as %s', async(level, exceptionLevel) => {
      const provider = await importReadyProvider();

      provider.report(messageReport('Test error', { level, data: { payload: 'foo' } }));

      expect(posthog.captureException).toHaveBeenCalledWith('Test error', {
        payload: 'foo',
        ...APP_FACTS,
        $exception_level: exceptionLevel,
      });
    });
  });

  it('should attach the time of the call in seconds to a replayed report', async() => {
    const provider = await importReadyProvider();

    provider.report(messageReport('Client fetch failed', { isReplayed: true }));

    expect(posthog.captureException).toHaveBeenCalledWith('Client fetch failed', {
      client_timestamp: CALL_TIME_S,
      ...APP_FACTS,
      $exception_level: 'error',
    });
  });

  describe('through the monitoring layer', () => {
    it('should replay a report made before the SDK init once it completes', async() => {
      await withEnvs(ENVS, async() => {
        const queue = await import('src/shared/monitoring/queue');

        queue.getClient()?.error('Test error', { payload: 'foo' });
        expect(posthog.captureException).not.toHaveBeenCalled();

        await queue.init();
      });

      expect(posthog.captureException).toHaveBeenCalledTimes(1);
      expect(posthog.captureException).toHaveBeenCalledWith('Test error', expect.objectContaining({
        payload: 'foo',
        client_timestamp: expect.any(Number),
        $exception_level: 'error',
      }));
    });

    it('should report a page crash on a page where analytics never initializes', async() => {
      const crash = new Error('render error');

      await withEnvs(ENVS, async() => {
        const queue = await import('src/shared/monitoring/queue');

        queue.getClient()?.critical(crash);
        await queue.init();
      });

      expect(posthog.captureException).toHaveBeenCalledWith(crash, expect.objectContaining({ $exception_level: 'fatal' }));
    });

    it('should turn the layer off for the page load when the SDK init fails and no other provider is enabled', async() => {
      vi.spyOn(posthog, 'init').mockImplementation(() => {
        throw new Error('init failed');
      });

      await withEnvs(ENVS, async() => {
        const queue = await import('src/shared/monitoring/queue');

        queue.getClient()?.error('Test error');

        expect(await queue.init()).toBe(false);
        expect(queue.getClient()).toBeUndefined();
      });

      expect(posthog.captureException).not.toHaveBeenCalled();
    });
  });
});
