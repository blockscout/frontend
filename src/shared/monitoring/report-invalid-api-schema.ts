// SPDX-License-Identifier: LicenseRef-Blockscout

// Resources whose responses the client validates and reports to /node-api/monitoring/invalid-api-schema.
// The report endpoint is public and anonymous, so only these values become `resource` label values:
// the set is fixed, which keeps the metric's series count bounded. A hook can report only a resource
// listed here, because reportInvalidApiSchema takes nothing else.
export const REPORTABLE_RESOURCES = [
  'core:contract_solidity_scan_report',
  'core:address_xstar_score',
] as const;

export type ReportableResource = typeof REPORTABLE_RESOURCES[number];

export default function reportInvalidApiSchema(resource: ReportableResource): void {
  fetch('/node-api/monitoring/invalid-api-schema', {
    method: 'POST',
    body: JSON.stringify({ resource }),
  });
}
