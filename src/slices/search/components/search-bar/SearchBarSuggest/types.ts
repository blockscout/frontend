// SPDX-License-Identifier: LicenseRef-Blockscout

import type { AddressFormat } from 'src/slices/address/types/config';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';

export interface ItemsProps<Data> {
  data: Data;
  searchTerm: string;
  isMobile?: boolean | undefined;
  addressFormat?: AddressFormat;
  chainInfo?: ClusterChainInfo;
}
