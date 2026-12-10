// SPDX-License-Identifier: LicenseRef-Blockscout

import { mapValues } from 'es-toolkit';

import type { ReceiptSummary, SentenceSummary, TransferAsset, TransferSummary } from './types';
import type { schemas } from '@blockscout/api-types';
import type { TxInterpretationSummary, TxInterpretationVariable } from 'src/features/tx-interpretation/common/types/api';

import { extractVariables, NATIVE_COIN_SYMBOL_VAR_NAME, parseSummaryTemplate } from 'src/features/tx-interpretation/common/utils/utils';

import type { FallbackSummaryTx } from './get-fallback-summary';
import { getFallbackSummary } from './get-fallback-summary';

const TRANSFER_ACTION_TYPE = 'Transfer';
const LEADING_ACTION_TYPE_REGEXP = /^\s*\{action_type\}\s*/;

const getActionType = ({ summary_template_variables: variables }: TxInterpretationSummary): string | null => {
  const variable = variables.action_type;
  return variable?.type === 'string' ? variable.value : null;
};

const getTransferAsset = ({ summary_template: template, summary_template_variables: variables }: TxInterpretationSummary): TransferAsset | null => {
  if (variables.token?.type === 'token') {
    return { type: 'token', token: variables.token.value };
  }

  if (extractVariables(template).includes(NATIVE_COIN_SYMBOL_VAR_NAME)) {
    return { type: 'native' };
  }

  return null;
};

interface ReceiptSummaryTx extends FallbackSummaryTx, Pick<schemas['TransactionResponse'], 'token_transfers'> {}

const isSameHash = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

// the transaction's own parties carry the names, tags and domains the interpretation leaves out
const withTxPartyData = (address: schemas['Address'], tx: FallbackSummaryTx): schemas['Address'] => {
  const parties = [ tx.from, tx.to, tx.created_contract ].filter((party): party is schemas['Address'] => Boolean(party));

  return parties.find((party) => isSameHash(party.hash, address.hash)) ?? address;
};

// a transfer made through a contract (a Safe wallet, a relayer) moves the tokens out of that contract, not out of the signer
const findTokenTransfer = (asset: TransferAsset, recipient: schemas['Address'] | null, tx: ReceiptSummaryTx): schemas['TokenTransfer'] | undefined => {
  if (asset.type !== 'token' || !recipient) {
    return;
  }

  return tx.token_transfers?.find((transfer) =>
    isSameHash(transfer.token.address_hash, asset.token.address_hash) && isSameHash(transfer.to.hash, recipient.hash),
  );
};

const getTransferSummary = (summary: TxInterpretationSummary, tx: ReceiptSummaryTx): TransferSummary | null => {
  const { amount, to_address: recipientVariable } = summary.summary_template_variables;
  const asset = getTransferAsset(summary);

  if (getActionType(summary) !== TRANSFER_ACTION_TYPE || amount?.type !== 'currency' || !amount.value || !asset) {
    return null;
  }

  const recipient = recipientVariable?.type === 'address' ? withTxPartyData(recipientVariable.value, tx) : null;
  const tokenTransfer = findTokenTransfer(asset, recipient, tx);

  return {
    type: 'transfer',
    amount: amount.value,
    asset,
    from: tokenTransfer?.from ?? tx.from,
    to: tokenTransfer?.to ?? recipient,
  };
};

const withTxParties = (variables: Record<string, TxInterpretationVariable>, tx: FallbackSummaryTx): Record<string, TxInterpretationVariable> => {
  return mapValues(variables, (variable): TxInterpretationVariable => {
    return variable.type === 'address' ? { type: 'address', value: withTxPartyData(variable.value, tx) } : variable;
  });
};

const getSentenceSummary = (summary: TxInterpretationSummary, tx: FallbackSummaryTx): SentenceSummary | null => {
  const actionType = getActionType(summary);
  const hasLeadingActionType = Boolean(actionType) && LEADING_ACTION_TYPE_REGEXP.test(summary.summary_template);
  const template = parseSummaryTemplate(hasLeadingActionType ?
    { ...summary, summary_template: summary.summary_template.replace(LEADING_ACTION_TYPE_REGEXP, '') } :
    summary,
  );

  if (!template) {
    return null;
  }

  return {
    type: 'sentence',
    actionType: hasLeadingActionType ? actionType : null,
    template,
    variables: withTxParties(summary.summary_template_variables, tx),
    from: tx.from,
    to: tx.to ?? tx.created_contract,
    connector: !tx.to && tx.created_contract ? 'created' : 'interacted with',
  };
};

export const getReceiptSummary = (
  tx: ReceiptSummaryTx,
  interpretations: ReadonlyArray<TxInterpretationSummary> | undefined,
  nativeCoinDecimals: number,
): ReceiptSummary => {
  const interpretation = interpretations?.[0];
  const interpretationSummary = interpretation && (getTransferSummary(interpretation, tx) ?? getSentenceSummary(interpretation, tx));

  return interpretationSummary || getFallbackSummary(tx, nativeCoinDecimals);
};
