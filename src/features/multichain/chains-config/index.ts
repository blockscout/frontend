// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ClusterConfig } from 'src/shared/external-chains/types';

import config from 'src/config';
import { clusterConfig } from 'src/shared/external-chains/cluster-config';

const multichainConfig: () => ClusterConfig | undefined = () => {
  if (!config.features.multichain.isEnabled) {
    return;
  }

  return clusterConfig();
};

export default multichainConfig;
