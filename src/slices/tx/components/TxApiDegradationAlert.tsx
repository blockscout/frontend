// SPDX-License-Identifier: LicenseRef-Blockscout

import { chakra } from '@chakra-ui/react';
import React from 'react';

import type { TxQuery } from 'src/slices/tx/hooks/useTxQuery';

import ApiDegradationAlert from 'src/shared/api-degradation/ApiDegradationAlert';

interface Props {
  txQuery: TxQuery;
  className?: string;
}

const TxApiDegradationAlert = ({ txQuery, className }: Props) => {
  // on a 404 the API is not degraded, the transaction just is not indexed yet
  if (txQuery.apiError?.status === 404) {
    return null;
  }

  return <ApiDegradationAlert isLoading={ txQuery.isPlaceholderData } className={ className }/>;
};

export default React.memo(chakra(TxApiDegradationAlert));
