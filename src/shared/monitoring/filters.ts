// SPDX-License-Identifier: LicenseRef-Blockscout

import type { DistributedPick } from 'type-fest';

import { ABSENT_PARAM_ERROR_MESSAGE } from 'src/shared/errors/throw-on-absent-param-error';
import { RESOURCE_LOAD_ERROR_MESSAGE } from 'src/shared/errors/throw-on-resource-load-error';

import type { MonitoringReport } from './report';

export type FilterableReport = DistributedPick<MonitoringReport, 'message' | 'error' | 'isUncaught'>;

export interface ReportEnvironment {
  readonly userAgent: string | undefined;
  readonly pageUrl: string | undefined;
}

const APP_BUNDLE_PATH = '/_next/';

const BOT_PATTERNS = [
  'Googlebot', // Google
  'Baiduspider', // Baidu
  'bingbot', // Bing
  'YandexBot', // Yandex
  'DuckDuckBot', // DuckDuckGo
  'Slurp', // Yahoo
  'Applebot', // Apple
  'facebookexternalhit', // Facebook
  'Twitterbot', // Twitter
  'rogerbot', // Moz
  'Alexa', // Alexa
  'AhrefsBot', // Ahrefs
  'SemrushBot', // Semrush
  'spider', // Generic spiders
  'crawler', // Generic crawlers
];

const HEADLESS_BROWSER_PATTERNS = [ 'headless', 'phantomjs', 'selenium', 'puppeteer' ];

// The server-side error page matches the same classes on its own provider's payload.
export const IGNORED_ERROR_CLASSES: ReadonlyArray<string> = [
  // React errors — "NotFoundError: Failed to execute 'removeChild' on 'Node': The node to be removed
  // is not a child of this node." — provoked by browser extensions mutating the DOM React owns.
  // See https://github.com/facebook/react/issues/11538
  'NotFoundError',

  'AbortError',
];

// Versionless, so it keeps matching across Monaco version bumps.
const MONACO_CDN_PATH = 'cdn.jsdelivr.net/npm/monaco-editor';

const IGNORED_MESSAGES = [
  // these are errors that we throw on when make a call to the API
  RESOURCE_LOAD_ERROR_MESSAGE,
  ABSENT_PARAM_ERROR_MESSAGE,

  // Filter out network-related errors that are usually not actionable
  'Network Error',
  'Failed to fetch',

  // Filter out CORS errors from third-party extensions
  'cross-origin',

  // Filter out client-side navigation cancellations
  'cancelled navigation',

  // Browser auto-translate and DOM-mutating extensions move nodes React owns, so its removeChild /
  // insertBefore / replaceChild fails with a NotFoundError. The ignored classes drop it when it is uncaught,
  // but our error boundary reports it too, and a reported error is not matched by class, so match the tail
  // all three errors share.
  'is not a child of this node',

  // WalletConnect/AppKit rejects a pending pairing when its TTL elapses before the user
  // completes the connect flow (opened the modal, walked away). Expected user behaviour, not a
  // fault, surfaced from vendored SDK code. Covers the whole expiry family since the noun
  // varies (proposal / pairing / session request) but "expired" is the shared, WC-specific tail.
  'Proposal expired',
  'Pairing expired',
  'Session request expired',

  // The WalletConnect relay rejects the auth JWT its client SDK signs with the device clock when
  // that clock is skewed ("not yet valid" when ahead, "expired" when behind), closing the socket
  // with code 3000. A wrong system clock on the visitor's machine, not a fault we can fix; the
  // timestamps in the message make every burst a new title, so match the shared relay prefix.
  'JWT validation error',

  // React Query's CancelledError constructor sets `this.revert` after `super()`, which only throws when the
  // page's global `Error` was replaced by one returning a non-extensible object. Automation stacks patch it
  // this way (datacenter IPs, no plugins, rate-limited); a stock browser never does. Each release's chunk
  // names give the trace a new fingerprint, so a mute does not hold across releases.
  'Cannot add property revert, object is not extensible',
].map((message) => message.toLowerCase());

