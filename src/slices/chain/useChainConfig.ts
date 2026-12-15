// SPDX-License-Identifier: LicenseRef-Blockscout

import { useMultichainContext } from 'src/features/multichain/context';

import config from 'src/config';

// The config of the chain a multichain view belongs to; the app config everywhere else.
export function useChainConfig(): typeof config {
  return useMultichainContext()?.chain.app_config ?? config;
}
