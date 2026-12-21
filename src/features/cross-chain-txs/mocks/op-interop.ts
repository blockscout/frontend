import type { OpInteropMessageExtra, OpInteropMessageSide } from '../types/api';
import type { InterchainMessage } from '@blockscout/interchain-indexer-types';
import { MessageStatus } from '@blockscout/interchain-indexer-types';

const SOURCE_CHAIN = {
  id: '1301',
  name: 'Unichain Sepolia',
  logo: undefined,
  explorer_url: 'https://unichain-sepolia.blockscout.com',
};

const DESTINATION_CHAIN = {
  id: '11155420',
  name: 'OP Sepolia',
  logo: undefined,
  explorer_url: 'https://testnet-explorer.optimism.io',
};

const SOURCE_TX_HASH = '0x6a4485af3759e3a840986d942e30248f4f52b83d2c4f1503ad918bd03733c8a9';
const DESTINATION_TX_HASH = '0x9c2f6e1d0b8a7f3e4d5c6b7a8f9e0d1c2b3a4f5e6d7c8b9a0f1e2d3c4b5a6f7e';
const SEND_TIMESTAMP = '2026-12-11T16:50:45.000Z';
const RECEIVE_TIMESTAMP = '2026-12-11T16:51:03.000Z';
const EXPIRY_DEADLINE = '2026-12-18T16:50:45.000Z';

const source = (safety: OpInteropMessageSide['safety']): OpInteropMessageSide => ({
  block_number: '70155417',
  block_hash: '0xd5753152ee1586218a4389422bf0a19d495551cb25b8704d4f642d2f5cbae138',
  log_index: '2',
  safety,
});

const destination = (safety: OpInteropMessageSide['safety']): OpInteropMessageSide => ({
  block_number: '52602650',
  block_hash: '0x7ae0bfa02a518820251a0bcf5c09a3ac7685ae8aa8b454f210ed8c2906e0ee3b',
  log_index: '5',
  safety,
  ...(safety === 'retracted' ? { tx_hash: DESTINATION_TX_HASH } : {}),
});

const extra = (opInterop: Omit<OpInteropMessageExtra, 'expiry_deadline'>) => ({
  op_interop: { ...opInterop, expiry_deadline: EXPIRY_DEADLINE, nonce: '53' },
});

const relayed = {
  bridge: {
    id: 1004,
    name: 'OP Interop (testnet)',
  },
  message_id: '0x8958df51124a7456734a03b46d723d9386c11cf589680d3e0f5d73c46a4962fe',
  status: MessageStatus.MESSAGE_STATUS_COMPLETED,
  source_chain: SOURCE_CHAIN,
  send_timestamp: SEND_TIMESTAMP,
  sender: {
    hash: '0xeb0c07e5cd49a7376d369677b7674109cddf4e6f',
  },
  source_transaction_hash: SOURCE_TX_HASH,
  destination_chain: DESTINATION_CHAIN,
  receive_timestamp: RECEIVE_TIMESTAMP,
  recipient: {
    hash: '0xeb0c07e5cd49a7376d369677b7674109cddf4e6f',
  },
  destination_transaction_hash: DESTINATION_TX_HASH,
  extra: extra({ source: source('confirmed'), destination: destination('confirmed') }),
  transfers: [],
  has_unindexed_chain: false,
} satisfies InterchainMessage;

const notRelayed = {
  ...relayed,
  destination_transaction_hash: undefined,
  receive_timestamp: undefined,
} satisfies InterchainMessage;

export const completed = relayed;

export const awaitingRelay = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_INITIATED,
  extra: extra({ source: source('confirmed') }),
} satisfies InterchainMessage;

export const relayReplaced = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_INITIATED,
  extra: extra({ source: source('confirmed'), destination: destination('retracted') }),
} satisfies InterchainMessage;

export const destinationPendingFinality = {
  ...relayed,
  status: MessageStatus.MESSAGE_STATUS_PENDING_FINALITY,
  extra: extra({ source: source('confirmed'), destination: destination('provisional') }),
} satisfies InterchainMessage;

export const bothPendingFinality = {
  ...relayed,
  status: MessageStatus.MESSAGE_STATUS_PENDING_FINALITY,
  extra: extra({ source: source('provisional'), destination: destination('provisional') }),
} satisfies InterchainMessage;

export const expired = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_EXPIRED,
  extra: extra({ source: source('confirmed') }),
} satisfies InterchainMessage;

export const sourceReplaced = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_INVALIDATED,
  extra: extra({ source: source('retracted') }),
} satisfies InterchainMessage;

export const bothReplaced = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_INVALIDATED,
  extra: extra({ source: source('retracted'), destination: destination('retracted') }),
} satisfies InterchainMessage;

export const sourcePendingFinality = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_INITIATED,
  extra: extra({ source: source('provisional') }),
} satisfies InterchainMessage;

export const destinationFinalFirst = {
  ...relayed,
  status: MessageStatus.MESSAGE_STATUS_PENDING_FINALITY,
  extra: extra({ source: source('provisional'), destination: destination('confirmed') }),
} satisfies InterchainMessage;

export const expiredRelayReplaced = {
  ...notRelayed,
  status: MessageStatus.MESSAGE_STATUS_EXPIRED,
  extra: extra({ source: source('confirmed'), destination: destination('retracted') }),
} satisfies InterchainMessage;

export const invalidatedWithActiveRelay = {
  ...relayed,
  status: MessageStatus.MESSAGE_STATUS_INVALIDATED,
  extra: extra({ source: source('retracted'), destination: destination('provisional') }),
} satisfies InterchainMessage;
