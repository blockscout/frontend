// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';

import TxEntity from 'src/slices/tx/components/entity/TxEntity';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';

import SearchResultListItem from '../SearchResultListItem';

interface Props {
  data: multichain.Hash;
  chain: ClusterChainInfo;
}

const SearchResultItemTx = ({ data, chain }: Props) => {
  return (
    <SearchResultListItem
      href={ isClusterChainConfig(chain) ? route({ pathname: '/tx/[hash]', query: { hash: String(data.hash) } }, { chain }) : undefined }
    >
      <TxEntity
        hash={ data.hash }
        chain={ chain }
        noLink
        noCopy
        fontWeight="700"
        w="100%"
      />
    </SearchResultListItem>
  );
};

export default React.memo(SearchResultItemTx);
