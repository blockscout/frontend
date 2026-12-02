// SPDX-License-Identifier: LicenseRef-Blockscout

import { Box, Flex, VStack, Separator, HStack, chakra } from '@chakra-ui/react';
import BigNumber from 'bignumber.js';
import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { useChainConfig } from 'src/slices/chain/useChainConfig';
import { useCurrencyUnits } from 'src/slices/chain/useCurrencyUnits';
import TxFee from 'src/slices/tx/components/TxFee';
import TxStatus from 'src/slices/tx/components/TxStatus';

import BlobEntity from 'src/features/data-availability/components/entity/BlobEntity';
import { useMultichainContext } from 'src/features/multichain/context';

import * as analytics from 'src/shared/analytics';
import { route } from 'src/shared/router/routes';
import TextSeparator from 'src/shared/texts/TextSeparator';
import NativeCoinValue from 'src/shared/values/entity/NativeCoinValue';
import Utilization from 'src/shared/values/utilization/Utilization';
import SpriteIcon from 'src/sprite/SpriteIcon';

import { Link } from 'src/toolkit/chakra/link';
import { Skeleton } from 'src/toolkit/chakra/skeleton';

const TxAdditionalInfoContent = ({ tx, isLoading }: { tx: schemas['Transaction'] | schemas['TransactionResponse']; isLoading?: boolean }) => {
  const multichainContext = useMultichainContext();
  const currencyUnits = useCurrencyUnits();
  const chainConfig = useChainConfig();

  const handleReceiptClick = React.useCallback(() => {
    analytics.logEvent(analytics.EventTypes.BUTTON_CLICK, { Content: 'Receipt', Source: 'Additional info' });
  }, []);

  const sectionTitleProps = {
    color: 'text.secondary',
    fontWeight: 600,
    marginBottom: 1,
  };

  return (
    <>
      <TxStatus
        status={ tx.status }
        errorText={ tx.status === 'error' ? tx.result : undefined }
        mb={ 3 }
        isLoading={ isLoading }
      />
      <VStack
        alignItems="stretch"
        separator={ <Separator orientation="horizontal"/> }
        gap={ 3 }
      >
        { tx.blob_versioned_hashes && tx.blob_versioned_hashes.length > 0 && (
          <Box>
            <VStack alignItems="stretch" gap={ 1 }>
              <Flex alignItems="center" justifyContent="space-between">
                <Skeleton loading={ isLoading } { ...sectionTitleProps }>Blobs: { tx.blob_versioned_hashes.length }</Skeleton>
                { tx.blob_versioned_hashes.length > 3 && (
                  <Link
                    href={ route({ pathname: '/tx/[hash]', query: { hash: tx.hash, tab: 'blobs' } }) }
                    loading={ isLoading }
                    variant="secondary"
                  >
                    view all
                  </Link>
                ) }
              </Flex>
              <VStack alignItems="stretch" gap={ 1 }>
                { tx.blob_versioned_hashes.slice(0, 3).map((hash, index) => (
                  <Flex key={ hash } columnGap={ 2 } py={ 0.5 } w="full">
                    <Skeleton loading={ isLoading } fontWeight={ 500 }>{ index + 1 }</Skeleton>
                    <BlobEntity hash={ hash } noIcon isLoading={ isLoading }/>
                  </Flex>
                )) }
              </VStack>
            </VStack>
          </Box>
        ) }

        <VStack alignItems="stretch" gap={ 1 }>
          <Skeleton loading={ isLoading } { ...sectionTitleProps }>
            <span>Value</span>
          </Skeleton>
          <NativeCoinValue
            amount={ tx.value }
            exchangeRate={ tx.exchange_rate }
            historicalExchangeRate={ tx.historic_exchange_rate }
            noTooltip
            loading={ isLoading }
          />
        </VStack>

        { !chainConfig.slices.tx.hiddenFields?.tx_fee && (tx.stability_fee !== undefined || tx.fee.value !== null) && (
          <VStack alignItems="stretch" gap={ 1 }>
            <Skeleton loading={ isLoading } { ...sectionTitleProps }>
              <span>Transaction fee</span>
            </Skeleton>
            <TxFee tx={ tx } rowGap={ 0 } noTooltip loading={ isLoading }/>
          </VStack>
        ) }

        { tx.gas_used !== null && (
          <VStack alignItems="stretch" gap={ 1 }>
            <Skeleton loading={ isLoading } { ...sectionTitleProps }>
              <span>Gas limit & usage by transaction</span>
            </Skeleton>
            <Flex>
              <Skeleton loading={ isLoading }>{ BigNumber(tx.gas_used).toFormat() }</Skeleton>
              <TextSeparator/>
              <Skeleton loading={ isLoading }>{ BigNumber(tx.gas_limit).toFormat() }</Skeleton>
              <Utilization ml={ 4 } value={ Number(BigNumber(tx.gas_used).dividedBy(BigNumber(tx.gas_limit)).toFixed(2)) } isLoading={ isLoading }/>
            </Flex>
          </VStack>
        ) }

        { !chainConfig.slices.tx.hiddenFields?.gas_fees &&
          (tx.base_fee_per_gas !== null || tx.max_fee_per_gas !== null || tx.max_priority_fee_per_gas !== null) && (
          <VStack alignItems="stretch" gap={ 1 }>
            <Skeleton loading={ isLoading } { ...sectionTitleProps }>
              <span>Gas fees ({ currencyUnits.gwei })</span>
            </Skeleton>
            <VStack gap={ 0 } alignItems="flex-start">
              { tx.base_fee_per_gas !== null && (
                <HStack gap={ 1 }>
                  <Skeleton loading={ isLoading }><span>Base:</span></Skeleton>
                  <NativeCoinValue
                    amount={ tx.base_fee_per_gas }
                    units="gwei"
                    unitsTooltip="wei"
                    noSymbol
                    fontWeight="700"
                    loading={ isLoading }
                  />
                </HStack>
              ) }
              { tx.max_fee_per_gas !== null && (
                <HStack gap={ 1 }>
                  <Skeleton loading={ isLoading }><span>Max:</span></Skeleton>
                  <NativeCoinValue
                    amount={ tx.max_fee_per_gas }
                    units="gwei"
                    unitsTooltip="wei"
                    noSymbol
                    fontWeight="700"
                    loading={ isLoading }
                  />
                </HStack>
              ) }
              { tx.max_priority_fee_per_gas !== null && (
                <HStack gap={ 1 }>
                  <Skeleton loading={ isLoading }><span>Max priority:</span></Skeleton>
                  <NativeCoinValue
                    amount={ tx.max_priority_fee_per_gas }
                    units="gwei"
                    unitsTooltip="wei"
                    noSymbol
                    fontWeight="700"
                    loading={ isLoading }
                  />
                </HStack>
              ) }
            </VStack>
          </VStack>
        ) }
        { !(tx.blob_versioned_hashes && tx.blob_versioned_hashes.length > 0) && (
          <VStack alignItems="stretch" gap={ 1 }>
            <Skeleton loading={ isLoading } { ...sectionTitleProps }>
              <span>Others</span>
            </Skeleton>
            <VStack alignItems="flex-start" gap={ 0 }>
              <Skeleton loading={ isLoading } display="flex" alignItems="center" gap={ 1 }>
                <span>Txn type: </span>
                <chakra.span fontWeight="700">{ tx.type }</chakra.span>
                { tx.type === 2 && <chakra.span color="text.secondary"><span>(EIP-1559)</span></chakra.span> }
              </Skeleton>
              <Skeleton loading={ isLoading } display="flex" alignItems="center" gap={ 1 }>
                <span>Nonce:</span>
                <chakra.span fontWeight="700">{ tx.nonce }</chakra.span>
              </Skeleton>
              <Skeleton loading={ isLoading } display="flex" alignItems="center" gap={ 1 }>
                <span>Position:</span>
                <chakra.span fontWeight="700">{ tx.position }</chakra.span>
              </Skeleton>
            </VStack>
          </VStack>
        ) }
        <Flex alignItems="center" justifyContent="space-between" columnGap={ 3 } mt={ 1 }>
          <Link
            href={ route({ pathname: '/tx/[hash]', query: { hash: tx.hash } }, multichainContext) }
            loading={ isLoading }
          >
            More details
          </Link>
          <Link
            href={ route({ pathname: '/tx/[hash]/receipt', query: { hash: tx.hash } }, multichainContext) }
            target="_blank"
            variant="secondary"
            columnGap={ 2 }
            loading={ isLoading }
            onClick={ handleReceiptClick }
          >
            <SpriteIcon name="receipt" boxSize={ 5 }/>
            <span>Receipt</span>
          </Link>
        </Flex>
      </VStack>
    </>
  );
};

export default React.memo(TxAdditionalInfoContent);
