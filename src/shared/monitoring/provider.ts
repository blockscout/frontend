// SPDX-License-Identifier: LicenseRef-Blockscout

import type { MonitoringReport } from './report';

export interface MonitoringProvider {
  // Rejects when the SDK cannot be loaded; the provider then receives no report for the page load.
  init(): Promise<void>;
  // Called only after `init` has resolved.
  report(report: MonitoringReport): void;
}
