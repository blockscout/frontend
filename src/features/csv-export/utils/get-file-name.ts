// SPDX-License-Identifier: LicenseRef-Blockscout

import type { CsvExportType } from '../types/client';

import type config from 'src/config';
import dayjs from 'src/shared/date-and-time/dayjs';

import getPrefixByFilter from './get-prefix-by-filter';

// filename-safe: no colons or dots, unlike the absolute ISO strings stored in the params
const PERIOD_FILE_NAME_FORMAT = 'YYYY-MM-DD-HH-mm';

interface Params {
  type: CsvExportType;
  params: Record<string, string>;
  chainConfig?: typeof config;
  isLocalTime: boolean;
}

function getPeriodText(params: Record<string, string>, isLocalTime: boolean): string {
  if (!params.from_period || !params.to_period) {
    return '';
  }

  const formatPeriod = (isoString: string) =>
    (isLocalTime ? dayjs(isoString) : dayjs(isoString).utc()).format(PERIOD_FILE_NAME_FORMAT);

  return `from_${ formatPeriod(params.from_period) }_to_${ formatPeriod(params.to_period) }${ isLocalTime ? '' : '_UTC' }`;
}

export default function getFileName({ type, params, chainConfig, isLocalTime }: Params): string {
  const chainText = chainConfig?.chain.name ? `${ chainConfig.chain.name.replace(' ', '_').toLowerCase() }` : '';

  switch (type) {
    case 'token_transfers':
      return [
        chainText,
        'token_transfers',
        params.hash,
        getPeriodText(params, isLocalTime),
      ].filter(Boolean).join('_') + '.csv';

    case 'token_holders':
      return [
        chainText,
        'token_holders',
        params.hash,
      ].filter(Boolean).join('_') + '.csv';

    case 'address_txs':
    case 'address_internal_txs':
    case 'address_token_transfers':
    case 'address_logs':
    case 'address_epoch_rewards':
      return [
        chainText,
        getPrefixByFilter(params?.filter_type, params?.filter_value),
        type,
        params.hash,
        getPeriodText(params, isLocalTime),
      ].filter(Boolean).join('_') + '.csv';

    case 'advanced_filters':
      return [
        chainText,
        'filtered_txs',
        dayjs().format('YYYY-MM-DD-HH-mm-ss'),
      ].filter(Boolean).join('_') + '.csv';
  }
}
