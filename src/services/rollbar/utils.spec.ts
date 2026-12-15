import { describe, expect, it } from 'vitest';

import { isIgnoredExceptionClass } from './utils';

describe('isIgnoredExceptionClass', () => {
  it('matches an AbortError', () => {
    const item = {
      body: { trace: { exception: { 'class': 'AbortError', message: 'signal is aborted without reason' } } },
    };

    expect(isIgnoredExceptionClass(item)).toBe(true);
  });

  it('matches a NotFoundError provoked by a DOM-mutating extension', () => {
    const item = {
      body: { trace: { exception: { 'class': 'NotFoundError', message: 'Failed to execute \'removeChild\' on \'Node\'' } } },
    };

    expect(isIgnoredExceptionClass(item)).toBe(true);
  });

  it('does not match a genuine application error class', () => {
    const item = {
      body: { trace: { exception: { 'class': 'TypeError', message: 'Cannot read properties of undefined' } } },
    };

    expect(isIgnoredExceptionClass(item)).toBe(false);
  });

  it('does not match a message-only item with no exception class', () => {
    const item = { body: { message: { body: 'Something went wrong' } } };

    expect(isIgnoredExceptionClass(item)).toBe(false);
  });
});
