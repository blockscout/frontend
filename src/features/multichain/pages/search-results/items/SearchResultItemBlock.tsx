// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';

import BlockEntity from 'src/slices/block/components/entity/BlockEntity';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';

import SearchResultListItem from '../SearchResultListItem';

interface Props {
  data: multichain.Hash;
  chain: ClusterChainInfo;
}

const SearchResultItemBlock = ({ data, chain }: Props) => {
  const href = isClusterChainConfig(chain) ?
    route({ pathname: '/block/[height_or_hash]', query: { height_or_hash: String(data.hash) } }, { chain }) :
    undefined;

  return (
    <SearchResultListItem
      href={ href }
    >
      <BlockEntity
        number={ String(data.hash) }
        chain={ chain }
        noLink
        noCopy
        fontWeight={{ base: '600', lg: '700' }}
        w="100%"
      />
    </SearchResultListItem>
  );
};

export default React.memo(SearchResultItemBlock);
