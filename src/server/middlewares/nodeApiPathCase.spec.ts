// SPDX-License-Identifier: LicenseRef-Blockscout

import { NextRequest } from 'next/server';

import { describe, expect, it } from 'vitest';

import nodeApiPathCase from './nodeApiPathCase';

const check = (path: string) => nodeApiPathCase(new NextRequest(`https://example.com${ path }`));

describe('nodeApiPathCase', () => {
  it.each([
    '/NODE-API/metrics',
    '/Node-Api/metrics',
    '/node-API/monitoring/invalid-api-schema',
    '/NODE-API',
    '/%4E%4F%44%45-api/metrics',
  ])('answers 404 to %s', (path) => {
    expect(check(path)?.status).toBe(404);
  });

  it.each([
    '/node-api/metrics',
    '/node-api/proxy/api/v2/stats',
    '/node-api',
    '/node-apis',
    '/NODE-APIS/metrics',
    '/tx/0xABC',
    '/',
  ])('lets %s through', (path) => {
    expect(check(path)).toBeUndefined();
  });
});
