// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import { useChainConfig } from 'src/slices/chain/useChainConfig';

import { parentChainAsEntityChain } from 'src/features/rollup/common/utils/parent-chain-entity';

import type { EntityChain } from 'src/shared/entities/resolve-entity-link';

export function useParentChainEntity(): EntityChain | undefined {
  const rollupFeature = useChainConfig().features.rollup;

  return React.useMemo(
    () => rollupFeature.isEnabled ? parentChainAsEntityChain(rollupFeature.parentChain) : undefined,
    [ rollupFeature ],
  );
}
