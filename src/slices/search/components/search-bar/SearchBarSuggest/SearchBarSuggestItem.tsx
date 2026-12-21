// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { AddressFormat } from 'src/slices/address/types/config';
import type { QuickSearchResultItem } from 'src/slices/search/types/client';

import { isEvmAddress } from 'src/slices/address/utils/is-evm-address';

import SearchBarSuggestTacOperation from 'src/features/chain-variants/tac/components/SearchBarSuggestTacOperation';
import SearchBarSuggestBlob from 'src/features/data-availability/components/SearchBarSuggestBlob';
import multichainConfig from 'src/features/multichain/chains-config';
import SearchBarSuggestCluster from 'src/features/name-services/clusters/components/SearchBarSuggestCluster';
import SearchBarSuggestDomain from 'src/features/name-services/domains/components/SearchBarSuggestDomain';
import SearchBarSuggestUserOp from 'src/features/user-ops/components/SearchBarSuggestUserOp';

import { getClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';

import { getSuggestItemUrl } from './get-suggest-item-url';
import SearchBarSuggestAddress from './SearchBarSuggestAddress';
import SearchBarSuggestBlock from './SearchBarSuggestBlock';
import SearchBarSuggestItemLink from './SearchBarSuggestItemLink';
import SearchBarSuggestLabel from './SearchBarSuggestLabel';
import SearchBarSuggestToken from './SearchBarSuggestToken';
import SearchBarSuggestTx from './SearchBarSuggestTx';

interface Props {
  data: QuickSearchResultItem;
  isMobile: boolean | undefined;
  searchTerm: string;
  onClick: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  addressFormat?: AddressFormat;
}

const SearchBarSuggestItem = ({ data, isMobile, searchTerm, onClick, addressFormat }: Props) => {

  const chainInfo = React.useMemo(() => {
    const clusterConfig = multichainConfig();
    return clusterConfig && 'chain_id' in data && data.chain_id ? getClusterChainInfo(clusterConfig, data.chain_id) : undefined;
  }, [ data ]);

  const url = getSuggestItemUrl(data, chainInfo);

  const content = (() => {
    switch (data.type) {
      case 'token': {
        return (
          <SearchBarSuggestToken
            data={ data }
            searchTerm={ searchTerm }
            isMobile={ isMobile }
            addressFormat={ addressFormat }
            chainInfo={ chainInfo }
          />
        );
      }
      case 'metadata_tag':
      case 'contract':
      case 'address': {
        return (
          <SearchBarSuggestAddress
            data={ data }
            searchTerm={ searchTerm }
            isMobile={ isMobile }
            addressFormat={ addressFormat }
            chainInfo={ chainInfo }
          />
        );
      }
      case 'label': {
        return (
          <SearchBarSuggestLabel
            data={ data }
            searchTerm={ searchTerm }
            isMobile={ isMobile }
            addressFormat={ addressFormat }
          />
        );
      }
      case 'block': {
        return <SearchBarSuggestBlock data={ data } searchTerm={ searchTerm } isMobile={ isMobile } chainInfo={ chainInfo }/>;
      }
      case 'transaction': {
        return <SearchBarSuggestTx data={ data } searchTerm={ searchTerm } isMobile={ isMobile } chainInfo={ chainInfo }/>;
      }
      case 'user_operation': {
        return <SearchBarSuggestUserOp data={ data } searchTerm={ searchTerm } isMobile={ isMobile }/>;
      }
      case 'blob': {
        return <SearchBarSuggestBlob data={ data } searchTerm={ searchTerm }/>;
      }
      case 'ens_domain': {
        return <SearchBarSuggestDomain data={ data } searchTerm={ searchTerm } isMobile={ isMobile } addressFormat={ addressFormat }/>;
      }
      case 'cluster': {
        return <SearchBarSuggestCluster data={ data } searchTerm={ searchTerm } isMobile={ isMobile } addressFormat={ addressFormat }/>;
      }
      case 'tac_operation': {
        return <SearchBarSuggestTacOperation data={ data } searchTerm={ searchTerm } isMobile={ isMobile } addressFormat={ addressFormat }/>;
      }
    }
  })();

  const hasLink = data.type === 'cluster' ? isEvmAddress(data.address_hash) : true;

  if (!hasLink) {
    return content;
  }

  return (
    <SearchBarSuggestItemLink onClick={ url ? onClick : undefined } href={ url }>
      { content }
    </SearchBarSuggestItemLink>
  );
};

export default React.memo(SearchBarSuggestItem);
