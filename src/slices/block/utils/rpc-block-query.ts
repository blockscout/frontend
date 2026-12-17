// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Chain, GetBlockReturnType } from 'viem';

import { getPublicClient } from 'src/features/connect-wallet/utils/public-client';

export type RpcBlockWithTxs = GetBlockReturnType<Chain, true, 'latest'>;

// Read the RPC block with `fetchRpcBlock` only under this key, so that all readers of one block share a single request.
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
