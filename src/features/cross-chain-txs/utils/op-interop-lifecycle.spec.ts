// SPDX-License-Identifier: LicenseRef-Blockscout

import type { InterchainMessage } from '@blockscout/interchain-indexer-types';
import { MessageStatus } from '@blockscout/interchain-indexer-types';

import * as opInteropMock from 'src/features/cross-chain-txs/mocks/op-interop';

import { describe, expect, it } from 'vitest';

import type { MessageLifecycle } from './message-lifecycle';
import { getOpInteropExtra } from './op-interop';
import { buildOpInteropMessageLifecycle } from './op-interop-lifecycle';

const DEADLINE = '2026-12-18T16:50:45.000Z';

function build(message: InterchainMessage): MessageLifecycle {
  const extra = getOpInteropExtra(message);
  if (!extra) {
    throw new Error('the mock has no OP interop extra');
  }
  return buildOpInteropMessageLifecycle(message, extra);
}

const { completed: base } = opInteropMock;

const sourceRows = [
  { type: 'chain', chain: base.source_chain },
  { type: 'transaction', chain: base.source_chain, hash: base.source_transaction_hash },
  { type: 'timestamp', timestamp: base.send_timestamp },
];

const sourceRowsWithoutTransaction = [
  { type: 'chain', chain: base.source_chain },
  { type: 'timestamp', timestamp: base.send_timestamp },
];

const replacedSourceRows = [
  ...sourceRowsWithoutTransaction,
  {
    type: 'replaced-block',
    chain: base.source_chain,
    number: '70155417',
    hash: '0xd5753152ee1586218a4389422bf0a19d495551cb25b8704d4f642d2f5cbae138',
  },
];

const destinationRows = [
  { type: 'chain', chain: base.destination_chain },
  { type: 'transaction', chain: base.destination_chain, hash: base.destination_transaction_hash },
  { type: 'timestamp', timestamp: base.receive_timestamp },
];

const replacedDestinationRows = [
  { type: 'chain', chain: base.destination_chain },
  {
    type: 'replaced-block',
    chain: base.destination_chain,
    number: '52602650',
    hash: '0x7ae0bfa02a518820251a0bcf5c09a3ac7685ae8aa8b454f210ed8c2906e0ee3b',
  },
];

const finalSource = { kind: 'detailed', status: 'success', isLast: false, label: undefined, expiration: undefined, rows: sourceRows };
const sourceWaitingForFinality = { ...finalSource, label: 'Waiting for finality' };
const replacedSource = { kind: 'detailed', status: 'error', isLast: false, label: 'Source block replaced', expiration: undefined, rows: replacedSourceRows };

const noRelay = { kind: 'empty', status: 'unfinalized', isLast: true, label: 'No relay recorded', expiration: undefined };
const finalRelay = { kind: 'detailed', status: 'success', isLast: true, label: undefined, expiration: undefined, rows: destinationRows };
const relayWaitingForFinality = { ...finalRelay, status: 'unfinalized', label: 'Message relayed. Waiting for finality' };
const replacedRelay = {
  kind: 'detailed',
  status: 'error',
  isLast: true,
  label: 'Destination block replaced',
  expiration: undefined,
  rows: replacedDestinationRows,
};

describe('buildOpInteropMessageLifecycle', () => {
  describe('the scenarios of the issue table', () => {
    it('shows an initiated message waiting for its first relay, with the expiration', () => {
      expect(build(opInteropMock.awaitingRelay)).toStrictEqual({
        initiated: finalSource,
        completed: { ...noRelay, expiration: DEADLINE },
      });
    });

    it('shows a replaced relay of an initiated message, with the expiration and its replaced block instead of the relay transaction and timestamp', () => {
      expect(build(opInteropMock.relayReplaced)).toStrictEqual({
        initiated: finalSource,
        completed: { ...replacedRelay, expiration: DEADLINE },
      });
    });

    it('shows a relay waiting for finality as not done, without a spinner', () => {
      expect(build(opInteropMock.destinationPendingFinality)).toStrictEqual({
        initiated: finalSource,
        completed: relayWaitingForFinality,
      });
    });

    it('labels both sides when both blocks wait for finality', () => {
      expect(build(opInteropMock.bothPendingFinality)).toStrictEqual({
        initiated: sourceWaitingForFinality,
        completed: relayWaitingForFinality,
      });
    });

    it('shows both sides of a completed message as done, without labels', () => {
      expect(build(opInteropMock.completed)).toStrictEqual({
        initiated: finalSource,
        completed: finalRelay,
      });
    });

    it('shows an expired message as never relayed, without the expiration', () => {
      expect(build(opInteropMock.expired)).toStrictEqual({
        initiated: finalSource,
        completed: noRelay,
      });
    });

    it('shows a source replaced before the relay, keeping its timestamp and showing its replaced block instead of its transaction', () => {
      expect(build(opInteropMock.sourceReplaced)).toStrictEqual({
        initiated: replacedSource,
        completed: noRelay,
      });
    });

    it('shows both sides of a message whose blocks were both replaced as failed', () => {
      expect(build(opInteropMock.bothReplaced)).toStrictEqual({
        initiated: replacedSource,
        completed: replacedRelay,
      });
    });
  });

  describe('the combinations the issue table does not list', () => {
    it('labels a source that is not final yet, before any relay', () => {
      expect(build(opInteropMock.sourcePendingFinality)).toStrictEqual({
        initiated: sourceWaitingForFinality,
        completed: { ...noRelay, expiration: DEADLINE },
      });
    });

    it('shows a destination that became final before its source as done', () => {
      expect(build(opInteropMock.destinationFinalFirst)).toStrictEqual({
        initiated: sourceWaitingForFinality,
        completed: finalRelay,
      });
    });
  });

  it('shows an expired message whose relay was replaced as never relayed', () => {
    expect(build(opInteropMock.expiredRelayReplaced).completed).toStrictEqual(noRelay);
  });

  it('renders the active relay of an invalidated message from its own side', () => {
    expect(build(opInteropMock.invalidatedWithActiveRelay)).toStrictEqual({
      initiated: replacedSource,
      completed: relayWaitingForFinality,
    });
  });

  it('renders the active relay of an expired message from its own side', () => {
    expect(build({ ...opInteropMock.completed, status: MessageStatus.MESSAGE_STATUS_EXPIRED }).completed).toStrictEqual(finalRelay);
  });

  it('hides the relay transaction and timestamp of a replaced relay even when the message still carries them', () => {
    const message = {
      ...opInteropMock.relayReplaced,
      destination_transaction_hash: base.destination_transaction_hash,
      receive_timestamp: base.receive_timestamp,
    };

    expect(build(message).completed).toStrictEqual({ ...replacedRelay, expiration: DEADLINE });
  });

  it('leaves out the transaction row of a source without a transaction hash', () => {
    const { initiated } = build({ ...opInteropMock.completed, source_transaction_hash: undefined });

    expect(initiated).toMatchObject({ rows: sourceRowsWithoutTransaction });
  });
});
