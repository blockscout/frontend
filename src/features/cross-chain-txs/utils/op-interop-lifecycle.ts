// SPDX-License-Identifier: LicenseRef-Blockscout

import type { OpInteropBlockSafety, OpInteropMessageExtra, OpInteropMessageSide } from '../types/api';
import type { InterchainMessage } from '@blockscout/interchain-indexer-types';
import { MessageStatus } from '@blockscout/interchain-indexer-types';
import type { StepStatus } from 'src/shared/lifecycle/accordion/types';

import type { Chain, LifecycleStep, LifecycleStepRow, MessageLifecycle } from './message-lifecycle';

interface SideView {
  readonly status: StepStatus;
  readonly label: string | undefined;
}

const SOURCE_VIEWS: Record<OpInteropBlockSafety, SideView> = {
  confirmed: { status: 'success', label: undefined },
  provisional: { status: 'success', label: 'Waiting for finality' },
  retracted: { status: 'error', label: 'Source block replaced' },
};

const DESTINATION_VIEWS: Record<OpInteropBlockSafety, SideView> = {
  confirmed: { status: 'success', label: undefined },
  provisional: { status: 'unfinalized', label: 'Message relayed. Waiting for finality' },
  retracted: { status: 'error', label: 'Destination block replaced' },
};

const NO_RELAY_LABEL = 'No relay recorded';

function transactionRows(chain: Chain, hash: string | undefined): Array<LifecycleStepRow> {
  return hash ? [ { type: 'transaction', chain, hash } ] : [];
}

function timestampRows(timestamp: string | undefined): Array<LifecycleStepRow> {
  return timestamp ? [ { type: 'timestamp', timestamp } ] : [];
}

function replacedBlockRows(chain: Chain, side: OpInteropMessageSide): Array<LifecycleStepRow> {
  return side.safety === 'retracted' ? [ { type: 'replaced-block', chain, number: side.block_number, hash: side.block_hash } ] : [];
}

function buildSourceStep(message: InterchainMessage, source: OpInteropMessageSide): LifecycleStep {
  const isReplaced = source.safety === 'retracted';

  return {
    kind: 'detailed',
    ...SOURCE_VIEWS[source.safety],
    isLast: false,
    expiration: undefined,
    rows: [
      { type: 'chain', chain: message.source_chain },
      ...transactionRows(message.source_chain, isReplaced ? undefined : message.source_transaction_hash),
      ...timestampRows(message.send_timestamp),
      ...replacedBlockRows(message.source_chain, source),
    ],
  };
}

function isRelayRecorded(message: InterchainMessage, destination: OpInteropMessageSide | undefined): destination is OpInteropMessageSide {
  if (!destination) {
    return false;
  }

  return destination.safety !== 'retracted' || message.status !== MessageStatus.MESSAGE_STATUS_EXPIRED;
}

function buildDestinationStep(message: InterchainMessage, extra: OpInteropMessageExtra): LifecycleStep {
  const expiration = message.status === MessageStatus.MESSAGE_STATUS_INITIATED ? extra.expiry_deadline : undefined;

  if (!isRelayRecorded(message, extra.destination)) {
    return { kind: 'empty', status: 'unfinalized', isLast: true, label: NO_RELAY_LABEL, expiration };
  }

  const isReplaced = extra.destination.safety === 'retracted';

  return {
    kind: 'detailed',
    ...DESTINATION_VIEWS[extra.destination.safety],
    isLast: true,
    expiration,
    rows: [
      { type: 'chain', chain: message.destination_chain },
      ...transactionRows(message.destination_chain, isReplaced ? undefined : message.destination_transaction_hash),
      ...timestampRows(isReplaced ? undefined : message.receive_timestamp),
      ...replacedBlockRows(message.destination_chain, extra.destination),
    ],
  };
}

export function buildOpInteropMessageLifecycle(message: InterchainMessage, extra: OpInteropMessageExtra): MessageLifecycle {
  return {
    initiated: buildSourceStep(message, extra.source),
    completed: buildDestinationStep(message, extra),
  };
}
