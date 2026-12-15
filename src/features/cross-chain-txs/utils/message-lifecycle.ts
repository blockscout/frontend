// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NonEmptyTuple } from 'type-fest';

import type { InterchainMessage } from '@blockscout/interchain-indexer-types';
import { MessageStatus } from '@blockscout/interchain-indexer-types';
import type { StepStatus } from 'src/shared/lifecycle/accordion/types';

type Chain = InterchainMessage['source_chain'];

export type LifecycleStepRow =
  { readonly type: 'chain'; readonly chain: Chain } |
  { readonly type: 'transaction'; readonly chain: Chain; readonly hash: string } |
  { readonly type: 'timestamp'; readonly timestamp: string };

export type LifecycleStep =
  { readonly kind: 'hidden' } |
  { readonly kind: 'empty'; readonly status: StepStatus; readonly isLast: boolean } |
  { readonly kind: 'detailed'; readonly status: StepStatus; readonly isLast: boolean; readonly rows: NonEmptyTuple<LifecycleStepRow> };

export interface MessageLifecycle {
  readonly initiated: LifecycleStep;
  readonly completed: LifecycleStep;
}

function buildInitiatedStep(message: InterchainMessage, isFailed: boolean): LifecycleStep {
  if (!message.source_transaction_hash) {
    return {
      kind: 'empty',
      status: message.destination_transaction_hash ? 'success' : 'unfinalized',
      isLast: true,
    };
  }

  const isLast = isFailed && !message.destination_transaction_hash;

  return {
    kind: 'detailed',
    status: isLast ? 'error' : 'success',
    isLast,
    rows: [
      { type: 'chain', chain: message.source_chain },
      { type: 'transaction', chain: message.source_chain, hash: message.source_transaction_hash },
      { type: 'timestamp', timestamp: message.send_timestamp },
    ],
  };
}

function buildCompletedStep(message: InterchainMessage, isFailed: boolean): LifecycleStep {
  if (!message.destination_transaction_hash) {
    return isFailed ? { kind: 'hidden' } : { kind: 'empty', status: 'unfinalized', isLast: true };
  }

  const rows: NonEmptyTuple<LifecycleStepRow> = [
    { type: 'chain', chain: message.destination_chain },
    { type: 'transaction', chain: message.destination_chain, hash: message.destination_transaction_hash },
  ];

  return {
    kind: 'detailed',
    status: isFailed ? 'error' : 'success',
    isLast: true,
    rows: message.receive_timestamp ? [ ...rows, { type: 'timestamp', timestamp: message.receive_timestamp } ] : rows,
  };
}

export function buildMessageLifecycle(message: InterchainMessage): MessageLifecycle {
  const isFailed = message.status === MessageStatus.MESSAGE_STATUS_FAILED;

  return {
    initiated: buildInitiatedStep(message, isFailed),
    completed: buildCompletedStep(message, isFailed),
  };
}
