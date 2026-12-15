// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection } from '@chakra-ui/react';
import React from 'react';

import type * as bens from '@blockscout/bens-types';
import type { EnsDomainEventsSorting } from 'src/features/name-services/domains/types/api';

import ActionBar from 'src/shell/page/action-bar/ActionBar';

import { ENS_DOMAIN_EVENT } from 'src/features/name-services/domains/stubs';

import config from 'src/config';
import DataList from 'src/shared/lists/DataList';
import Pagination from 'src/shared/pagination/Pagination';
import useApiPaginatedQuery from 'src/shared/pagination/useApiPaginatedQuery';
import { generateListStub } from 'src/shared/pagination/utils';
import getQueryParamString from 'src/shared/router/get-query-param-string';
import { useRouter } from 'src/shared/router/useRouter';
import getSortParamsFromValue from 'src/shared/sort/get-sort-params-from-value';
import getSortValueFromQuery from 'src/shared/sort/get-sort-value-from-query';
import Sort from 'src/shared/sort/Sort';

import { TableContainerScrollable } from 'src/toolkit/chakra/table';

import NameDomainHistoryTable from './NameDomainHistoryTable';
import { getNextSortValue, SORT_OPTIONS, type Sort as SortValue, type SortField } from './utils';

const feature = config.features.nameServices;
const availableProtocols = feature.isEnabled && feature.ens.isEnabled ? feature.ens.protocols : [];

const sortCollection = createListCollection({
  items: SORT_OPTIONS,
});

interface Props {
  domain: bens.DetailedDomain | undefined;
}

const NameDomainHistory = ({ domain }: Props) => {
  const router = useRouter();
  const domainName = getQueryParamString(router.query.name);
  const protocolId = getQueryParamString(router.query.protocol_id) || availableProtocols[0];

  const { data, isError, isInitialLoading, isTransitioning, sorting, onSortingChange, pagination } = useApiPaginatedQuery({
    resourceName: 'bens:domain_events',
    pathParams: { name: domainName },
    queryParams: {
      protocol_id: protocolId,
    },
    options: {
      placeholderData: generateListStub<'bens:domain_events'>(ENS_DOMAIN_EVENT, 4, { next_page_params: undefined }),
    },
  });

  const sort = getSortValueFromQuery<SortValue>({ ...sorting }, SORT_OPTIONS) ?? 'default';

  const handleSortChange = React.useCallback((nextValue: SortValue) => {
    onSortingChange(getSortParamsFromValue<SortValue, EnsDomainEventsSorting['sort'], EnsDomainEventsSorting['order']>(nextValue));
  }, [ onSortingChange ]);

  const handleSortToggle = React.useCallback((field: SortField) => {
    if (isInitialLoading || !field) {
      return;
    }

    handleSortChange(getNextSortValue(field)(sort));
  }, [ isInitialLoading, handleSortChange, sort ]);

  const handleSortValueChange = React.useCallback(({ value }: { value: Array<string> }) => {
    handleSortChange(value[0] as SortValue);
  }, [ handleSortChange ]);

  const content = data?.items ? (
    <TableContainerScrollable>
      <NameDomainHistoryTable
        items={ data.items }
        domain={ domain }
        isLoading={ isInitialLoading }
        sort={ sort }
        onSortToggle={ handleSortToggle }
        hasActionBar={ pagination.isVisible }
      />
    </TableContainerScrollable>
  ) : null;

  const actionBar = (
    <ActionBar mt={ -6 } display={{ base: 'flex', lg: pagination.isVisible ? 'flex' : 'none' }}>
      <Sort
        name="name_domain_history_sorting"
        defaultValue={ [ sort ] }
        collection={ sortCollection }
        onValueChange={ handleSortValueChange }
        isLoading={ isInitialLoading }
        hideFrom="lg"
      />
      <Pagination { ...pagination } ml="auto"/>
    </ActionBar>
  );

  return (
    <DataList
      isError={ isError }
      itemsNum={ data?.items.length }
      emptyText="There are no events for this domain."
      actionBar={ actionBar }
      isTransitioning={ isTransitioning }
    >
      { content }
    </DataList>
  );
};

export default React.memo(NameDomainHistory);
