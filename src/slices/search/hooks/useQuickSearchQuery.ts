// SPDX-License-Identifier: LicenseRef-Blockscout

import React from 'react';

import useApiQuery from 'src/api/hooks/useApiQuery';

import { isBech32Address, fromBech32Address } from 'src/slices/address/utils/bech32';

import multichainConfig from 'src/features/multichain/chains-config';
import useQuickSearchQueryMultichain from 'src/features/multichain/hooks/useQuickSearchQueryMultichain';

import useDebounce from 'src/shared/hooks/useDebounce';

export default function useQuickSearchQuery() {
  const [ searchTerm, setSearchTerm ] = React.useState('');

  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const isMultichain = React.useMemo(() => {
    return Boolean(multichainConfig());
  }, []);

  const mainQuery = useApiQuery('core:quick_search', {
    queryParams: { q: isBech32Address(debouncedSearchTerm) ? fromBech32Address(debouncedSearchTerm) : debouncedSearchTerm },
    queryOptions: {
      enabled: debouncedSearchTerm.trim().length > 0 && !isMultichain,
    },
  });

  const multichainQuery = useQuickSearchQueryMultichain({ searchTerm: debouncedSearchTerm, enabled: isMultichain });

  const redirectCheckQuery = useApiQuery('core:search_check_redirect', {
    // on pages with regular search bar we check redirect on every search term change
    // in order to prepend its result to suggest list since this resource is much faster than regular search
    queryParams: { q: debouncedSearchTerm },
    queryOptions: { enabled: Boolean(debouncedSearchTerm) && !isMultichain },
  });

  const query = isMultichain ? multichainQuery : mainQuery;

  return React.useMemo(() => ({
    searchTerm,
    debouncedSearchTerm,
    handleSearchTermChange: setSearchTerm,
    query,
    redirectCheckQuery,
  }), [ debouncedSearchTerm, query, redirectCheckQuery, searchTerm ]);
}
