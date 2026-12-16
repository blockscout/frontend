// SPDX-License-Identifier: LicenseRef-Blockscout

import { uniqBy } from 'es-toolkit';

import type { schemas } from '@blockscout/api-types';
import type { HomeTxsRealTimeFeedMode } from 'src/slices/home/types/config';

import type { ResourcePayload } from 'src/api/resources';

export type TxsRealTimeFeedVisibility = 'hidden' | 'loading' | 'visible';

export interface TxsRealTimeFeedBackendCapability {
  readonly isPending: boolean;
  readonly broadcastType: ResourcePayload<'core:config_backend'>['transaction_broadcast_type'];
}

export function getTxsRealTimeFeedVisibility(
  mode: HomeTxsRealTimeFeedMode,
  backend: TxsRealTimeFeedBackendCapability,
): TxsRealTimeFeedVisibility {
  if (mode === 'hidden') {
    return 'hidden';
  }

  if (backend.isPending) {
    return 'loading';
  }

  return backend.broadcastType === 'transaction' ? 'visible' : 'hidden';
}

export function getTxsRealTimeFeedInitialState(cookieValue: string | undefined, mode: HomeTxsRealTimeFeedMode): boolean {
  if (cookieValue === 'true' || cookieValue === 'false') {
    return cookieValue === 'true';
  }

  return mode === 'on';
}

const getTxHash = (tx: schemas['Transaction']): string => tx.hash;

export function prependTxsFeedBatch(
  prevTxs: ReadonlyArray<schemas['Transaction']> | undefined,
  oldestFirstBatch: ReadonlyArray<schemas['Transaction']>,
  maxNum: number,
): Array<schemas['Transaction']> {
  const newestFirstBatch = [ ...oldestFirstBatch ].reverse();
  return uniqBy([ ...newestFirstBatch, ...(prevTxs ?? []) ], getTxHash).slice(0, maxNum);
}