function isBot(userAgent: string | undefined): boolean {
  if (!userAgent) return false;

  const lowerCasedUserAgent = userAgent.toLowerCase();
  return BOT_PATTERNS.some((pattern) => lowerCasedUserAgent.includes(pattern.toLowerCase()));
}

function isHeadlessBrowser(userAgent: string | undefined): boolean {
  if (!userAgent) return false;

  return HEADLESS_BROWSER_PATTERNS.some((pattern) => userAgent.includes(pattern));
}

function isNextJsChunkError(pageUrl: string | undefined): boolean {
  return pageUrl !== undefined && pageUrl.includes(APP_BUNDLE_PATH);
}

// Only an uncaught error is matched by its class, its stack and its causes. An error that app code reports
// was reported on purpose and is matched by its title alone: the code editor reports a render crash whose
// frames run through the Monaco CDN bundle.
function getUncaughtError(report: FilterableReport): Error | undefined {
  return report.isUncaught ? report.error : undefined;
}

function getTitle(report: FilterableReport): string {
  return report.error ? report.message ?? report.error.message : report.message;
}

function getCauseMessages(error: Error): Array<string> {
  const messages: Array<string> = [];
  const seenErrors = new Set<unknown>([ error ]);
  let cause = error.cause;

  while (cause instanceof Error && !seenErrors.has(cause)) {
    messages.push(cause.message);
    seenErrors.add(cause);
    cause = cause.cause;
  }

  return messages;
}

function isIgnoredErrorClass(report: FilterableReport): boolean {
  const uncaughtError = getUncaughtError(report);
  return uncaughtError !== undefined && IGNORED_ERROR_CLASSES.includes(uncaughtError.name);
}

// Monaco loads from a CDN, and its failures there (worker `importScripts`, AMD `define` collisions with
// extension scripts, blocked loads) are environmental. Every frame is checked because a trace that starts in
// our bundle passes the own-bundle gate, and the message because worker failures have no stack.
function isMonacoCdnError(report: FilterableReport): boolean {
  if (getTitle(report).includes(MONACO_CDN_PATH)) {
    return true;
  }

  return Boolean(getUncaughtError(report)?.stack?.includes(MONACO_CDN_PATH));
}

function hasIgnoredMessage(report: FilterableReport): boolean {
  const uncaughtError = getUncaughtError(report);
  const messages = [ getTitle(report), ...(uncaughtError ? getCauseMessages(uncaughtError) : []) ];

  return messages.some((message) => {
    const lowerCasedMessage = message.toLowerCase();
    return IGNORED_MESSAGES.some((ignoredMessage) => lowerCasedMessage.includes(ignoredMessage));
  });
}

// Every noise filter of a report. The same verdict holds for all providers.
export function isIgnoredReport(report: FilterableReport, environment: ReportEnvironment): boolean {
  return isBot(environment.userAgent) ||
    isHeadlessBrowser(environment.userAgent) ||
    isNextJsChunkError(environment.pageUrl) ||
    isIgnoredErrorClass(report) ||
    isMonacoCdnError(report) ||
    hasIgnoredMessage(report);
}

function isOwnBundleError(event: ErrorEvent): boolean {
  return typeof event.filename === 'string' && event.filename.includes(APP_BUNDLE_PATH);
}

// The filters of a window `error` event, applied before a report is made from it.
export function isIgnoredErrorEvent(event: ErrorEvent): boolean {
  // Resource load failures (img/script/link) target the element, not window, and are invisible
  // to an SDK's `window.onerror` capture — skip them so we don't burn the per-page report cap on noise.
  // The listener is capture-phase so those events are observable at all (they do not bubble).
  if (event.target instanceof Element) {
    return true;
  }
  // Only report uncaught errors from our own bundle. Everything else on a public page is
  // unactionable third-party noise, and the providers offer no positive allowlist to express this.
  return !isOwnBundleError(event);
}
