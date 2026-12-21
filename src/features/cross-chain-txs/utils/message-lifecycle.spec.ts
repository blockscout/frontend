// SPDX-License-Identifier: LicenseRef-Blockscout

import * as crossChainTxMock from 'src/features/cross-chain-txs/mocks/txs';

import { describe, expect, it } from 'vitest';

import { buildMessageLifecycle } from './message-lifecycle';

const { base, pending, failed } = crossChainTxMock;

describe('buildMessageLifecycle', () => {
  it('shows both sides of a completed message as done, with their details', () => {
    expect(buildMessageLifecycle(base)).toEqual({
      initiated: {
        kind: 'detailed',
        status: 'success',
        isLast: false,
        rows: [
          { type: 'chain', chain: base.source_chain },
          { type: 'transaction', chain: base.source_chain, hash: base.source_transaction_hash },
          { type: 'timestamp', timestamp: '2022-01-13T12:06:24.000Z' },
        ],
      },
      completed: {
        kind: 'detailed',
        status: 'success',
        isLast: true,
        rows: [
          { type: 'chain', chain: base.destination_chain },
          { type: 'transaction', chain: base.destination_chain, hash: base.destination_transaction_hash },
          { type: 'timestamp', timestamp: '2022-02-13T12:06:30.000Z' },
        ],
      },
    });
  });

  it('leaves out the timestamp of a relay that has none', () => {
    const { completed } = buildMessageLifecycle({ ...base, receive_timestamp: undefined });

    expect(completed).toEqual({
      kind: 'detailed',
      status: 'success',
      isLast: true,
      rows: [
        { type: 'chain', chain: base.destination_chain },
        { type: 'transaction', chain: base.destination_chain, hash: base.destination_transaction_hash },
      ],
    });
  });

  it('shows an initiated message as sent and still waiting for its relay', () => {
    expect(buildMessageLifecycle(pending)).toEqual({
      initiated: {
        kind: 'detailed',
        status: 'success',
        isLast: false,
        rows: [
          { type: 'chain', chain: pending.source_chain },
          { type: 'transaction', chain: pending.source_chain, hash: pending.source_transaction_hash },
          { type: 'timestamp', timestamp: '2022-01-13T12:06:24.000Z' },
        ],
      },
      completed: { kind: 'empty', status: 'unfinalized', isLast: true },
    });
  });

  it('shows no details for a message without a source transaction', () => {
    const { initiated } = buildMessageLifecycle({ ...base, source_transaction_hash: undefined });

    expect(initiated).toEqual({ kind: 'empty', status: 'success', isLast: true });
  });

  it('shows a message with neither transaction as not started', () => {
    const lifecycle = buildMessageLifecycle({
      ...pending,
      source_transaction_hash: undefined,
    });

    expect(lifecycle).toEqual({
      initiated: { kind: 'empty', status: 'unfinalized', isLast: true },
      completed: { kind: 'empty', status: 'unfinalized', isLast: true },
    });
  });

  it('marks the relay of a failed message as failed', () => {
    const lifecycle = buildMessageLifecycle(failed);

    expect(lifecycle.initiated).toMatchObject({ kind: 'detailed', status: 'success', isLast: false });
    expect(lifecycle.completed).toEqual({
      kind: 'detailed',
      status: 'error',
      isLast: true,
      rows: [
        { type: 'chain', chain: failed.destination_chain },
        { type: 'transaction', chain: failed.destination_chain, hash: failed.destination_transaction_hash },
        { type: 'timestamp', timestamp: '2022-02-13T12:06:30.000Z' },
      ],
    });
  });

  it('ends a failed message without a relay at its failed send', () => {
    const lifecycle = buildMessageLifecycle({ ...failed, destination_transaction_hash: undefined });

    expect(lifecycle).toEqual({
      initiated: {
        kind: 'detailed',
        status: 'error',
        isLast: true,
        rows: [
          { type: 'chain', chain: failed.source_chain },
          { type: 'transaction', chain: failed.source_chain, hash: failed.source_transaction_hash },
          { type: 'timestamp', timestamp: '2022-01-13T12:06:24.000Z' },
        ],
      },
      completed: { kind: 'hidden' },
    });
  });

  it('shows a failed message without a source transaction as not started', () => {
    const { initiated } = buildMessageLifecycle({
      ...failed,
      source_transaction_hash: undefined,
      destination_transaction_hash: undefined,
    });

    expect(initiated).toEqual({ kind: 'empty', status: 'unfinalized', isLast: true });
  });
});
