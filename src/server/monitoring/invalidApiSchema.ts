// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ReportableResource } from 'src/shared/monitoring/report-invalid-api-schema';
import { REPORTABLE_RESOURCES } from 'src/shared/monitoring/report-invalid-api-schema';

function isReportableResource(value: unknown): value is ReportableResource {
  return (REPORTABLE_RESOURCES as ReadonlyArray<unknown>).includes(value);
}

export function parseReport(body: unknown): ReportableResource | undefined {
  let payload: unknown = body;

  if (typeof body === 'string') {
    try {
      payload = JSON.parse(body);
    } catch {
      return;
    }
  }

  if (typeof payload !== 'object' || payload === null) {
    return;
  }

  const resource = (payload as { resource?: unknown }).resource;
  return isReportableResource(resource) ? resource : undefined;
}
