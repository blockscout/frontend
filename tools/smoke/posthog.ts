import type { Request } from '@playwright/test';
import { gunzipSync } from 'zlib';

import { parseEnvJson, replaceQuotes } from 'src/config/utils/envs';
import { POSTHOG_DEFAULT_API_HOST } from 'src/services/posthog/consts';

import type { AppEnvs } from './instance';

export interface PostHogEvent {
  readonly event: string;
  readonly properties: Readonly<Record<string, unknown>>;
}

// The capture endpoint source - node_modules/posthog-js/lib/src/posthog-core.js
const POSTHOG_CAPTURE_PATH = '/e/';

const getPostHogApiHost = (envs: AppEnvs): string => {
  const overrides = parseEnvJson<Record<string, unknown>>(replaceQuotes(envs.NEXT_PUBLIC_POSTHOG_CONFIG_OVERRIDES));
  const apiHost = overrides?.api_host;

  if (apiHost === undefined) {
    return POSTHOG_DEFAULT_API_HOST;
  }

  // posthog-js sends to a relative api_host as well, on the page origin; the smoke set does not follow it there
  if (typeof apiHost !== 'string' || !URL.canParse(apiHost)) {
    throw new Error(
      `The smoke set supports only an absolute URL as the PostHog api_host, the instance config sets ${ JSON.stringify(apiHost) }`,
    );
  }

  return apiHost;
};

export const getPostHogCaptureUrl = (envs: AppEnvs): string => {
  const { origin, pathname } = new URL(getPostHogApiHost(envs));

  return `${ origin }${ pathname.replace(/\/$/, '') }${ POSTHOG_CAPTURE_PATH }`;
};

export const isPostHogCaptureUrl = (captureUrl: string): (url: URL) => boolean =>
  (url) => `${ url.origin }${ url.pathname }` === captureUrl;

// The capture body format source - node_modules/posthog-js/lib/src/request.js
// always gzip, and always to the path above: the app turns off PostHog's remote config (`advanced_disable_flags`),
// the one thing that could switch either
export const readPostHogEvents = (request: Request): Array<PostHogEvent> => {
  const body = request.postDataBuffer();
  if (!body) {
    return [];
  }

  const { batch } = JSON.parse(gunzipSync(body).toString()) as { batch: Array<PostHogEvent> };
  return batch;
};
