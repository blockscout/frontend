// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, chakra, Flex, VStack } from '@chakra-ui/react';
import React from 'react';

import type * as multichain from '@blockscout/multichain-aggregator-types';

import multichainConfig from 'src/features/multichain/chains-config';

import ChainIcon from 'src/shared/external-chains/ChainIcon';
import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { getClusterChainInfo, isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';
import SpriteIcon from 'src/sprite/SpriteIcon';

import { Button } from 'src/toolkit/chakra/button';
import { Link } from 'src/toolkit/chakra/link';
import { PopoverBody, PopoverContent, PopoverRoot, PopoverTrigger } from 'src/toolkit/chakra/popover';

interface Props {
  addressHash: string;
  data: multichain.GetAddressResponse | undefined;
  isLoading: boolean;
}

const ClusterChainsPopover = ({ addressHash, data, isLoading }: Props) => {

  if (!data) {
    return null;
  }

  const config = multichainConfig();
  const activeChainsIds = Object.keys(data.chain_infos ?? {});
  const activeChains: Array<ClusterChainInfo> = config ? [
    ...config.chains.filter((chain) => activeChainsIds.includes(chain.id)),
    ...activeChainsIds
      .filter((chainId) => !config.chains.some((chain) => chain.id === chainId))
      .map((chainId) => getClusterChainInfo(config, chainId)),
  ] : [];

  if (!isLoading && activeChains.length === 0) {
    return null;
  }

  return (
    <PopoverRoot>
      <Box>
        <PopoverTrigger>
          <Button
            size="sm"
            variant="dropdown"
            aria-label="Chains this address has interacted with"
            px={ 2 }
            fontWeight={ 500 }
            flexShrink={ 0 }
            columnGap={ 1 }
            loadingSkeleton={ isLoading }
          >
            <SpriteIcon name="pie_chart" boxSize={ 5 }/>
            { activeChains.length } Chain{ activeChains.length > 1 ? 's' : '' }
          </Button>
        </PopoverTrigger>
      </Box>
      <PopoverContent w="auto" maxH="400px" overflowY="auto">
        <PopoverBody >
          <chakra.span color="text.secondary" textStyle="xs">Chains this address has interacted with</chakra.span>
          <VStack gap={ 2 } mt={ 1 } alignItems="flex-start">
            { activeChains.map((chain) => !isClusterChainConfig(chain) ? (
              <Flex key={ chain.id } alignItems="center" py="7px">
                <ChainIcon data={ chain } mr={ 2 }/>
                { chain.name }
              </Flex>
            ) : (
              <Link
                key={ chain.id }
                href={ route({
                  pathname: '/address/[hash]',
                  query: {
                    hash: addressHash,
                    utm_source: 'multichain-explorer',
                    utm_medium: 'address',
                  },
                }, { chain, external: true }) }
                external
                display="flex"
                alignItems="center"
                py="7px"
              >
                <ChainIcon data={ chain } mr={ 2 }/>
                { chain.name }
              </Link>
            )) }
          </VStack>
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  );
};

export default React.memo(ClusterChainsPopover);
