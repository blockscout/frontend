// SPDX-License-Identifier: LicenseRef-Blockscout

import type { BoxProps } from '@chakra-ui/react';
import { chakra } from '@chakra-ui/react';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { useChainConfig } from 'src/slices/chain/useChainConfig';

import type { Props as AssetValueProps } from 'src/shared/values/entity/AssetValue';
import NativeCoinValue from 'src/shared/values/entity/NativeCoinValue';
import TokenValue from 'src/shared/values/entity/TokenValue';

interface Props extends BoxProps, Pick<AssetValueProps, 'usdColor'> {
  loading?: boolean;
  tx: Partial<Pick<schemas['TransactionResponse'], 'fee' | 'celo' | 'stability_fee' | 'exchange_rate' | 'historic_exchange_rate'>>;
  hasExchangeRateToggle?: boolean;
  accuracy?: number;
  accuracyUsd?: number;
  noTooltip?: boolean;
  noSymbol?: boolean;
  noUsd?: boolean;
  layout?: 'horizontal' | 'vertical';
}

const TxFee = ({ tx, accuracy, accuracyUsd, loading, noSymbol: noSymbolProp, noUsd, noTooltip, hasExchangeRateToggle, ...rest }: Props) => {
  const chainConfig = useChainConfig();

  if ('celo' in tx && tx.celo?.gas_token) {
    return (
      <TokenValue
        amount={ tx.fee?.value || '0' }
        token={ tx.celo.gas_token }
        accuracy={ accuracy }
        accuracyUsd={ accuracyUsd }
        loading={ loading }
        { ...rest }
      />
    );
  }

  if ('stability_fee' in tx && tx.stability_fee) {
    return (
      <TokenValue
        amount={ tx.stability_fee.total_fee }
        token={ tx.stability_fee.token }
        accuracy={ accuracy }
        accuracyUsd={ accuracyUsd }
        loading={ loading }
        { ...rest }
      />
    );
  }

  const noSymbol = noSymbolProp || chainConfig.slices.tx.hiddenFields?.fee_currency;
  const exchangeRate = 'exchange_rate' in tx ? tx.exchange_rate : null;
  const historicalExchangeRate = 'historic_exchange_rate' in tx ? tx.historic_exchange_rate : null;

  return (
    <NativeCoinValue
      amount={ tx.fee?.value || '0' }
      noSymbol={ noSymbol }
      exchangeRate={ noUsd ? null : exchangeRate }
      historicalExchangeRate={ noUsd ? null : historicalExchangeRate }
      hasExchangeRateToggle={ hasExchangeRateToggle }
      accuracy={ accuracy }
      accuracyUsd={ accuracyUsd }
      loading={ loading }
      noTooltip={ noTooltip }
      flexWrap="wrap"
      { ...rest }
    />
  );
};

export default React.memo(chakra(TxFee));
