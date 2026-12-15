// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';

import BlockEntity from 'src/slices/block/components/entity/BlockEntity';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';

import SearchResultListItem from '../SearchResultListItem';

interface Props {
  data: multichain.ChainBlockNumber;
  chain: ClusterChainInfo;
}

const SearchResultItemBlockNumber = ({ data, chain }: Props) => {
  const href = isClusterChainConfig(chain) ?
    route({ pathname: '/block/[height_or_hash]', query: { height_or_hash: String(data.block_number) } }, { chain }) :
    undefined;

  return (
    <SearchResultListItem
      href={ href }
    >
      <BlockEntity
        number={ data.block_number }
        chain={ chain }
        noLink
        noCopy
        fontWeight={{ base: '600', lg: '700' }}
      />
    </SearchResultListItem>
  );
};

export default React.memo(SearchResultItemBlockNumber);
