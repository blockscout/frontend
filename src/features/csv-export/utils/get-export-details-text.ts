// SPDX-License-Identifier: LicenseRef-Blockscout

import { upperFirst } from 'es-toolkit';

import dayjs from 'src/shared/date-and-time/dayjs';

import { DATE_PICKER_DATE_TIME_FORMAT } from 'src/toolkit/chakra/date-picker';
import { shortenString } from 'src/toolkit/utils/texts';

import getPrefixByFilter from './get-prefix-by-filter';
import type { StorageItem } from './storage';

function getPeriodText(params: StorageItem['params']): string | undefined {
  if (!params.from_period || !params.to_period) {
    return;
  }

  // render the submitted period in the same zone (and matching format) the dialog showed — legacy
  // items predating the toggle carry no flag and fall back to local time
  const isLocalTime = params.is_local_time !== 'false';
  const formatPeriod = (value: string) => {
    const formatted = isLocalTime ? dayjs(value).format(DATE_PICKER_DATE_TIME_FORMAT) : dayjs(value).utc().format(DATE_PICKER_DATE_TIME_FORMAT);
    return isLocalTime ? formatted : `${ formatted } UTC`;
  };

  return `from ${ formatPeriod(params.from_period) } to ${ formatPeriod(params.to_period) }`;
}

export default function getExportDetailsText(data: Pick<StorageItem, 'type' | 'params'>, chainName: string | undefined): string | undefined {
  const chainText = chainName ? `on ${ chainName }` : undefined;
  const periodText = getPeriodText(data.params);

  if (data.type === 'token_holders') {
    return [
      'Token holders for token',
      data.params.token_name,
      chainText,
      periodText,
    ].filter(Boolean).join(' ');
  }

  if (data.type === 'token_transfers') {
    return [
      'Token transfers for token',
      data.params.token_name,
      chainText,
      periodText,
    ].filter(Boolean).join(' ');
  }

  if (data.type.startsWith('address_')) {
    const entityPrefix = getPrefixByFilter(data.params?.filter_type, data.params?.filter_value);

    return upperFirst([
      entityPrefix,
      data.type.replace('address_', '').replace('_', ' '),
      'for',
      shortenString(data.params.hash),
      chainText,
      periodText,
    ].filter(Boolean).join(' '));
  }

  // Stryker disable next-line ConditionalExpression: every other CsvExportType has returned above, so only advanced_filters reaches here
  if (data.type === 'advanced_filters') {
    const dateText = data.params.created_at ? `at ${ dayjs(data.params.created_at).format('lll') }` : undefined;
    return [
      'Filtered txs',
      chainText,
      dateText,
    ].filter(Boolean).join(' ');
  }
}
