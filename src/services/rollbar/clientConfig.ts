// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Configuration } from 'rollbar';

import config from 'src/config';

export function buildClientConfig(accessToken: string): Configuration {
  return {
    accessToken,
    environment: config.services.rollbar.environment,
    payload: {
      code_version: config.services.rollbar.codeVersion,
      app_instance: config.services.rollbar.instance,
    },
    // Drops an uncaught error with no stack frame on the configured app host. The monitoring layer's
    // own-bundle gate lets such an error through when the page is served from another host.
    hostSafeList: [ config.app.host ].filter(Boolean),
    // uncaught / unhandledrejection coverage is owned by the monitoring layer's early window listener —
    // enabling Rollbar's built-in capture here would double-report
    captureUncaught: false,
    captureUnhandledRejections: false,
  };
}
