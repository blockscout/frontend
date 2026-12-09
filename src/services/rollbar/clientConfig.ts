// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Configuration } from 'rollbar';

import config from 'src/config';

import { buildClientPayload, rewriteAppHostInFrames, SOURCE_MAPS_HOST } from './source-maps';

export function buildClientConfig(accessToken: string): Configuration {
  return {
    accessToken,
    environment: config.app.environment,
    payload: {
      code_version: config.app.codeVersion,
      app_instance: config.app.instance,
      client: buildClientPayload(config.app.codeVersion),
    },
    transform: (payload) => rewriteAppHostInFrames(payload, config.app.host),
    // Drops an uncaught error with no stack frame on the configured app host. The monitoring layer's
    // own-bundle gate lets such an error through when the page is served from another host.
    // The SDK runs the transform first, so by this check a frame on the app host names the placeholder host.
    hostSafeList: config.app.host ? [ SOURCE_MAPS_HOST ] : [],
    // uncaught / unhandledrejection coverage is owned by the monitoring layer's early window listener —
    // enabling Rollbar's built-in capture here would double-report
    captureUncaught: false,
    captureUnhandledRejections: false,
  };
}
