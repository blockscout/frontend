// SPDX-License-Identifier: LicenseRef-Blockscout

import type { PostHog, Properties, SeverityLevel } from 'posthog-js';

import config from 'src/config';
import type { MonitoringProvider } from 'src/shared/monitoring/provider';
import type { MonitoringLevel, MonitoringReport } from 'src/shared/monitoring/report';

import { SECOND } from 'src/toolkit/utils/consts';

import { initSdk } from './sdk';

// The SDK's level vocabulary - `severityLevels` in node_modules/posthog-js/lib/src/types.d.ts
const EXCEPTION_LEVELS: Record<MonitoringLevel, SeverityLevel> = {
  warn: 'warning',
  error: 'error',
  critical: 'fatal',
};

let sdk: PostHog | undefined;

// The SDK merges these over the properties it builds from the error, so `$exception_level` replaces its
// default of `error`. The custom data goes first: no key of a call site can replace an app fact.
function toExceptionProperties(report: MonitoringReport): Properties {
  return {
    ...report.data,
    ...(report.error && report.message !== undefined ? { title: report.message } : {}),
    // unix seconds, the scale of the same field on a replayed Rollbar report
    ...(report.isReplayed ? { client_timestamp: report.timestamp / SECOND } : {}),
    environment: config.app.environment,
    code_version: config.app.codeVersion,
    app_instance: config.app.instance,
    $exception_level: EXCEPTION_LEVELS[report.level],
  };
}

export const posthogMonitoringProvider: MonitoringProvider = {
  // Starts the SDK itself: the analytics init lives inside the page, and a page that crashes on mount
  // never reaches it.
  init: async() => {
    sdk = await initSdk();
  },
  report: (report) => {
    sdk?.captureException(report.error ?? report.message, toExceptionProperties(report));
  },
};
