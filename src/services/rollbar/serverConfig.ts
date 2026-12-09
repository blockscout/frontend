// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Configuration } from 'rollbar';

import config from 'src/config';

import { buildClientPayload, rewriteAppHostInFrames } from './source-maps';
import { isIgnoredExceptionClass } from './utils';

export function buildServerConfig(accessToken: string): Configuration {
  const isServer = typeof window === 'undefined';

  return {
    accessToken,
    environment: config.app.environment,
    payload: {
      code_version: config.app.codeVersion,
      app_instance: config.app.instance,
      // This config also runs in the browser on a client-side error page, and only there the frames are
      // browser chunks that have source maps.
      ...(isServer ? {} : { client: buildClientPayload(config.app.codeVersion) }),
    },
    transform: (payload) => rewriteAppHostInFrames(payload, config.app.host),
    checkIgnore: (_isUncaught, _args, item) => isIgnoredExceptionClass(item),
    // On the server an uncaught page crash surfaces nowhere else. In the browser a global handler would
    // bypass the queue's own-bundle origin gate.
    captureUncaught: isServer,
    captureUnhandledRejections: false,
  };
}
