// SPDX-License-Identifier: LicenseRef-Blockscout

import { createListCollection, Flex } from '@chakra-ui/react';
import React from 'react';

import type { StatsIntervalIds } from '../../types/client';
import type { LineChartInfo } from '@blockscout/stats-types';
import type { LineChartItem } from 'src/toolkit/components/charts/line/types';
import { CHART_RESOLUTION_LABELS, type ChartResolution } from 'src/toolkit/components/charts/types';

import ChainSelect from 'src/features/multichain/components/ChainSelect';
import { useMultichainContext } from 'src/features/multichain/context';
import useRoutedChainSelect from 'src/features/multichain/hooks/useRoutedChainSelect';

import * as analytics from 'src/shared/analytics';
import { useChartsConfig } from 'src/shared/stats/line-chart-config';
import { useChartFileNamePostfix } from 'src/shared/stats/useChartFileNamePostfix';

import type { OnValueChangeHandler, SelectOption } from 'src/toolkit/chakra/select';
import { Select } from 'src/toolkit/chakra/select';
import { Skeleton } from 'src/toolkit/chakra/skeleton';
import { ChartResetZoomButton } from 'src/toolkit/components/charts/components/ChartResetZoomButton';
import { LineChartContent } from 'src/toolkit/components/charts/line/LineChartContent';
import LineChartMenu from 'src/toolkit/components/charts/line/parts/LineChartMenu';
import { useLineChartZoom } from 'src/toolkit/components/charts/line/utils/useLineChartZoom';

import ChartIntervalSelect from '../../components/ChartIntervalSelect';
import { DEFAULT_RESOLUTION } from '../../utils/resolution';

interface Props {
  id: string;
  info?: LineChartInfo;
  data?: Array<LineChartItem>;
  isLoading: boolean;
  isError: boolean;
  isInitialLoading: boolean;
  interval: StatsIntervalIds;
  resolution: ChartResolution;
  onIntervalChange: (interval: StatsIntervalIds) => void;
  onResolutionChange: OnValueChangeHandler;
}

const ChainStatsDetailsLineChart = ({
  id,
  info,
  data,
  isLoading,
  isError,
  isInitialLoading,
  interval,
  resolution,
  onIntervalChange,
  onResolutionChange,
}: Props) => {

  const ref = React.useRef<HTMLDivElement>(null);

  const chartsConfig = useChartsConfig();
  const chainSelect = useRoutedChainSelect();
  const multichainContext = useMultichainContext();
  const fileNamePostfix = useChartFileNamePostfix();

  const { zoomRange, handleZoom, handleZoomReset: onZoomReset } = useLineChartZoom();

  const handleZoomReset = React.useCallback(() => {
    onZoomReset();
    onResolutionChange({ value: [ DEFAULT_RESOLUTION ] });
  }, [ onZoomReset, onResolutionChange ]);

  const handleShare = React.useCallback(async() => {
    analytics.logEvent(analytics.EventTypes.PAGE_WIDGET, { Type: 'Share chart', Info: id });
  }, [ id ]);

  const resolutionCollection = React.useMemo(() => {
    const resolutions = info?.resolutions || [];
    const items = CHART_RESOLUTION_LABELS
      .filter((resolution) => resolutions.includes(resolution.id))
      .map((resolution) => ({ value: resolution.id, label: resolution.title }));

    return createListCollection<SelectOption>({ items });
  }, [ info?.resolutions ]);

  const charts = React.useMemo(() => {
    if (!info || !data) {
      return [];
    }

    return [
      {
        id: info.id,
        name: 'Value',
        items: data,
        charts: chartsConfig,
        units: info.units,
      },
    ];
  }, [ chartsConfig, data, info ]);

  const hasNonEmptyCharts = charts.some((chart) => chart.items.length > 2);
  const hasItems = (data && data.length > 2) || isLoading || isInitialLoading;

  return (
    <>
      <Flex alignItems="center" justifyContent="space-between">
        <Flex alignItems="center" gap={{ base: 3, lg: 6 }} maxW="100%" textStyle="sm">
          { multichainContext?.chain && (
            <ChainSelect
              value={ chainSelect.value }
              onValueChange={ chainSelect.onValueChange }
              loading={ isInitialLoading }
            />
          ) }
          <ChartIntervalSelect interval={ interval } onIntervalChange={ onIntervalChange } isLoading={ isInitialLoading }/>
          { (info?.resolutions && info?.resolutions.length > 1) && (
            <Flex alignItems="center" gap={ 3 }>
              <Skeleton loading={ isInitialLoading }>
                <span>Res</span>
              </Skeleton>
              <Select
                collection={ resolutionCollection }
                placeholder="Select resolution"
                defaultValue={ [ resolution ] }
                onValueChange={ onResolutionChange }
                w={{ base: 'max-content', lg: '160px' }}
                loading={ isInitialLoading }
              />
            </Flex>
          ) }
        </Flex>
        <Flex alignItems="center" gap={ 3 }>
          <ChartResetZoomButton
            range={ zoomRange }
            onClick={ handleZoomReset }
          />
          { (hasItems || isInitialLoading || isLoading) && (
            <LineChartMenu
              charts={ charts }
              title={ info?.title || '' }
              description={ info?.description || '' }
              fileNamePostfix={ fileNamePostfix }
              isLoading={ isInitialLoading || isLoading }
              chartRef={ ref }
              resolution={ resolution }
              zoomRange={ zoomRange }
              handleZoom={ handleZoom }
              handleZoomReset={ handleZoomReset }
              chartUrl={ window.location.href }
              onShare={ handleShare }
            />
          ) }
        </Flex>
      </Flex>
      <Flex
        ref={ ref }
        flexGrow={ 1 }
        h="50vh"
        mt={ 3 }
        position="relative"
      >
        <LineChartContent
          isError={ isError }
          charts={ charts }
          isEnlarged
          isLoading={ isInitialLoading || isLoading }
          zoomRange={ zoomRange }
          onZoom={ handleZoom }
          isEmpty={ !hasNonEmptyCharts }
          emptyText="No data for the selected resolution & interval."
          resolution={ resolution }
        />
      </Flex>
    </>
  );
};

export default React.memo(ChainStatsDetailsLineChart);
