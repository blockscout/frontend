// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';

export interface ItemsProps<Data> {
  data: Data;
  searchTerm: string;
  isMobile?: boolean | undefined;
  chainInfo?: ClusterChainInfo;
}
