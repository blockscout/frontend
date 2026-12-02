// SPDX-License-Identifier: LicenseRef-Blockscout

import type { PostHog, PostHogConfig } from 'posthog-js';

import config from 'src/config';

import { POSTHOG_DEFAULT_API_HOST } from './consts';

let initPromise: Promise<PostHog> | undefined;

async function loadAndInit(): Promise<PostHog> {
  const { apiKey, configOverrides } = config.services.posthog;
  if (!apiKey) {
    throw new Error('PostHog API key is not configured');
  }

  const posthog = (await import('posthog-js')).default;
  const posthogConfig: Partial<PostHogConfig> = {
    api_host: POSTHOG_DEFAULT_API_HOST,
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    // uncaught-error coverage is owned by the monitoring layer's early window listener
    capture_exceptions: false,
    disable_session_recording: true,
    // also skips the remote config fetch, so remotely enabled surveys, heatmaps, etc. stay off
    advanced_disable_flags: true,
    persistence: 'localStorage',
    ...configOverrides,
  };
  posthog.init(apiKey, posthogConfig);
  return posthog;
}

// The one SDK init of the page load: the first caller starts it and every later caller joins it. It takes
// no options for that reason; a caller applies its own with `set_config` on the returned instance.
export function initSdk(): Promise<PostHog> {
  initPromise = initPromise ?? loadAndInit();
  return initPromise;
}
