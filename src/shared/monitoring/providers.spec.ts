// @vitest-environment jsdom
import Cookies from 'js-cookie';

import { STORAGE_KEY as USERCENTRICS_STORAGE_KEY } from 'src/services/usercentrics/consts';
import { CONSENT_RESULT_ALL_ACCEPTED } from 'src/services/usercentrics/services';
import { NAMES as COOKIE_NAMES } from 'src/shared/storage/cookies/consts';

import { afterEach, describe, expect, it } from 'vitest';
import withEnvs from 'vitest/utils/mockEnvs';

type Envs = Array<[ string, string ]>;
type EnabledProvider = 'rollbar' | 'posthog';

const NO_ROLLBAR: Envs = [ [ 'NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN', '' ] ];
const ROLLBAR: Envs = [ [ 'NEXT_PUBLIC_ROLLBAR_CLIENT_TOKEN', 'rollbar-token' ] ];
const POSTHOG_KEY: Envs = [ [ 'NEXT_PUBLIC_POSTHOG_API_KEY', 'phc_test' ] ];
const POSTHOG_FLAG: Envs = [ [ 'NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED', 'true' ] ];
const USERCENTRICS: Envs = [ [ 'NEXT_PUBLIC_USERCENTRICS_CONFIG', JSON.stringify({ rulesetId: 'test-ruleset' }) ] ];

async function getEnabledProviderNames(envs: Envs): Promise<Array<EnabledProvider>> {
  return withEnvs(envs, async() => {
    const { getEnabledProviders } = await import('./providers');
    const { rollbarProvider } = await import('src/services/rollbar/provider');
    const { posthogMonitoringProvider } = await import('src/services/posthog/monitoring-provider');

    return getEnabledProviders().map((provider) => {
      if (provider === rollbarProvider) {
        return 'rollbar';
      }
      if (provider === posthogMonitoringProvider) {
        return 'posthog';
      }
      throw new Error('Unknown monitoring provider');
    });
  });
}

describe('enabled monitoring providers', () => {
  afterEach(() => {
    Cookies.remove(COOKIE_NAMES.APP_PROFILE);
    window.localStorage.removeItem(USERCENTRICS_STORAGE_KEY);
  });

  it('should enable none when nothing is configured', async() => {
    expect(await getEnabledProviderNames(NO_ROLLBAR)).toEqual([]);
  });

  it('should enable Rollbar alone with its client token', async() => {
    expect(await getEnabledProviderNames(ROLLBAR)).toEqual([ 'rollbar' ]);
  });

  it('should leave PostHog off when its API key is set without the error tracking flag', async() => {
    expect(await getEnabledProviderNames([ ...NO_ROLLBAR, ...POSTHOG_KEY ])).toEqual([]);
  });

  it('should leave PostHog off when the flag is set to false', async() => {
    expect(await getEnabledProviderNames([
      ...NO_ROLLBAR,
      ...POSTHOG_KEY,
      [ 'NEXT_PUBLIC_POSTHOG_ERROR_TRACKING_ENABLED', 'false' ],
    ])).toEqual([]);
  });

  it('should leave PostHog off when the flag is set without the API key', async() => {
    expect(await getEnabledProviderNames([ ...NO_ROLLBAR, ...POSTHOG_FLAG ])).toEqual([]);
  });

  it('should enable PostHog alone with its API key and the flag', async() => {
    expect(await getEnabledProviderNames([ ...NO_ROLLBAR, ...POSTHOG_KEY, ...POSTHOG_FLAG ])).toEqual([ 'posthog' ]);
  });

  it('should enable both providers when both are configured', async() => {
    expect(await getEnabledProviderNames([ ...ROLLBAR, ...POSTHOG_KEY, ...POSTHOG_FLAG ])).toEqual([ 'rollbar', 'posthog' ]);
  });

  it('should enable none in private mode', async() => {
    Cookies.set(COOKIE_NAMES.APP_PROFILE, 'private');

    expect(await getEnabledProviderNames([ ...ROLLBAR, ...POSTHOG_KEY, ...POSTHOG_FLAG ])).toEqual([]);
  });

  it('should enable none while the user has not answered the consent banner', async() => {
    expect(await getEnabledProviderNames([ ...ROLLBAR, ...POSTHOG_KEY, ...POSTHOG_FLAG, ...USERCENTRICS ])).toEqual([]);
  });

  it('should enable both providers once the user has accepted them', async() => {
    window.localStorage.setItem(USERCENTRICS_STORAGE_KEY, JSON.stringify(CONSENT_RESULT_ALL_ACCEPTED));

    expect(await getEnabledProviderNames([ ...ROLLBAR, ...POSTHOG_KEY, ...POSTHOG_FLAG, ...USERCENTRICS ])).toEqual([ 'rollbar', 'posthog' ]);
  });
});
