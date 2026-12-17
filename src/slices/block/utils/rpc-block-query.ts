// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Chain, GetBlockReturnType } from 'viem';

import { getPublicClient } from 'src/features/connect-wallet/utils/public-client';

export type RpcBlockWithTxs = GetBlockReturnType<Chain, true, 'latest'>;

// Every RPC fallback of the block page reads the block under this key, so the node is asked once per block.
export function getRpcBlockQueryKey(heightOrHash: string): Array<unknown> {
  return [ 'RPC', 'block', { heightOrHash } ];
}

export async function fetchRpcBlock(heightOrHash: string): Promise<RpcBlockWithTxs | null> {
  const publicClient = await getPublicClient();
  if (!publicClient) {
    return null;
  }

  const blockParams = heightOrHash.startsWith('0x') ?
    { blockHash: heightOrHash as `0x${ string }`, includeTransactions: true as const } :
    { blockNumber: BigInt(heightOrHash), includeTransactions: true as const };

  return publicClient.getBlock(blockParams).catch(() => null);
}
