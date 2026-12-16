// SPDX-License-Identifier: LicenseRef-Blockscout

import { isPlainObject } from 'es-toolkit';

import type { OpInteropBlockSafety, OpInteropMessageExtra, OpInteropMessageSide } from '../types/api';
import type { InterchainMessage } from '@blockscout/interchain-indexer-types';

const BLOCK_SAFETY_VALUES: ReadonlyArray<OpInteropBlockSafety> = [ 'provisional', 'confirmed', 'retracted' ];

function isBlockSafety(value: unknown): value is OpInteropBlockSafety {
  return BLOCK_SAFETY_VALUES.some((safety) => safety === value);
}

function isOpInteropMessageSide(value: unknown): value is OpInteropMessageSide {
  return isPlainObject(value) &&
    typeof value.block_number === 'string' &&
    typeof value.block_hash === 'string' &&
    typeof value.log_index === 'string' &&
    isBlockSafety(value.safety) &&
    (value.tx_hash === undefined || typeof value.tx_hash === 'string');
}

export function isOpInteropMessageExtra(value: unknown): value is OpInteropMessageExtra {
  return isPlainObject(value) &&
    isOpInteropMessageSide(value.source) &&
    (value.destination === undefined || isOpInteropMessageSide(value.destination)) &&
    typeof value.expiry_deadline === 'string';
}

export function getOpInteropExtra(message: Pick<InterchainMessage, 'extra'>): OpInteropMessageExtra | undefined {
  const value: unknown = message.extra?.op_interop;
  return isOpInteropMessageExtra(value) ? value : undefined;
}
