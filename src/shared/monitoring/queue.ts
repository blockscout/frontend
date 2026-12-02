// SPDX-License-Identifier: LicenseRef-Blockscout

import type { DistributedOmit, DistributedPick } from 'type-fest';

import { SECOND } from 'src/toolkit/utils/consts';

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

// reports are rare and init takes a few seconds at most; the cap only guards against unbounded
// growth when an SDK chunk hangs forever
const MAX_QUEUE_LENGTH = 100;

// upper bound for the idle-callback deferral, so init is not postponed indefinitely on busy pages
const IDLE_INIT_TIMEOUT = 2 * SECOND;

const UNCAUGHT_ERROR_FALLBACK_MESSAGE = 'Uncaught error';

const APP_BUNDLE_PATH = '/_next/';

let channels: Array<Channel> | undefined;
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

function report(level: MonitoringLevel, subject: ReportSubject, data: MonitoringData | undefined, isUncaught: boolean): void {
  const undeliveredReport: UndeliveredReport = { level, ...toSubjectFields(subject), data, timestamp: Date.now(), isUncaught };
  getChannels().forEach((channel) => deliver(channel, undeliveredReport));
}

function deliver(channel: Channel, undeliveredReport: UndeliveredReport): void {
  switch (channel.status) {
    case 'live':
      channel.provider.report({ ...undeliveredReport, isReplayed: false });
      break;
    case 'pending':
      if (channel.buffer.length < MAX_QUEUE_LENGTH) {
        channel.buffer.push({ ...undeliveredReport, isReplayed: true });
      }
      break;
    case 'failed':
      break;
  }
}

// Each provider is initialized on its own: one that is slow or fails holds back no other. Concurrent and
// repeated calls share one init. Never rejects: with no provider initialized it resolves to `false`.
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

function isOwnBundleError(event: ErrorEvent): boolean {
  return typeof event.filename === 'string' && event.filename.includes(APP_BUNDLE_PATH);
}

function handleWindowError(event: ErrorEvent): void {
  // Resource load failures (img/script/link) target the element, not window, and are invisible
  // to an SDK's `window.onerror` capture — skip them so we don't burn the per-page report cap on noise.
  // Listener is capture-phase so those events are observable here at all (they do not bubble).
  if (event.target instanceof Element) {
    return;
  }
  // Only report uncaught errors from our own bundle. Everything else on a public page is
  // unactionable third-party noise, and the providers offer no positive allowlist to express this.
  if (!isOwnBundleError(event)) {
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
    window.removeEventListener('error', handleWindowError, true);
    if (uninstallEarlyListener === uninstall) {
      uninstallEarlyListener = undefined;
    }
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
