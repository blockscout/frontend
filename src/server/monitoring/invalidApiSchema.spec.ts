// SPDX-License-Identifier: LicenseRef-Blockscout

import { REPORTABLE_RESOURCES } from 'src/shared/monitoring/report-invalid-api-schema';

import { describe, expect, it } from 'vitest';

import { parseReport } from './invalidApiSchema';

describe('parseReport', () => {
  it.each(REPORTABLE_RESOURCES)('accepts a report of %s sent as a JSON string', (resource) => {
    expect(parseReport(JSON.stringify({ resource }))).toBe(resource);
  });

  it('accepts a report already parsed into an object', () => {
    expect(parseReport({ resource: 'core:address_xstar_score' })).toBe('core:address_xstar_score');
  });

  it('ignores any extra field, so a caller cannot smuggle in a label value', () => {
    expect(parseReport({ resource: 'core:address_xstar_score', url: 'https://attacker.example/1' })).toBe('core:address_xstar_score');
  });

  it.each([
    [ 'a resource that does not report', { resource: 'core:block' } ],
    [ 'an arbitrary string', { resource: 'x'.repeat(10_000) } ],
    [ 'a non-string resource', { resource: [ 'core:address_xstar_score' ] } ],
    [ 'a body without a resource', { url: 'https://example.com' } ],
    [ 'malformed JSON', '{"resource":' ],
    [ 'a JSON scalar', '"core:address_xstar_score"' ],
    [ 'null', null ],
    [ 'an empty body', undefined ],
  ])('rejects %s', (_, body) => {
    expect(parseReport(body)).toBeUndefined();
  });
});
