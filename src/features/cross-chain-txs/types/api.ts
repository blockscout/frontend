// SPDX-License-Identifier: LicenseRef-Blockscout

import type * as interchainIndexer from '@blockscout/interchain-indexer-types';

export interface CrossChainFilters {
  q?: string;
  src_chain_ids?: string;
  dst_chain_ids?: string;
  bridge_ids?: string;
}

export interface CrossChainChainsStatsSorting {
  sort: Exclude<interchainIndexer.StatsChainsSort, interchainIndexer.StatsChainsSort.UNRECOGNIZED>;
  order: Exclude<interchainIndexer.SortOrder, interchainIndexer.SortOrder.UNRECOGNIZED>;
}

export type CrossChainChainsStatsSortingField = CrossChainChainsStatsSorting['sort'];

export type CrossChainChainsStatsSortingValue = `${ CrossChainChainsStatsSortingField }-${ CrossChainChainsStatsSorting['order'] }` | 'default';

export interface CrossChainBridgedTokensSorting {
  sort: Exclude<interchainIndexer.BridgedTokensSort, interchainIndexer.BridgedTokensSort.UNRECOGNIZED>;
  order: Exclude<interchainIndexer.SortOrder, interchainIndexer.SortOrder.UNRECOGNIZED>;
}

export type CrossChainBridgedTokensSortingField = CrossChainBridgedTokensSorting['sort'];

export type CrossChainBridgedTokensSortingValue = `${ CrossChainBridgedTokensSortingField }-${ CrossChainBridgedTokensSorting['order'] }` | 'default';

export type OpInteropBlockSafety = 'provisional' | 'confirmed' | 'retracted';

export interface OpInteropMessageSide {
  readonly block_number: string;
  readonly block_hash: string;
  readonly log_index: string;
  readonly safety: OpInteropBlockSafety;
  readonly tx_hash?: string;
}

export interface OpInteropMessageExtra {
  readonly source: OpInteropMessageSide;
  readonly destination?: OpInteropMessageSide;
  readonly expiry_deadline: string;
}
