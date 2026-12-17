// SPDX-License-Identifier: LicenseRef-Blockscout

import type { Chain, GetBlockReturnType } from 'viem';

import type { schemas } from '@blockscout/api-types';

import { toAddressModel } from 'src/slices/address/utils/model';
import { BLOB_TX_TYPE_HEX } from 'src/slices/tx/utils/format-rpc-data';

import config from 'src/config';
import hexToDecimal from 'src/shared/data/transformers/hex-to-decimal';
import dayjs from 'src/shared/date-and-time/dayjs';

type RpcBlock = GetBlockReturnType<Chain, boolean, 'latest'>;

function getBaseBlockData(block: RpcBlock) {
  return {
    height: Number(block.number),
    timestamp: dayjs.unix(Number(block.timestamp)).format(),
    transactions_count: block.transactions.length,
    internal_transactions_count: 0,
    miner: toAddressModel({ hash: block.miner }),
    size: Number(block.size),
    hash: block.hash,
    parent_hash: block.parentHash,
    difficulty: block.difficulty?.toString() ?? null,
    total_difficulty: block.totalDifficulty?.toString() ?? null,
    gas_used: block.gasUsed.toString(),
    gas_limit: block.gasLimit.toString(),
    nonce: block.nonce,
    base_fee_per_gas: block.baseFeePerGas?.toString() ?? null,
    burnt_fees: null,
    priority_fee: null,
    gas_target_percentage: 0,
    gas_used_percentage: 0,
    burnt_fees_percentage: null,
    type: 'block' as const, // we can't get this type from RPC, so it will always be a regular block
    transaction_fees: '0',
    uncles_hashes: block.uncles.map((uncle) => ({ hash: uncle as string })),
    withdrawals_count: block.withdrawals?.length ?? 0,
    is_pending_update: false,
    rewards: [],
    beacon_deposits_count: 0,
  };
}

function getBlobTxsCount(block: RpcBlock): number {
  // Stryker disable next-line ConditionalExpression: a bare hash string has no typeHex, so the check only narrows the type
  return block.transactions.filter((tx) => typeof tx !== 'string' && tx.typeHex === BLOB_TX_TYPE_HEX).length;
}

export function formatBlockDetailsData(block: RpcBlock | null): schemas['BlockResponse'] | null {
  if (!block) {
    return null;
  }

  return {
    ...getBaseBlockData(block),
    rewards: [],
    // OP-stack headers carry the blob gas fields too, as zeros or with another meaning, so only a DA chain reads them
    ...(config.features.dataAvailability.isEnabled ? {
      // a node before the blob fork has neither of the two header fields
      blob_gas_used: block.blobGasUsed?.toString() ?? null,
      excess_blob_gas: block.excessBlobGas?.toString() ?? null,
    } : {}),
    blob_transactions_count: getBlobTxsCount(block),
  };
}

export function addBlockBlobGasPrice(block: schemas['BlockResponse'], blobGasPrice: string | null | undefined): schemas['BlockResponse'] {
  if (!blobGasPrice || !block.blob_gas_used) {
    return block;
  }

  return {
    ...block,
    blob_gas_price: blobGasPrice,
    burnt_blob_fees: (BigInt(block.blob_gas_used) * BigInt(blobGasPrice)).toString(),
  };
}

export function formatBlockListData(block: RpcBlock | null): schemas['Block'] | null {
  if (!block) {
    return null;
  }

  return {
    ...getBaseBlockData(block),
  };
}

export function formatBlockTxsData(block: RpcBlock): Array<schemas['Transaction']> {
  return block.transactions
    .map((tx) => {
      if (typeof tx === 'string') {
        return;
      }

      return {
        from: toAddressModel({ hash: tx.from as string }),
        to: toAddressModel({ hash: tx.to as string | undefined }),
        hash: tx.hash as string,
        timestamp: block.timestamp ? dayjs.unix(Number(block.timestamp)).format() : null,
        confirmation_duration: [],
        status: 'ok',
        block_number: Number(block.number),
        value: tx.value.toString(),
        gas_price: tx.gasPrice?.toString() ?? null,
        base_fee_per_gas: block.baseFeePerGas?.toString() ?? null,
        max_fee_per_gas: tx.maxFeePerGas?.toString() ?? null,
        max_priority_fee_per_gas: tx.maxPriorityFeePerGas?.toString() ?? null,
        nonce: tx.nonce,
        position: tx.transactionIndex,
        type: tx.typeHex ? hexToDecimal(tx.typeHex) : null,
        raw_input: tx.input,
        gas_used: null,
        gas_limit: tx.gas.toString(),
        confirmations: 0,
        fee: {
          value: null,
          type: 'actual',
        },
        created_contract: null,
        result: '',
        priority_fee: null,
        transaction_burnt_fee: null,
        revert_reason: null,
        decoded_input: null,
        has_error_in_internal_transactions: null,
        token_transfers: null,
        token_transfers_overflow: false,
        exchange_rate: null,
        historic_exchange_rate: null,
        method: null,
        transaction_types: tx.typeHex === BLOB_TX_TYPE_HEX ? [ 'blob_transaction' ] : [],
        transaction_tag: null,
        authorization_list: [],
        fhe_operations_count: 0,
        is_pending_update: false,
      } satisfies schemas['Transaction'];
    })
    .filter(Boolean);
}
