// SPDX-License-Identifier: LicenseRef-Blockscout

import type Rollbar from 'rollbar';

import config from 'src/config';
import getErrorCause from 'src/shared/errors/get-error-cause';
import getErrorMessage from 'src/shared/errors/get-error-message';
import getErrorStack from 'src/shared/errors/get-error-stack';
import type { MonitoringProvider } from 'src/shared/monitoring/provider';
import type { MonitoringData, MonitoringReport } from 'src/shared/monitoring/report';

import { SECOND } from 'src/toolkit/utils/consts';

interface LogCall {
  readonly subject: string | Error;
  readonly custom: MonitoringData | undefined;
}

const UNTITLED_ERROR_MESSAGE = 'Application error';

let sdk: Rollbar | undefined;

// Only an uncaught error goes in as the Error instance. Passing the instance makes Rollbar build a stack
// trace, and its ignore rules read that trace: `isMonacoCdnError` would drop a code editor render crash,
// whose frames run through the Monaco CDN bundle. An error reported by app code goes in as plain data.
function toLogCall(report: MonitoringReport): LogCall {
  if (!report.error) {
    return { subject: report.message, custom: report.data };
  }
  if (report.isUncaught) {
    return { subject: report.error, custom: report.data };
  }
  if (report.message !== undefined) {
    return { subject: report.message, custom: { cause: report.error.cause, stack: report.error.stack, ...report.data } };
  }
  return {
    subject: getErrorMessage(report.error) ?? UNTITLED_ERROR_MESSAGE,
    custom: { cause: getErrorCause(report.error), stack: getErrorStack(report.error), ...report.data },
  };
}

function toLogArguments(report: MonitoringReport): Array<Rollbar.LogArgument> {
  const { subject, custom } = toLogCall(report);
  if (report.isReplayed) {
    // Rollbar's occurrence timestamp is server receipt time; attach the original call time so
    // buffered reports stay attributable in the custom payload.
    // Unix seconds (not ms) — Rollbar's own timestamps are second-granularity; keep the custom
    // field on the same scale so queries don't mix units with Mixpanel's ms `time` property
    return [ subject, { client_timestamp: report.timestamp / SECOND, ...custom } ];
  }
  return custom ? [ subject, custom ] : [ subject ];
}

export const rollbarProvider: MonitoringProvider = {
  init: async() => {
    const accessToken = config.services.rollbar.clientToken;
    if (!accessToken) {
      throw new Error('Rollbar client token is not configured');
    }

    const [ { 'default': Rollbar }, { buildClientConfig } ] = await Promise.all([
      import('rollbar'),
      import('./clientConfig'),
    ]);
    sdk = new Rollbar(buildClientConfig(accessToken));
  },
  report: (report) => {
    sdk?.[report.level](...toLogArguments(report));
  },
};
