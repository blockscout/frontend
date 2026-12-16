// SPDX-License-Identifier: LicenseRef-Blockscout

import BigNumber from 'bignumber.js';
import React from 'react';

import useApiQuery from 'src/api/hooks/useApiQuery';

import { useCurrencyUnits } from 'src/slices/chain/useCurrencyUnits';

import config from 'src/config';
import { useChartsConfig } from 'src/shared/stats/line-chart-config';
import { useChartFileNamePostfix } from 'src/shared/stats/useChartFileNamePostfix';

import { LineChartWidget } from 'src/toolkit/components/charts/line/LineChartWidget';

interface Props {
  addressHash: string;
}

const AddressCoinBalanceChart = ({ addressHash }: Props) => {
  const currencyUnits = useCurrencyUnits();
  const { data, isPending, isError } = useApiQuery('core:address_coin_balance_chart', {
    pathParams: { hash: addressHash },
  });
  const chartsConfig = useChartsConfig();
  const fileNamePostfix = useChartFileNamePostfix();

  const charts = React.useMemo(() => {
    if (!data) {
      return [];
    }

    return [
      {
        id: 'balance',
        name: 'Value',
        items: data.items?.map(({ date, value }) => ({
          date: new Date(date),
          value: BigNumber(value).div(10 ** config.chain.currency.decimals).toNumber(),
        })) || [],
        charts: chartsConfig,
        units: currencyUnits.ether,
      },
    ];
  }, [ chartsConfig, data, currencyUnits.ether ]);

  return (
    <LineChartWidget
      isError={ isError }
      title="Balances"
      fileNamePostfix={ fileNamePostfix }
      charts={ charts }
      isLoading={ isPending }
      h="300px"
      emptyText={ data?.days ? `Insufficient data for the past ${ data.days } days` : undefined }
      noEmptyStateIcon
    />
  );
};

export default React.memo(AddressCoinBalanceChart);
