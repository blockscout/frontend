// SPDX-License-Identifier: LicenseRef-Blockscout

import { get } from 'es-toolkit/compat';
import type { Dictionary } from 'rollbar';

import { IGNORED_ERROR_CLASSES } from 'src/shared/monitoring/filters';

import { castToString } from 'src/toolkit/utils/guards';

// Keep it free of `window`: the server-side error-page instance runs it.
export function isIgnoredExceptionClass(item: Dictionary): boolean {
  const exceptionClass = castToString(get(item, 'body.trace.exception.class'));
  // Stryker disable next-line ConditionalExpression: narrows the class to a string for `includes`, which is false for `undefined` anyway
  return exceptionClass !== undefined && IGNORED_ERROR_CLASSES.includes(exceptionClass);
}
