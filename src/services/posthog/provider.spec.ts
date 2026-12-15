import posthog from 'posthog-js';

import { beforeEach, describe, expect, it, vi } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

const API_KEY = 'phc_test';
const CALL_TIME_MS = 1_752_600_000_000;
const NO_TRACK_OPTIONS = {};

async function initProvider(envs: Array<[ string, string ]>, debug = false) {
  return withEnvs(envs, async() => {
    const { posthogProvider } = await import('./provider');
    await posthogProvider.init({ debug });
    return posthogProvider;
  });
}

describe('posthog provider', () => {
  beforeEach(() => {
    vi.spyOn(posthog, 'init').mockImplementation(() => posthog);
    vi.spyOn(posthog, 'set_config').mockImplementation(() => undefined);
    vi.spyOn(posthog, 'capture').mockImplementation(() => undefined);
    vi.spyOn(posthog, 'identify').mockImplementation(() => undefined);
    vi.spyOn(posthog, 'setPersonProperties').mockImplementation(() => undefined);
  });

  it('should initialize the SDK with the app defaults', async() => {
    await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    expect(posthog.init).toHaveBeenCalledWith(API_KEY, {
      api_host: 'https://eu.i.posthog.com',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      capture_exceptions: false,
      error_tracking: { captureExtensionExceptions: true },
      disable_session_recording: true,
      advanced_disable_flags: true,
      persistence: 'localStorage',
    });
    expect(posthog.set_config).not.toHaveBeenCalled();
  });

  it('should turn the SDK debug mode on after the init when asked to', async() => {
    await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ], true);

    expect(posthog.set_config).toHaveBeenCalledWith({ debug: true });
  });

  it('should turn the debug mode on when the monitoring provider has already started the SDK', async() => {
    await withEnvs([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ], async() => {
      const { posthogMonitoringProvider } = await import('./monitoring-provider');
      const { posthogProvider } = await import('./provider');

      await posthogMonitoringProvider.init();
      await posthogProvider.init({ debug: true });
    });

    expect(posthog.init).toHaveBeenCalledTimes(1);
    expect(posthog.set_config).toHaveBeenCalledWith({ debug: true });
  });

  it('should initialize the SDK once when init is called again', async() => {
    await withEnvs([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ], async() => {
      const { posthogProvider } = await import('./provider');

      await posthogProvider.init({ debug: false });
      await posthogProvider.init({ debug: false });
    });

    expect(posthog.init).toHaveBeenCalledTimes(1);
  });

  it('should let the config overrides win over the app defaults', async() => {
    await initProvider([
      [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ],
      [ 'NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES', '{"disable_session_recording":false,"api_host":"https://us.i.posthog.com"}' ],
    ]);

    expect(posthog.init).toHaveBeenCalledWith(API_KEY, expect.objectContaining({
      disable_session_recording: false,
      api_host: 'https://us.i.posthog.com',
      autocapture: false,
    }));
  });

  it('should reject when the API key is not configured', async() => {
    await expect(initProvider([])).rejects.toThrow();
    expect(posthog.init).not.toHaveBeenCalled();
  });

  it('should send a page view as the native $pageview event with its properties unchanged', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);
    const properties = { 'Page type': 'Homepage', Tab: 'Not applicable', 'Color mode': 'light', 'Color theme': 'light' };

    provider.track('Page view', properties, NO_TRACK_OPTIONS);

    expect(posthog.capture).toHaveBeenCalledWith('$pageview', properties, undefined);
  });

  it('should send any other event under its own name', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.track('Button click', { Content: 'burger menu' }, NO_TRACK_OPTIONS);

    expect(posthog.capture).toHaveBeenCalledWith('Button click', { Content: 'burger menu' }, undefined);
  });

  it('should backdate a replayed event with its original call time', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.track('Button click', { Content: 'burger menu' }, { timestamp: CALL_TIME_MS });

    expect(posthog.capture).toHaveBeenCalledWith('Button click', { Content: 'burger menu' }, { timestamp: new Date(CALL_TIME_MS) });
  });

  it('should send a live event immediately without backdating it', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.track('Account access', { Action: 'Logged out' }, { sendImmediately: true });

    expect(posthog.capture).toHaveBeenCalledWith('Account access', { Action: 'Logged out' }, { send_instantly: true });
  });

  it('should send a replayed event immediately with its original call time', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.track('Account access', { Action: 'Logged out' }, { sendImmediately: true, timestamp: CALL_TIME_MS });

    expect(posthog.capture).toHaveBeenCalledWith(
      'Account access',
      { Action: 'Logged out' },
      { send_instantly: true, timestamp: new Date(CALL_TIME_MS) },
    );
  });

  it('should write person properties through the set and set-once slots', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.peopleSet({ 'Device Type': 'Desktop' });
    provider.peopleSetOnce({ 'First Time Join': '2026-01-01T00:00:00.000Z' });

    expect(posthog.setPersonProperties).toHaveBeenNthCalledWith(1, { 'Device Type': 'Desktop' });
    expect(posthog.setPersonProperties).toHaveBeenNthCalledWith(2, undefined, { 'First Time Join': '2026-01-01T00:00:00.000Z' });
  });

  it('should identify the user only when the distinct id is known', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.identify(undefined);
    provider.identify('user-uuid');

    expect(posthog.identify).toHaveBeenCalledTimes(1);
    expect(posthog.identify).toHaveBeenCalledWith('user-uuid', undefined, undefined);
  });

  it('should pass profile props into the identify call instead of separate person-property writes', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.identify('user-uuid', { set: { 'Device Type': 'Desktop' }, setOnce: { 'First Time Join': '2026-01-01T00:00:00.000Z' } });

    expect(posthog.identify).toHaveBeenCalledWith('user-uuid', { 'Device Type': 'Desktop' }, { 'First Time Join': '2026-01-01T00:00:00.000Z' });
    expect(posthog.setPersonProperties).not.toHaveBeenCalled();
  });

  it('should fall back to a person-property write when there is no distinct id but there are profile props', async() => {
    const provider = await initProvider([ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', API_KEY ] ]);

    provider.identify(undefined, { set: { 'Device Type': 'Desktop' } });

    expect(posthog.identify).not.toHaveBeenCalled();
    expect(posthog.setPersonProperties).toHaveBeenCalledWith({ 'Device Type': 'Desktop' }, undefined);
  });
});
