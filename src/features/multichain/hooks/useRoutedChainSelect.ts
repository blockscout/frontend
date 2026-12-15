// SPDX-License-Identifier: LicenseRef-Blockscout

import { pickBy } from 'es-toolkit';
import React from 'react';

import getChainValueFromQuery from 'src/features/multichain/utils/get-chain-value-from-query';

import { useRouter } from 'src/shared/router/useRouter';

interface Props {
  persistedParams?: Array<string>;
  isLoading?: boolean;
  chainIds?: Array<string>;
  withAllOption?: boolean;
}

export default function useRoutedChainSelect(props?: Props) {
  const router = useRouter();
  const chainIdFromQuery = getChainValueFromQuery(router.query, props?.chainIds, props?.withAllOption);

  const [ value, setValue ] = React.useState<Array<string> | undefined>(
    props?.isLoading ? undefined : [ chainIdFromQuery ].filter(Boolean),
  );

  React.useEffect(() => {
    if (!props?.isLoading) {
      setValue([ chainIdFromQuery ].filter(Boolean));
    }
  }, [ props?.isLoading, chainIdFromQuery ]);

  const onValueChange = React.useCallback(({ value }: { value: Array<string> }) => {
    setValue(value);

    const nextQuery = props?.persistedParams ?
      props.persistedParams.reduce((acc, param) => ({ ...acc, [param]: router.query[param] || undefined }), {}) :
      router.query;

    router.push({
      pathname: router.pathname,
      query: pickBy({
        ...nextQuery,
        chain_id: value[0],
      }, (value) => value !== undefined),
    });

  }, [ props?.persistedParams, router ]);

  return React.useMemo(() => ({
    value,
    onValueChange,
  }), [ value, onValueChange ]);
}
