// SPDX-License-Identifier: LicenseRef-Blockscout

// Resources whose responses the client validates and reports to /node-api/monitoring/invalid-api-schema.
// The report endpoint is public and anonymous, so only these values become `resource` label values:
// the set is fixed, which keeps the metric's series count bounded. Add a resource here when a new
// hook starts reporting it.
export const REPORTABLE_RESOURCES = [
  'core:contract_solidity_scan_report',
  'core:address_xstar_score',
] as const;

export type ReportableResource = typeof REPORTABLE_RESOURCES[number];

export function isReportableResource(value: unknown): value is ReportableResource {
  return typeof value === 'string' && (REPORTABLE_RESOURCES as ReadonlyArray<string>).includes(value);
}

// Returns the reported resource, or undefined when the body is not a report of a reportable resource.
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
