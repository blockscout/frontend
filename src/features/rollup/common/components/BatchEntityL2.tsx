// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import * as BlockEntity from 'src/slices/block/components/entity/BlockEntity';
import { useChainConfig } from 'src/slices/chain/useChainConfig';

import { useMultichainContext } from 'src/features/multichain/context';

import { route } from 'src/shared/router/routes';

const BatchEntityL2 = (props: BlockEntity.EntityProps) => {
  const multichainChain = useMultichainContext()?.chain;
  const rollupFeature = useChainConfig().features.rollup;

  if (!rollupFeature.isEnabled) {
    return null;
  }

  // a multichain view has no batch page, so the link leads to the chain's own explorer
  const defaultHref = route(
    { pathname: '/batches/[number]', query: { number: props.number.toString() } },
    { chain: multichainChain, external: true },
  );

  return (
    <BlockEntity.default
      { ...props }
      href={ props.href ?? defaultHref }
      link={ multichainChain ? { external: true, ...props.link } : props.link }
      icon={{ name: 'txn_batches' }}
    />
  );
};

export default BatchEntityL2;
