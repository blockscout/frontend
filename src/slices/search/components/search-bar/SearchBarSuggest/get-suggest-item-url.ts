// SPDX-License-Identifier: LicenseRef-Blockscout

import type { QuickSearchResultItem } from 'src/slices/search/types/client';

import type { ClusterChainInfo } from 'src/shared/external-chains/cluster-chain-info';
import { isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import { route } from 'src/shared/router/routes';

const isChainScopedItem = (data: QuickSearchResultItem): boolean => {
  return data.type === 'token' || data.type === 'transaction' || data.type === 'block';
};

export const getSuggestItemUrl = (data: QuickSearchResultItem, chainInfo: ClusterChainInfo | undefined): string | undefined => {
  const multichainContext = isClusterChainConfig(chainInfo) ? { chain: chainInfo } : undefined;

  if (isChainScopedItem(data) && chainInfo && !multichainContext) {
    return;
  }

  switch (data.type) {
    case 'token': {
      return route({ pathname: '/token/[hash]', query: { hash: data.address_hash } }, multichainContext);
    }
    case 'contract':
    case 'address':
    case 'label':
    case 'metadata_tag': {
      return route({ pathname: '/address/[hash]', query: { hash: data.address_hash } });
    }
    case 'transaction': {
      return route({ pathname: '/tx/[hash]', query: { hash: data.transaction_hash } }, multichainContext);
    }
    case 'block': {
      const isFutureBlock = 'timestamp' in data && data.timestamp === undefined;
      if (isFutureBlock) {
        return route({ pathname: '/block/countdown/[height]', query: { height: String(data.block_number) } }, multichainContext);
      }

      const heightOrHash = data.block_hash || String(data.block_number);

      return route({ pathname: '/block/[height_or_hash]', query: { height_or_hash: heightOrHash } }, multichainContext);
    }
    case 'user_operation': {
      return route({ pathname: '/op/[hash]', query: { hash: data.user_operation_hash } });
    }
    case 'blob': {
      return route({ pathname: '/blobs/[hash]', query: { hash: data.blob_hash } });
    }
    case 'ens_domain': {
      if (data.address_hash) {
        return route({ pathname: '/address/[hash]', query: { hash: data.address_hash } });
      }
      return route({ pathname: '/name-services/domains/[name]', query: { name: data.ens_info.name } });
    }
    case 'cluster': {
      return route({ pathname: '/address/[hash]', query: { hash: data.address_hash } });
    }
    case 'tac_operation': {
      return route({ pathname: '/operation/[id]', query: { id: data.tac_operation.operation_id } });
    }
  }
};
