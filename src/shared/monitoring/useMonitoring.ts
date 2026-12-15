// SPDX-License-Identifier: LicenseRef-Blockscout

import { getClient } from './queue';
import type { MonitoringClient } from './queue';

// `undefined` when no monitoring provider is enabled, or every enabled one failed to load.
export function useMonitoring(): MonitoringClient | undefined {
  return getClient();
}
