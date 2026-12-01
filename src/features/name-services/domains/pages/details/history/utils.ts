// SPDX-License-Identifier: LicenseRef-Blockscout

import type { EnsDomainEventsSorting } from 'src/features/name-services/domains/types/api';

import getNextSortValueShared from 'src/shared/sort/get-next-sort-value';

import type { SelectOption } from 'src/toolkit/chakra/select';

export type SortField = EnsDomainEventsSorting['sort'];
export type Sort = `${ EnsDomainEventsSorting['sort'] }-${ EnsDomainEventsSorting['order'] }` | 'default';

export const SORT_OPTIONS: Array<SelectOption<Sort>> = [
  { label: 'Default', value: 'default' },
  { label: 'Timestamp descending', value: 'timestamp-DESC' },
  { label: 'Timestamp ascending', value: 'timestamp-ASC' },
];

const SORT_SEQUENCE: Record<SortField, Array<Sort>> = {
  timestamp: [ 'timestamp-DESC', 'timestamp-ASC', 'default' ],
};

export const getNextSortValue = (getNextSortValueShared<SortField, Sort>).bind(undefined, SORT_SEQUENCE);
