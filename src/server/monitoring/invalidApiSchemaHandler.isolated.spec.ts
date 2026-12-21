// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextApiRequest, NextApiResponse } from 'next';

import { beforeEach, describe, expect, it, vi } from 'vitest';

// The handler records into the process-wide metrics store, which is built once per module instance
// from PROMETHEUS_METRICS_ENABLED; every test starts from a fresh store and a fresh handler.
async function loadHandler() {
  vi.resetModules();
  const [ { 'default': handler }, { registry } ] = await Promise.all([
    import('src/pages/api/monitoring/invalid-api-schema'),
    import('./metrics'),
  ]);
  return { handler, registry };
}

// Only the members the handler uses. NextApiResponse is assignable to this type, so a single cast
// turns the fake into the argument the handler takes.
type FakeResponse = Pick<NextApiResponse, 'statusCode' | 'setHeader' | 'status' | 'json'>;

function createResponse() {
  const sent = { headers: {} as Record<string, string> };

  const res: FakeResponse = {
    statusCode: 200,
    setHeader(name, value) {
      sent.headers[name] = String(value);
      return res as NextApiResponse;
    },
    status(code) {
      res.statusCode = code;
      return res as NextApiResponse;
    },
    json() {},
  };

  return { res, sent };
}

async function send(method: string, body: unknown) {
  const { handler, registry } = await loadHandler();
  const { res, sent } = createResponse();
  await handler({ method, body } as NextApiRequest, res as NextApiResponse);
  return { status: res.statusCode, headers: sent.headers, exposition: await registry?.metrics() };
}

describe('POST /node-api/monitoring/invalid-api-schema', () => {
  beforeEach(() => {
    vi.stubEnv('PROMETHEUS_METRICS_ENABLED', 'true');
    delete (globalThis as { __blockscoutMetricsStore?: unknown }).__blockscoutMetricsStore;
  });

  it('counts a report under its resource only, whatever URL the caller sends', async() => {
    const { status, exposition } = await send('POST', JSON.stringify({
      resource: 'core:contract_solidity_scan_report',
      url: 'https://attacker.example/unique-1',
    }));

    expect(status).toBe(200);
    expect(exposition).toContain('invalid_api_schema{resource="core:contract_solidity_scan_report"} 1');
    expect(exposition).not.toContain('attacker.example');
  });

  it('records nothing for a resource outside the reportable set', async() => {
    const { status, exposition } = await send('POST', JSON.stringify({ resource: 'core:block' }));

    expect(status).toBe(400);
    expect(exposition).not.toContain('invalid_api_schema{');
  });

  it('rejects methods other than POST', async() => {
    const { status, headers, exposition } = await send('GET', undefined);

    expect(status).toBe(405);
    expect(headers.Allow).toBe('POST');
    expect(exposition).not.toContain('invalid_api_schema{');
  });
});
