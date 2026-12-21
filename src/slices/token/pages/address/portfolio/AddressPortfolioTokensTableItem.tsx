// SPDX-License-Identifier: LicenseRef-Blockscout

import { Flex, VStack } from '@chakra-ui/react';
import { BigNumber } from 'bignumber.js';
import React from 'react';

import type { AddressFungibleTokensItem } from 'src/slices/token/pages/address/types';
import { getTokenTypeName, isConfidentialTokenType } from 'src/slices/token/utils/token-types';

import AddressEntity from 'src/slices/address/components/entity/AddressEntity';
import TokenEntity from 'src/slices/token/components/entity/TokenEntity';
import NativeTokenTag from 'src/slices/token/components/NativeTokenTag';
import TokenMultiplierTag from 'src/slices/token/components/ui-multiplier/TokenMultiplierTag';
import { getUiMultiplier } from 'src/slices/token/utils/ui-multiplier';

import TokenAddToWallet from 'src/features/web3-wallet/components/TokenAddToWallet';

import config from 'src/config';
import { hasChainPages, isClusterChainConfig } from 'src/shared/external-chains/cluster-chain-info';
import calculateUsdValue from 'src/shared/values/entity/calculateUsdValue';
import ConfidentialValue from 'src/shared/values/entity/ConfidentialValue';
import SimpleValue from 'src/shared/values/entity/SimpleValue';
import { DEFAULT_ACCURACY_USD } from 'src/shared/values/entity/utils';

import { TableCell, TableRow } from 'src/toolkit/chakra/table';
import { Tag } from 'src/toolkit/chakra/tag';

import { getTokenChain } from './utils';

interface Props {
  data: AddressFungibleTokensItem;
  isLoading: boolean;
  hasAddToWallet?: boolean;
}

const AddressPortfolioTokensTableItem = ({ data, isLoading, hasAddToWallet }: Props) => {

  const chainInfo = React.useMemo(() => getTokenChain(data), [ data ]);

  const chainConfig = isClusterChainConfig(chainInfo) ? chainInfo.app_config : undefined;
  const isChainWithPages = hasChainPages(chainInfo);

  const multiplier = getUiMultiplier(data.token, chainConfig);

  const {
    valueBn: tokenQuantity,
    rawValueBn: tokenRawQuantity,
    usdBn: tokenValue,
  } = calculateUsdValue({ amount: data.value, exchangeRate: data.token.exchange_rate, decimals: data.token.decimals, multiplier });

  const nativeTokenAddress = isChainWithPages ? (chainConfig ?? config).slices.address.nativeTokenAddress : undefined;
  const isNativeToken = nativeTokenAddress && data.token.address_hash.toLowerCase() === nativeTokenAddress.toLowerCase();

  const addressEntity = (
    <AddressEntity
      address={{ hash: data.token.address_hash }}
      chain={ chainInfo }
      isLoading={ isLoading }
      noIcon
      link={{ variant: 'secondary' }}
    />
  );

  return (
    <TableRow className="group">
      <TableCell>
        <VStack alignItems="flex-start" rowGap={ 2.5 }>
          <TokenEntity
            token={ data.token }
            chain={ chainInfo }
            isLoading={ isLoading }
            noCopy
            jointSymbol
            fontWeight="700"
            width="auto"
            noLink={ data.token.type === 'NATIVE' }
          />
          { data.token.type !== 'NATIVE' && (hasAddToWallet && isChainWithPages ? (
            <Flex columnGap={ 2 } alignItems="center">
              { addressEntity }
              <TokenAddToWallet
                token={ data.token }
                isLoading={ isLoading }
                iconSize={ 5 }
                opacity={ 0 }
                _groupHover={{ opacity: 1 }}
                chainConfig={ chainConfig }
              />
            </Flex>
          ) : addressEntity) }
          { isNativeToken ?
            <NativeTokenTag chainConfig={ chainConfig }/> :
            <Tag loading={ isLoading }>{ getTokenTypeName(data.token.type, chainConfig) }</Tag> }
        </VStack>
      </TableCell>
      <TableCell isNumeric>
        { data.token.exchange_rate ? (
          <SimpleValue
            value={ BigNumber(data.token.exchange_rate) }
            prefix="$"
            loading={ isLoading }
            color={ isNativeToken ? 'text.secondary' : undefined }
          />
        ) : null }
      </TableCell>
      <TableCell isNumeric>
        { isConfidentialTokenType(data.token.type) ? (
          <ConfidentialValue loading={ isLoading }/>
        ) : (
          <SimpleValue
            value={ tokenQuantity }
            rawValue={ tokenRawQuantity }
            multiplier={ multiplier }
            startElement={ multiplier && <TokenMultiplierTag multiplier={ multiplier } loading={ isLoading } mr={ 2 }/> }
            loading={ isLoading }
            color={ isNativeToken ? 'text.secondary' : undefined }
          />
        ) }
      </TableCell>
      <TableCell isNumeric>
        { data.token.exchange_rate && (
          isConfidentialTokenType(data.token.type) ? (
            <ConfidentialValue loading={ isLoading }/>
          ) : (
            <SimpleValue
              value={ tokenValue }
              prefix="$"
              loading={ isLoading }
              accuracy={ DEFAULT_ACCURACY_USD }
              color={ isNativeToken ? 'text.secondary' : undefined }
            />
          )) }
      </TableCell>
    </TableRow>
  );
};

export default React.memo(AddressPortfolioTokensTableItem);
