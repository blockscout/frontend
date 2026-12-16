import { describe, expect, it } from 'vitest';

import type { FilterableReport, ReportEnvironment } from './filters';
import { isIgnoredReport } from './filters';

const BROWSER: ReportEnvironment = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
  pageUrl: 'https://host.blockscout.com/address/0xabc',
};

const APP_STACK = 'TypeError: boom\n    at render (https://host.blockscout.com/_next/static/chunks/12345.js:1:1)';
const MONACO_STACK = [
  'Error: Can only have one anonymous define call per script file',
  '    at define (https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/editor/editor.main.js:1:1)',
  '    at getProvider (https://host.blockscout.com/_next/static/chunks/64926.js:1:1)',
].join('\n');
const MONACO_WORKER_MESSAGE = 'Uncaught NetworkError: Failed to execute \'importScripts\' on \'WorkerGlobalScope\': ' +
  'The script at \'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/base/worker/workerMain.js\' failed to load.';
const REMOVE_CHILD_MESSAGE = 'Failed to execute \'removeChild\' on \'Node\': The node to be removed is not a child of this node.';

function messageReport(message: string): FilterableReport {
  return { message, error: undefined, isUncaught: false };
}

function reportedError(error: Error, title?: string): FilterableReport {
  return { message: title, error, isUncaught: false };
}

function uncaughtError(error: Error): FilterableReport {
  return { message: undefined, error, isUncaught: true };
}

function errorWithStack(message: string, stack: string): Error {
  const error = new Error(message);
  error.stack = stack;
  return error;
}

