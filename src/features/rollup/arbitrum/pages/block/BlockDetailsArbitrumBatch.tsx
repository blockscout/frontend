// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import type { schemas } from '@blockscout/api-types';

import BlockEntity from 'src/slices/block/components/entity/BlockEntity';
import { useChainConfig } from 'src/slices/chain/useChainConfig';

import BatchEntityL2 from 'src/features/rollup/common/components/BatchEntityL2';
import { useParentChainEntity } from 'src/features/rollup/common/hooks/useParentChainEntity';
import { layerLabels } from 'src/features/rollup/common/utils/layer';

import * as DetailedInfo from 'src/shared/detailed-info/DetailedInfo';

import { Skeleton } from 'src/toolkit/chakra/skeleton';

interface Props {
  data: Pick<schemas['BlockResponse'], 'arbitrum'>;
  isLoading: boolean;
}

const BlockDetailsArbitrumBatch = ({ data, isLoading }: Props) => {
  const chainConfig = useChainConfig();
  const rollupFeature = chainConfig.features.rollup;
  const isArbitrum = rollupFeature.isEnabled && rollupFeature.type === 'arbitrum';
  const parentChain = useParentChainEntity();

  if (!isArbitrum || !data.arbitrum) {
    return null;
  }

  return (
    <>
      { typeof data.arbitrum.l1_block_number === 'number' && (
        <>
          <DetailedInfo.ItemLabel
            hint={ `The most recent ${ layerLabels.parent } block height as of this ${ layerLabels.current } block` }
            isLoading={ isLoading }
          >
            { layerLabels.parent } block height
          </DetailedInfo.ItemLabel>
          <DetailedInfo.ItemValue>
            <BlockEntity isLoading={ isLoading } number={ data.arbitrum.l1_block_number } chain={ parentChain }/>
          </DetailedInfo.ItemValue>
        </>
      ) }

      { !chainConfig.slices.block.hiddenFields?.batch && (
        <>
          <DetailedInfo.ItemLabel
            hint="Batch number"
            isLoading={ isLoading }
          >
            Batch
          </DetailedInfo.ItemLabel>
          <DetailedInfo.ItemValue>
            { data.arbitrum.batch_number ?
              <BatchEntityL2 isLoading={ isLoading } number={ data.arbitrum.batch_number }/> :
              <Skeleton loading={ isLoading }>Pending</Skeleton> }
          </DetailedInfo.ItemValue>
        </>
      ) }
    </>
  );
};

export default React.memo(BlockDetailsArbitrumBatch);
