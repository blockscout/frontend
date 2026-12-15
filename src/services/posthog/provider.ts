// SPDX-License-Identifier: LicenseRef-Blockscout

import type { CaptureOptions, PostHog } from 'posthog-js';

import { EventTypes } from 'src/shared/analytics/events';
import type { AnalyticsProvider, TrackOptions } from 'src/shared/analytics/provider';

import { initSdk } from './sdk';

let sdk: PostHog | undefined;

function getCaptureOptions({ timestamp, sendImmediately }: TrackOptions): CaptureOptions | undefined {
  if (timestamp === undefined && !sendImmediately) {
    return;
  }

  return {
    ...(timestamp === undefined ? {} : { timestamp: new Date(timestamp) }),
    ...(sendImmediately ? { send_instantly: true } : {}),
  };
}

export const posthogProvider: AnalyticsProvider = {
  init: async({ debug }) => {
    sdk = await initSdk();
    if (debug) {
      sdk.set_config({ debug: true });
    }
  },
  track: (event, properties, options) => {
    const eventName = event === EventTypes.PAGE_VIEW ? '$pageview' : event;
    sdk?.capture(eventName, properties, getCaptureOptions(options));
  },
  register: (superProps) => {
    sdk?.register(superProps);
  },
  // every `setPersonProperties` call is its own `$set` event, so profile props travel inside `identify`
  identify: (distinctId, profile) => {
    if (distinctId) {
      sdk?.identify(distinctId, profile?.set, profile?.setOnce);
      return;
    }
    if (profile?.set || profile?.setOnce) {
      sdk?.setPersonProperties(profile.set, profile.setOnce);
    }
  },
  peopleSet: (props) => {
    sdk?.setPersonProperties(props);
  },
  peopleSetOnce: (props) => {
    sdk?.setPersonProperties(undefined, props);
  },
  reset: () => {
    sdk?.reset();
  },
};