describe('isIgnoredReport', () => {
  it('keeps a genuine application error from a regular browser', () => {
    const error = errorWithStack('Cannot read properties of undefined', APP_STACK);

    expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(false);
    expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(false);
    expect(isIgnoredReport(messageReport('Something went wrong'), BROWSER)).toBe(false);
  });

  it('keeps a report when the user agent and the page URL are unknown', () => {
    expect(isIgnoredReport(messageReport('Something went wrong'), { userAgent: undefined, pageUrl: undefined })).toBe(false);
  });

  describe('by user agent', () => {
    it.each([
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'mozilla/5.0 (compatible; googlebot/2.1)',
      'Some-Crawler/1.0',
    ])('drops every report of the bot %s', (userAgent) => {
      expect(isIgnoredReport(messageReport('Something went wrong'), { ...BROWSER, userAgent })).toBe(true);
    });

    it.each([
      'Mozilla/5.0 (X11; Linux x86_64) headless Chrome/126.0.0.0',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/159.0.0.0 Safari/537.36',
      'Mozilla/5.0 PhantomJS/2.1.1',
      'Mozilla/5.0 phantomjs/2.1.1',
      'selenium/4.0',
      'puppeteer/22.0',
    ])('drops every report of the automated browser %s', (userAgent) => {
      expect(isIgnoredReport(messageReport('Something went wrong'), { ...BROWSER, userAgent })).toBe(true);
    });
  });

  describe('by page URL', () => {
    it('drops a report made on a URL inside the app bundle path', () => {
      const environment = { ...BROWSER, pageUrl: 'https://host.blockscout.com/_next/static/chunks/main.js' };

      expect(isIgnoredReport(messageReport('Something went wrong'), environment)).toBe(true);
    });
  });

  describe('by error class', () => {
    it('drops an uncaught AbortError', () => {
      const error = new DOMException('signal is aborted without reason', 'AbortError');

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(true);
    });

    it('drops an uncaught NotFoundError provoked by a DOM-mutating extension', () => {
      const error = new DOMException('Failed to execute \'removeChild\' on \'Node\'', 'NotFoundError');

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(true);
    });

    it('keeps an uncaught error of a genuine application error class', () => {
      expect(isIgnoredReport(uncaughtError(new TypeError('Cannot read properties of undefined')), BROWSER)).toBe(false);
    });

    it('keeps a message-only report, which has no error class', () => {
      expect(isIgnoredReport(messageReport('AbortError happened somewhere'), BROWSER)).toBe(false);
    });

    it('keeps an error of an ignored class that app code reported on purpose', () => {
      const error = new DOMException('signal is aborted without reason', 'AbortError');

      expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(false);
    });
  });

  describe('by the Monaco CDN', () => {
    it('drops a worker importScripts failure that has no stack, as a message and as an error', () => {
      const error = errorWithStack(MONACO_WORKER_MESSAGE, '');

      expect(isIgnoredReport(messageReport(MONACO_WORKER_MESSAGE), BROWSER)).toBe(true);
      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(true);
      expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(true);
    });

    it('drops an uncaught error whose trace enters through app code but reaches the Monaco CDN bundle deeper in the stack', () => {
      const error = errorWithStack('Can only have one anonymous define call per script file', MONACO_STACK);

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(true);
    });

    it('keeps a code editor crash that app code reported, whose frames run through the Monaco CDN bundle', () => {
      const error = errorWithStack('monaco exploded', MONACO_STACK);

      expect(isIgnoredReport(reportedError(error, 'Code editor failed to render'), BROWSER)).toBe(false);
      expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(false);
    });

    it('keeps an unrelated app error', () => {
      const error = errorWithStack('Cannot read properties of undefined', APP_STACK);

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(false);
    });

    it('keeps an uncaught error that has no stack at all', () => {
      const error = new Error('Cannot read properties of undefined');
      error.stack = undefined;

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(false);
    });
  });

  describe('by message', () => {
    it.each([
      'Resource load error',
      'Required param not provided',
      'Network Error',
      'TypeError: Failed to fetch',
      'Blocked a frame with origin "https://host.blockscout.com" from accessing a cross-origin frame.',
      'Route change to "/tx/0x1" was cancelled navigation',
      REMOVE_CHILD_MESSAGE,
      'Proposal expired',
      'Pairing expired',
      'Session request expired',
      'JWT validation error: JWT Token is not yet valid: 2026-01-01T00:00:00Z',
      'Cannot add property revert, object is not extensible',
    ])('drops "%s" as a message, as a reported error and as an uncaught error', (message) => {
      expect(isIgnoredReport(messageReport(message), BROWSER)).toBe(true);
      expect(isIgnoredReport(reportedError(new Error(message)), BROWSER)).toBe(true);
      expect(isIgnoredReport(uncaughtError(new Error(message)), BROWSER)).toBe(true);
    });

    it('matches regardless of letter case', () => {
      expect(isIgnoredReport(messageReport('network error'), BROWSER)).toBe(true);
      expect(isIgnoredReport(messageReport('Cross-Origin request blocked'), BROWSER)).toBe(true);
    });

    it('drops a NotFoundError that the error boundary reports', () => {
      const error = new DOMException(REMOVE_CHILD_MESSAGE, 'NotFoundError');

      expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(true);
    });

    it('matches a reported error by the title of the call site, not by the message of the error', () => {
      const report = reportedError(new Error('Failed to fetch'), 'Code editor failed to render');

      expect(isIgnoredReport(report, BROWSER)).toBe(false);
    });

    it('drops an uncaught error that wraps an ignored one as its cause', () => {
      const fetchError = new TypeError('Failed to fetch');
      const error = new Error('Unable to load the widget', { cause: new Error('Request failed', { cause: fetchError }) });

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(true);
    });

    it('keeps a reported error that wraps an ignored one as its cause', () => {
      const error = new Error('Unable to load the widget', { cause: new TypeError('Failed to fetch') });

      expect(isIgnoredReport(reportedError(error), BROWSER)).toBe(false);
    });

    it('stops at a cause that points back to the error', () => {
      const error = new Error('Unable to load the widget');
      error.cause = error;

      expect(isIgnoredReport(uncaughtError(error), BROWSER)).toBe(false);
    });
  });
});
