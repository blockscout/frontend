// SPDX-License-Identifier: LicenseRef-Blockscout

import type { NextPage } from 'next';
import React from 'react';

import PageNextJs from 'src/server/PageNextJs';

import CrossChainUsers from 'src/features/cross-chain-txs/pages/cross-chain-users/CrossChainUsers';

const Page: NextPage = () => {
  return (
    <PageNextJs pathname="/cross-chain-users">
      <CrossChainUsers/>
    </PageNextJs>
  );
};

export default Page;

export { crossChainTxs as getServerSideProps } from 'src/server/getServerSideProps/main';
