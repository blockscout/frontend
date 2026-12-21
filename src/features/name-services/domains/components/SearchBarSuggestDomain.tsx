// SPDX-License-Identifier: LicenseRef-Blockscout

import { Grid, Text, Flex } from '@chakra-ui/react';
import React from 'react';

import type { SearchResultDomain } from '../types/api';
import type * as multichain from 'src/features/multichain/types/client';
import type { ItemsProps } from 'src/slices/search/components/search-bar/SearchBarSuggest/types';

import { toBech32Address } from 'src/slices/address/utils/bech32';

import * as EnsEntity from 'src/features/name-services/domains/components/EnsEntity';

import dayjs from 'src/shared/date-and-time/dayjs';
import highlightText from 'src/shared/texts/highlight-text';
import SpriteIcon from 'src/sprite/SpriteIcon';

import { Truncate } from 'src/toolkit/components/truncation/Truncate';

const SearchBarSuggestDomain =
  ({ data, isMobile, searchTerm, addressFormat }: ItemsProps<SearchResultDomain | multichain.QuickSearchResultDomain>) => {

    const protocolDapp = React.useMemo(() => {
      return {
        url: data.ens_info.protocol_dapp_url ?? undefined,
        logo: data.ens_info.protocol_dapp_logo ?? undefined,
      };
    }, [ data.ens_info.protocol_dapp_url, data.ens_info.protocol_dapp_logo ]);

    const icon = <EnsEntity.Icon protocol={ 'protocol' in data.ens_info ? data.ens_info.protocol : undefined } protocolDapp={ protocolDapp }/>;
    const hash = (() => {
      if ('filecoin_robust_address' in data && data.filecoin_robust_address) {
        return data.filecoin_robust_address;
      }
      return addressFormat === 'bech32' && data.address_hash ? toBech32Address(data.address_hash) : data.address_hash;
    })();

    const name = (
      <Text
        fontWeight={ 700 }
        overflow="hidden"
        whiteSpace="nowrap"
        textOverflow="ellipsis"
      >
        <span dangerouslySetInnerHTML={{ __html: highlightText(data.ens_info.name, searchTerm) }}/>
      </Text>
    );

    const address = hash ? (
      <Text
        overflow="hidden"
        whiteSpace="nowrap"
        color="text.secondary"
      >
        <Truncate value={ hash } tooltip={ false }/>
      </Text>
    ) : null;

    const isContractVerified = 'is_smart_contract_verified' in data && data.is_smart_contract_verified &&
    <SpriteIcon name="status/success" boxSize="14px" color="green.500" flexShrink={ 0 }/>;

    const namesCount = 'names_count' in data.ens_info ? data.ens_info.names_count : 0;

    const expiresText = data.ens_info?.expiry_date ? ` expires ${ dayjs(data.ens_info.expiry_date).fromNow() }` : '';
    const ensNamesCount = namesCount > 39 ? '40+' : `+${ namesCount - 1 }`;
    const additionalInfo = (
      <Text color="text.secondary" textAlign={ isMobile ? 'start' : 'end' }>
        { namesCount > 1 ? ensNamesCount : expiresText }
      </Text>
    );

    if (isMobile) {
      return (
        <>
          <Flex alignItems="center" overflow="hidden">
            { icon }
            { name }
          </Flex>
          <Flex alignItems="center" overflow="hidden" gap={ 1 }>
            { address }
            { isContractVerified }
          </Flex>
          { additionalInfo }
        </>
      );
    }

    return (
      <Grid alignItems="center" gridTemplateColumns="228px minmax(auto, max-content) auto" gap={ 2 }>
        <Flex alignItems="center">
          { icon }
          { name }
        </Flex>
        <Flex alignItems="center" overflow="hidden" gap={ 1 }>
          { address }
          { isContractVerified }
        </Flex>
        { additionalInfo }
      </Grid>
    );
  };

export default React.memo(SearchBarSuggestDomain);
