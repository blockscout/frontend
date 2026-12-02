// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import { useChainConfig } from 'src/slices/chain/useChainConfig';

import BatchEntityL2 from 'src/features/rollup/common/components/BatchEntityL2';

import * as DetailedInfo from 'src/shared/detailed-info/DetailedInfo';

import { Skeleton } from 'src/toolkit/chakra/skeleton';

interface Props {
  data: Pick<schemas['TransactionResponse'], 'zksync'>;
  isLoading: boolean;
}

const TxDetailsZkSyncBatch = ({ data, isLoading }: Props) => {
  const chainConfig = useChainConfig();

  if (!data.zksync || chainConfig.slices.tx.hiddenFields?.batch) {
    return null;
  }

  return (
    <>
      <DetailedInfo.ItemLabel
        hint="Batch number"
        isLoading={ isLoading }
      >
        Batch
      </DetailedInfo.ItemLabel>
      <DetailedInfo.ItemValue>
        { data.zksync.batch_number ? (
          <BatchEntityL2
            isLoading={ isLoading }
            number={ data.zksync.batch_number }
          />
        ) : <Skeleton loading={ isLoading }>Pending</Skeleton> }
      </DetailedInfo.ItemValue>
    </>
  );
};

export default React.memo(TxDetailsZkSyncBatch);
