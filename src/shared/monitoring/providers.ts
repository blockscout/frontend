// SPDX-License-Identifier: LicenseRef-Blockscout

import config from 'src/config';
import { posthogMonitoringProvider } from 'src/services/posthog/monitoring-provider';
import { rollbarProvider } from 'src/services/rollbar/provider';

import type { MonitoringProvider } from './provider';

interface ProviderRegistration {
  readonly provider: MonitoringProvider;
  readonly isEnabled: () => boolean;
}

const PROVIDERS: ReadonlyArray<ProviderRegistration> = [
  { provider: rollbarProvider, isEnabled: () => Boolean(config.services.rollbar.clientToken) },
  { provider: posthogMonitoringProvider, isEnabled: () => config.services.posthog.isErrorTrackingEnabled },
];

export function getEnabledProviders(): Array<MonitoringProvider> {
  return PROVIDERS.filter(({ isEnabled }) => isEnabled()).map(({ provider }) => provider);
}
