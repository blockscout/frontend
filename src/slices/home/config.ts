// SPDX-License-Identifier: LicenseRef-Blockscout

import type { ChainIndicatorId, HeroBannerConfig, HomeStatsWidgetId, HomeTxsRealTimeFeedMode } from 'src/slices/home/types/config';
import { HOME_STATS_WIDGET_IDS, HOME_TXS_REAL_TIME_FEED_MODES } from 'src/slices/home/types/config';

import rollup from 'src/features/rollup/common/config';

import { getEnvValue, getExternalAssetFilePath, parseEnvJson } from 'src/config/utils/envs';

import toolkitEnvsConfig from 'src/toolkit/theme/envsConfig';

const homePageStats: Array<HomeStatsWidgetId> = (() => {
  const parsedValue = parseEnvJson<Array<HomeStatsWidgetId>>(getEnvValue('NEXT_PUBLIC_HOMEPAGE_STATS'));

  if (!Array.isArray(parsedValue)) {
    const rollupFeature = rollup;

    if (rollupFeature.isEnabled && [ 'zkSync', 'arbitrum' ].includes(rollupFeature.type)) {
      return [ 'latest_batch', 'average_block_time', 'total_txs', 'wallet_addresses', 'gas_tracker' ];
    }

    return [ 'total_blocks', 'average_block_time', 'total_txs', 'wallet_addresses', 'gas_tracker' ];
  }

  return parsedValue.filter((item) => HOME_STATS_WIDGET_IDS.includes(item));
})();

const txsRealTimeFeed: HomeTxsRealTimeFeedMode = (() => {
  const value = getEnvValue('NEXT_PUBLIC_HOMEPAGE_TXS_REAL_TIME_FEED');
  return HOME_TXS_REAL_TIME_FEED_MODES.find((mode) => mode === value) ?? 'off';
})();

const config = Object.freeze({
  charts: parseEnvJson<Array<ChainIndicatorId>>(getEnvValue('NEXT_PUBLIC_HOMEPAGE_CHARTS')) || [],
  stats: homePageStats,
  heroBanner: toolkitEnvsConfig.heroBanner as HeroBannerConfig | null,
  highlights: getExternalAssetFilePath('NEXT_PUBLIC_HOMEPAGE_HIGHLIGHTS_CONFIG'),
  txsRealTimeFeed,
});

export default config;
