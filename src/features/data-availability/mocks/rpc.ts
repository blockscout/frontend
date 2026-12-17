import type { Chain, GetTransactionReturnType, TransactionReceipt } from 'viem';

import { rpcTx } from 'src/slices/tx/mocks/rpc';

export const blobHashes = [
  '0x01795fdc3d8cfea93ce6cf2962fa747d315193003f23dc20fa992b6f3408d16f',
  '0x013092f712901a458d6a05f8e4624219e259cee8122892c5697f1aa4e1996e0b',
] as const;

export const rpcBlobTx = {
  ...rpcTx,
  type: '0x3',
  maxFeePerGas: '0x793b22f4',
  maxPriorityFeePerGas: '0x1',
  maxFeePerBlobGas: '0x3b9aca00',
  blobVersionedHashes: [ blobHashes[0] ],
};

export const blobTx: GetTransactionReturnType<Chain, 'latest'> = {
  blockHash: '0x0b8d445463850a9a13d9ca9292e26b882184ec21317b499299c02f7e9199581c',
  blockNumber: BigInt(26644744),
  from: '0x6db6161fc5662450e801398bad62dd9921216b98',
  gas: BigInt(21000),
  maxPriorityFeePerGas: BigInt(2),
  maxFeePerGas: BigInt(14),
  maxFeePerBlobGas: BigInt(1_000_000_000),
  blobVersionedHashes: blobHashes,
  hash: '0x5864213e6762bd02c065a7ab7d2fa5fd5dec647e321311b153c230c386f8bb54',
  input: '0x',
  nonce: 42,
  to: '0x005969bf0ecbf6edb6c47e5e94693b1c3651be97',
  transactionIndex: 26,
  value: BigInt(0),
  type: 'eip4844',
  accessList: [],
  chainId: 1,
  v: BigInt(0),
  r: '0x2c5022ff7f78a22f1a99afbd568f75cb52812189ed8c264c8310e0b8dba2c8a8',
  s: '0x50938f87c92b9eeb9777507ca8f7397840232d00d1dbac3edac6c115b4656763',
  yParity: 1,
  typeHex: '0x3',
};

export const blobTxReceipt: TransactionReceipt = {
  blockHash: '0x0b8d445463850a9a13d9ca9292e26b882184ec21317b499299c02f7e9199581c',
  blockNumber: BigInt(26644744),
  contractAddress: null,
  cumulativeGasUsed: BigInt(1374623),
  effectiveGasPrice: BigInt(2246988152),
  from: '0x6db6161fc5662450e801398bad62dd9921216b98',
  gasUsed: BigInt(21000),
  blobGasUsed: BigInt(524_288),
  blobGasPrice: BigInt(13_294_035),
  logs: [],
  logsBloom: '0x0',
  status: 'success',
  to: '0x005969bf0ecbf6edb6c47e5e94693b1c3651be97',
  transactionHash: '0x5864213e6762bd02c065a7ab7d2fa5fd5dec647e321311b153c230c386f8bb54',
  transactionIndex: 26,
  type: '0x3',
};
