// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, Text } from '@chakra-ui/react';
import { mapValues } from 'es-toolkit';
import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';
import { isFungibleTokenType } from 'src/slices/token/utils/token-types';

import TokenEntity from 'src/slices/token/components/entity/TokenEntity';

import * as contract from 'src/features/multichain/utils/contract';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';
import SpriteIcon from 'src/sprite/SpriteIcon';

import { Truncate } from 'src/toolkit/components/truncation/Truncate';
import { shortenString } from 'src/toolkit/utils/texts';

import SearchResultListItem from '../SearchResultListItem';

interface Props {
  data: multichain.AggregatedTokenInfo;
  chain: ClusterChainInfo;
  isMobile?: boolean;
}

const SearchResultItemToken = ({ data, chain, isMobile }: Props) => {
  const clusterChain = isClusterChainConfig(chain) ? chain : undefined;
  const isFungibleToken = isFungibleTokenType(data.type, clusterChain?.app_config);

  const isVerified = contract.isVerified({ chain_infos: mapValues(data.chain_infos, (chainInfo) => ({ ...chainInfo, is_contract: true, coin_balance: '0' })) });

  return (
    <SearchResultListItem
      href={ clusterChain ? route({ pathname: '/token/[hash]', query: { hash: data.address_hash } }, { chain: clusterChain }) : undefined }
    >
      <Box w={{ base: '100%', lg: '200px' }}>
        <TokenEntity
          token={{
            address_hash: data.address_hash,
            icon_url: data.icon_url ?? null,
            name: data.name ?? 'Unnamed token',
            symbol: data.symbol ?? '',
            type: data.type,
            reputation: null,
          }}
          chain={ chain }
          noLink
          jointSymbol
          noCopy
          fontWeight={{ base: '600', lg: '700' }}
        />
      </Box>
      <Flex alignItems="center" w={{ base: '100%', lg: 'auto' }} flexGrow={ 1 }>
        <Box
          overflow="hidden"
          whiteSpace="nowrap"
          textOverflow="ellipsis"
          fontWeight={{ base: '400', lg: '500' }}
          color="text.secondary"
          _groupHover={{ color: 'inherit' }}
        >
          { isMobile ? shortenString(data.address_hash) : (
            <Truncate value={ data.address_hash }/>
          ) }
        </Box>
        { isVerified && <SpriteIcon name="status/success" boxSize="14px" color="green.500" ml={ 1 } flexShrink={ 0 }/> }
        <Text
          overflow="hidden"
          whiteSpace="nowrap"
          textOverflow="ellipsis"
          fontWeight={{ base: '400', lg: '600' }}
          ml="auto"
          maxW={{ base: '60%', lg: 'unset' }}
        >
          { isFungibleToken && data.exchange_rate && `$${ Number(data.exchange_rate).toLocaleString() }` }
          { !isFungibleToken && data.total_supply && `Items ${ Number(data.total_supply).toLocaleString() }` }
        </Text>
      </Flex>
    </SearchResultListItem>
  );
};

export default React.memo(SearchResultItemToken);
