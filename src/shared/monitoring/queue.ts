// SPDX-License-Identifier: LicenseRef-Blockscout

import type { DistributedOmit, DistributedPick } from 'type-fest';

import { SECOND } from 'src/toolkit/utils/consts';

import { isIgnoredErrorEvent, isIgnoredReport } from './filters';
import type { ReportEnvironment } from './filters';
import type { MonitoringProvider } from './provider';
import { getEnabledProviders } from './providers';
import type { MonitoringData, MonitoringLevel, MonitoringReport, ReportSubject } from './report';

// Reports made before a provider's SDK has loaded are queued and sent once it does, so nothing is returned.
export interface MonitoringClient {
  readonly warn: (subject: ReportSubject, data?: MonitoringData) => void;
  readonly error: (subject: ReportSubject, data?: MonitoringData) => void;
  readonly critical: (subject: ReportSubject, data?: MonitoringData) => void;
}

interface Channel {
  readonly provider: MonitoringProvider;
  status: 'pending' | 'live' | 'failed';
  readonly buffer: Array<MonitoringReport>;
}

type UndeliveredReport = DistributedOmit<MonitoringReport, 'isReplayed'>;

interface UncaughtReport {
  readonly subject: ReportSubject;
  readonly data: MonitoringData | undefined;
}

// Counted once for all providers, after the filters. It also bounds a provider's buffer when its SDK
// chunk hangs forever.
const MAX_REPORTS_PER_PAGE_LOAD = 10;

// upper bound for the idle-callback deferral, so init is not postponed indefinitely on busy pages
const IDLE_INIT_TIMEOUT = 2 * SECOND;

const UNCAUGHT_ERROR_FALLBACK_MESSAGE = 'Uncaught error';

let channels: Array<Channel> | undefined;
let acceptedReportsCount = 0;
let initPromise: Promise<boolean> | undefined;
let uninstallEarlyListener: (() => void) | undefined;

const client: MonitoringClient = {
  warn: (subject, data) => report('warn', subject, data, false),
  error: (subject, data) => report('error', subject, data, false),
  critical: (subject, data) => report('critical', subject, data, false),
};

function getChannels(): Array<Channel> {
  channels = channels ?? getEnabledProviders().map((provider) => ({ provider, status: 'pending', buffer: [] }));
  return channels;
}

function isEnabled(): boolean {
  return getChannels().some((channel) => channel.status !== 'failed');
}

export function getClient(): MonitoringClient | undefined {
  return isEnabled() ? client : undefined;
}

function toSubjectFields(subject: ReportSubject): DistributedPick<MonitoringReport, 'message' | 'error'> {
  if (typeof subject === 'string') {
    return { message: subject, error: undefined };
  }
  if (subject instanceof Error) {
    return { message: undefined, error: subject };
  }
  return { message: subject.message, error: subject.error };
}

function getReportEnvironment(): ReportEnvironment {
  if (typeof window === 'undefined') {
    return { userAgent: undefined, pageUrl: undefined };
  }
  return { userAgent: window.navigator.userAgent, pageUrl: window.location.href };
}

function report(level: MonitoringLevel, subject: ReportSubject, data: MonitoringData | undefined, isUncaught: boolean): void {
  const undeliveredReport: UndeliveredReport = { level, ...toSubjectFields(subject), data, timestamp: Date.now(), isUncaught };
  if (isIgnoredReport(undeliveredReport, getReportEnvironment()) || acceptedReportsCount >= MAX_REPORTS_PER_PAGE_LOAD) {
    return;
  }
  acceptedReportsCount++;
  getChannels().forEach((channel) => deliver(channel, undeliveredReport));
}

function deliver(channel: Channel, undeliveredReport: UndeliveredReport): void {
  switch (channel.status) {
    case 'live':
      channel.provider.report({ ...undeliveredReport, isReplayed: false });
      break;
    case 'pending':
      channel.buffer.push({ ...undeliveredReport, isReplayed: true });
      break;
    // Stryker disable next-line ConditionalExpression: the empty last case of an exhaustive switch; dropping its `break` changes nothing
    case 'failed':
      break;
  }
}

export function init(): Promise<boolean> {
  initPromise = initPromise ?? initOnce();
  return initPromise;
}

async function initOnce(): Promise<boolean> {
  const results = await Promise.all(getChannels().map(initChannel));
  return results.some(Boolean);
}

async function initChannel(channel: Channel): Promise<boolean> {
  try {
    await channel.provider.init();
  } catch {
    channel.status = 'failed';
    channel.buffer.splice(0);
    if (!isEnabled()) {
      uninstallEarlyListener?.();
    }
    return false;
  }

  channel.status = 'live';
  for (const bufferedReport of channel.buffer.splice(0)) {
    channel.provider.report(bufferedReport);
  }
  return true;
}

// A thrown value that is neither an `Error` nor a string has no title of its own, and a provider handed
// the bare value files an empty report (Rollbar: "Item sent with null or missing arguments."), so it goes
// in as custom data under the event's message.
function toUncaughtReport(value: unknown, message: string): UncaughtReport {
  if (value instanceof Error || typeof value === 'string') {
    return { subject: value, data: undefined };
  }
  if (value === null || value === undefined) {
    return { subject: message || UNCAUGHT_ERROR_FALLBACK_MESSAGE, data: undefined };
  }
  return { subject: message || UNCAUGHT_ERROR_FALLBACK_MESSAGE, data: { error: value } };
}

function handleWindowError(event: ErrorEvent): void {
  if (isIgnoredErrorEvent(event)) {
    return;
  }
  const { subject, data } = toUncaughtReport(event.error, event.message);
  report('error', subject, data, true);
}

// Returns the function that removes the listener. Installs nothing when no provider is enabled.
export function installEarlyListener(): () => void {
  if (!isEnabled() || uninstallEarlyListener || typeof window === 'undefined') {
    return () => {};
  }

  // No `unhandledrejection` listener: on public instances those are wallet-extension and third-party noise
  // with no usable payload, and real page crashes are reported through the React error boundary.
  window.addEventListener('error', handleWindowError, true);

  const uninstall = () => {
    // Every install shares one listener, so an uninstall left over from an earlier install would remove the
    // current one's.
    if (uninstallEarlyListener !== uninstall) {
      return;
    }
    window.removeEventListener('error', handleWindowError, true);
    uninstallEarlyListener = undefined;
  };

  uninstallEarlyListener = uninstall;
  return uninstall;
}

// Returns the function that cancels an init that has not started yet.
export function scheduleInit(): () => void {
  if (!isEnabled()) {
    return () => {};
  }

  const startInit = () => {
    void init();
  };

  if (typeof window.requestIdleCallback === 'function') {
    const idleCallbackId = window.requestIdleCallback(startInit, { timeout: IDLE_INIT_TIMEOUT });
    return () => window.cancelIdleCallback(idleCallbackId);
  }

  const timeoutId = window.setTimeout(startInit, 0);
  return () => window.clearTimeout(timeoutId);
}
