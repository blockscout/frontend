// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NonEmptyTuple } from 'type-fest';

import type { InterchainMessage } from '@blockscout/interchain-indexer-types';
import { MessageStatus } from '@blockscout/interchain-indexer-types';
import type { StepStatus } from 'src/shared/lifecycle/accordion/types';

export type Chain = InterchainMessage['source_chain'];

export type LifecycleStepRow =
  { readonly type: 'chain'; readonly chain: Chain } |
  { readonly type: 'transaction'; readonly chain: Chain; readonly hash: string } |
  { readonly type: 'timestamp'; readonly timestamp: string } |
  { readonly type: 'replaced-block'; readonly chain: Chain; readonly number: string; readonly hash: string };

interface LifecycleStepHeader {
  readonly status: StepStatus;
  readonly isLast: boolean;
  readonly label: string | undefined;
  readonly expiration: string | undefined;
}

interface EmptyLifecycleStep extends LifecycleStepHeader {
  readonly kind: 'empty';
}

interface DetailedLifecycleStep extends LifecycleStepHeader {
  readonly kind: 'detailed';
  readonly rows: NonEmptyTuple<LifecycleStepRow>;
}

export type LifecycleStep = { readonly kind: 'hidden' } | EmptyLifecycleStep | DetailedLifecycleStep;

export interface MessageLifecycle {
  readonly initiated: LifecycleStep;
  readonly completed: LifecycleStep;
}

const NO_HEADER_EXTRAS = { label: undefined, expiration: undefined } as const;

function buildInitiatedStep(message: InterchainMessage, isFailed: boolean): LifecycleStep {
  if (!message.source_transaction_hash) {
    return {
      kind: 'empty',
      status: message.destination_transaction_hash ? 'success' : 'unfinalized',
      isLast: true,
      ...NO_HEADER_EXTRAS,
    };
  }

  const isLast = isFailed && !message.destination_transaction_hash;

  return {
    kind: 'detailed',
    status: isLast ? 'error' : 'success',
    isLast,
    ...NO_HEADER_EXTRAS,
    rows: [
      { type: 'chain', chain: message.source_chain },
      { type: 'transaction', chain: message.source_chain, hash: message.source_transaction_hash },
      { type: 'timestamp', timestamp: message.send_timestamp },
    ],
  };
}

function buildCompletedStep(message: InterchainMessage, isFailed: boolean): LifecycleStep {
  if (!message.destination_transaction_hash) {
    return isFailed ? { kind: 'hidden' } : { kind: 'empty', status: 'unfinalized', isLast: true, ...NO_HEADER_EXTRAS };
  }

  const rows: NonEmptyTuple<LifecycleStepRow> = [
    { type: 'chain', chain: message.destination_chain },
    { type: 'transaction', chain: message.destination_chain, hash: message.destination_transaction_hash },
  ];

  return {
    kind: 'detailed',
    status: isFailed ? 'error' : 'success',
    isLast: true,
    ...NO_HEADER_EXTRAS,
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
